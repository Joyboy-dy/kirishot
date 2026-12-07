//! New versions from GitHub Releases: checked at startup then every 24 h, installed on request.
//! Windows only: Tauri's updater cannot update Linux's .deb and .rpm packages.
use std::sync::Mutex;
use std::sync::atomic::{AtomicBool, Ordering};
use std::time::Duration;

use tauri::Manager;

use crate::error::{ErrorCode, KResult, KirishotError};
use crate::messages;
use crate::settings::SettingsState;

#[derive(Default)]
pub struct UpdateState {
    /// The newest version signalled this session.
    announced: Mutex<Option<String>>,
    installing: AtomicBool,
    /// What `install` downloads: the update the last check found.
    #[cfg(windows)]
    found: Mutex<Option<tauri_plugin_updater::Update>>,
}

// Only Windows checks and installs; Linux still reads `announced`.
#[cfg_attr(not(windows), allow(dead_code))]
impl UpdateState {
    /// `true` the first time `version` is found this session: it is signalled once, not every 24 h.
    pub fn announce(&self, version: &str) -> bool {
        let mut announced = self.announced.lock().unwrap();
        if announced.as_deref() == Some(version) {
            return false;
        }
        *announced = Some(version.to_string());
        true
    }

    pub fn announced(&self) -> Option<String> {
        self.announced.lock().unwrap().clone()
    }

    /// `false` while a download runs: a second click starts nothing.
    pub fn begin_install(&self) -> bool {
        !self.installing.swap(true, Ordering::SeqCst)
    }

    pub fn end_install(&self) {
        self.installing.store(false, Ordering::SeqCst);
    }
}

fn update_error(message: &str) -> KirishotError {
    KirishotError::new(ErrorCode::Update, message)
}

/// The updater, with timeouts: without them a dead connection would hang a check or a download,
/// and every later one, until Kirishot restarts. The download keeps them: `Update` carries them.
#[cfg(windows)]
fn updater(app: &tauri::AppHandle) -> tauri_plugin_updater::Result<tauri_plugin_updater::Updater> {
    use tauri_plugin_updater::UpdaterExt;
    const TIMEOUT: Duration = Duration::from_secs(30);
    app.updater_builder()
        .configure_client(|client| client.connect_timeout(TIMEOUT).read_timeout(TIMEOUT))
        .build()
}

/// The newer version on GitHub, or `None`. A version found for the first time this session is
/// signalled by a notification and a tray menu item.
#[cfg(windows)]
pub async fn check(app: &tauri::AppHandle) -> KResult<Option<String>> {
    let checked = match updater(app) {
        Ok(updater) => updater.check().await,
        Err(e) => Err(e),
    };
    let found = checked.map_err(|e| {
        log::warn!("update check failed: {e}");
        update_error(messages::UPDATE_CHECK_FAILED)
    })?;
    let state = app.state::<UpdateState>();
    let version = found.as_ref().map(|u| u.version.clone());
    *state.found.lock().unwrap() = found;
    if let Some(v) = &version
        && state.announce(v)
    {
        log::info!("update available: {v}");
        crate::notify::show(app, messages::UPDATE_TITLE, &messages::update_body(v));
        if let Err(e) = crate::tray::show_update(app, v) {
            log::warn!("{e}");
        }
    }
    Ok(version)
}

#[cfg(not(windows))]
pub async fn check(_app: &tauri::AppHandle) -> KResult<Option<String>> {
    Ok(None)
}

/// Downloads the update, checks its signature and runs the installer, which closes Kirishot
/// and starts the new version.
#[cfg(windows)]
pub async fn install(app: &tauri::AppHandle) -> KResult<()> {
    let state = app.state::<UpdateState>();
    let Some(update) = state.found.lock().unwrap().clone() else {
        return Err(update_error(messages::UPDATE_INSTALL_FAILED));
    };
    if !state.begin_install() {
        return Ok(());
    }
    let installed = update.download_and_install(|_, _| {}, || {}).await;
    // Reached only on failure: Windows exits Kirishot before the installer runs.
    state.end_install();
    installed.map_err(|e| {
        log::error!("update install failed: {e}");
        update_error(messages::UPDATE_INSTALL_FAILED)
    })
}

#[cfg(not(windows))]
pub async fn install(_app: &tauri::AppHandle) -> KResult<()> {
    Err(update_error(messages::UPDATE_INSTALL_FAILED))
}

/// Checks a minute after startup, then every 24 h, while `system.checkUpdates` is on. Never in a
/// development build, which would offer to replace itself with the published version.
pub fn start(app: &tauri::AppHandle) {
    if cfg!(debug_assertions) || !cfg!(windows) {
        return;
    }
    let app = app.clone();
    std::thread::spawn(move || {
        // At logon the network is often not up yet.
        std::thread::sleep(Duration::from_secs(60));
        loop {
            if app.state::<SettingsState>().get().system.check_updates {
                // A failure is already logged; the next check comes in 24 h.
                let _ = tauri::async_runtime::block_on(check(&app));
            }
            std::thread::sleep(Duration::from_secs(24 * 60 * 60));
        }
    });
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn announce_signals_a_version_once() {
        let state = UpdateState::default();
        assert!(state.announce("0.2.0"));
        assert!(!state.announce("0.2.0"));
        assert!(state.announce("0.3.0"));
        assert_eq!(state.announced().as_deref(), Some("0.3.0"));
    }

    #[test]
    fn one_install_at_a_time() {
        let state = UpdateState::default();
        assert!(state.begin_install());
        assert!(!state.begin_install());
        state.end_install();
        assert!(state.begin_install());
    }
}
