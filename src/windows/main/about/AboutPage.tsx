import { useEffect, useState } from 'react';
import { ExternalLink, FolderOpen } from 'lucide-react';
import { Logo } from '@/components/brand/Logo';
import { commands, unwrap } from '@/lib/ipc';
import { isLinux } from '@/lib/platform';
import { NO_CHANGE } from '@/lib/settings';
import { t } from '@/i18n';
import { Page } from '../Page';
import { Row, Section, SwitchRow } from '../settings/Layout';
import { useSettings } from '../useSettings';

const action =
  'k-press flex h-8 items-center gap-1.5 rounded-lg border px-3 text-[13px] font-medium hover:bg-white/5 disabled:opacity-50';
const actionStyle = {
  borderColor: 'var(--k-border)',
  background: 'transparent',
  color: 'var(--k-text)',
};

/** Version, licence, source code and logs (spec J3 § 4.5). */
export function AboutPage() {
  const [version, setVersion] = useState('');
  useEffect(() => {
    void commands.appInfo().then((r) => {
      if (r.status === 'ok') setVersion(r.data.version);
    });
  }, []);
  return (
    <Page title={t('about.title')}>
      <div className="flex max-w-[760px] items-center gap-4">
        <Logo size={44} />
        <div className="flex flex-col gap-1">
          <span className="text-[20px] font-semibold tracking-tight">Kirishot</span>
          <span className="text-[13px]" style={{ color: 'var(--k-text-2)' }}>
            {t('about.tagline')}
          </span>
        </div>
      </div>
      <div className="max-w-[760px]">
        <Section title={t('about.title')}>
          <Row label={t('about.version', { version })} hint={t('about.license')}>
            <button
              type="button"
              className={action}
              style={actionStyle}
              onClick={() => void commands.openRepository()}
            >
              <ExternalLink size={14} />
              {t('about.repository')}
            </button>
          </Row>
          <Row label={t('about.logs')} hint={t('about.logsHint')}>
            <button
              type="button"
              className={action}
              style={actionStyle}
              onClick={() => void commands.openLogsFolder()}
            >
              <FolderOpen size={14} />
              {t('settings.open')}
            </button>
          </Row>
        </Section>
      </div>
      {/* Tauri's updater cannot update Linux's .deb and .rpm packages. */}
      {!isLinux && <Updates />}
    </Page>
  );
}

/** The automatic check, a check now and the install of the version found. */
function Updates() {
  const { view, update } = useSettings();
  const [found, setFound] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    void commands.updateAvailable().then((r) => {
      if (r.status === 'ok') setFound(r.data);
    });
  }, []);
  const run = async (task: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await task();
    } catch (e) {
      setError((e as Error).message);
    }
    setBusy(false);
  };
  const check = () => run(async () => setFound(unwrap(await commands.updateCheck())));
  // On success the installer closes Kirishot.
  const install = () =>
    run(async () => {
      unwrap(await commands.updateInstall());
    });
  const label =
    error ?? (found ? t('about.updateAvailable', { version: found }) : t('about.upToDate'));
  return (
    <div className="max-w-[760px]">
      <Section title={t('about.updates')}>
        {view && (
          <SwitchRow
            label={t('about.checkUpdates')}
            hint={t('about.checkUpdates.hint')}
            checked={view.settings.system.checkUpdates}
            onChange={(checkUpdates) => void update({ ...NO_CHANGE, checkUpdates })}
          />
        )}
        <Row label={label}>
          <button
            type="button"
            className={action}
            style={actionStyle}
            disabled={busy}
            onClick={() => void (found ? install() : check())}
          >
            {found ? t('about.install') : t('about.checkNow')}
          </button>
        </Row>
      </Section>
    </div>
  );
}
