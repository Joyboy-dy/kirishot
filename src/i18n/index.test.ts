import { describe, expect, it } from 'vitest';
import { t } from './index';

describe('t', () => {
  it('interpolates variables', () =>
    expect(t('overlay.windowLabel', { title: 'Notes', w: 390, h: 452 })).toBe('Notes · 390 × 452'));

  it('returns plain texts as is', () => expect(t('overlay.zone')).toBe('Zone'));
});

describe('capture settings texts', () => {
  it('exist for every control of the section', async () => {
    const fr = (await import('./fr.json')).default as Record<string, string>;
    const keys = [
      'settings.capture',
      'settings.magnifier',
      'settings.sound',
      'settings.flash',
      'settings.thumbnail',
      'settings.thumbnailDuration',
      'settings.duration.3',
      'settings.duration.6',
      'settings.duration.10',
      'settings.duration.untilClosed',
      'settings.alwaysOpenEditor',
    ];
    expect(keys.filter((k) => !(k in fr))).toEqual([]);
  });
});

describe('update texts', () => {
  it('say what the About page shows', () => {
    expect(t('about.updates')).toBe('Mises à jour');
    expect(t('about.checkUpdates')).toBe('Vérifier automatiquement les mises à jour');
    expect(t('about.checkUpdates.hint')).toBe(
      "Kirishot interroge GitHub une fois par jour. Rien d'autre n'est envoyé.",
    );
    expect(t('about.upToDate')).toBe('Kirishot est à jour');
    expect(t('about.updateAvailable', { version: '0.2.0' })).toBe('Version 0.2.0 disponible');
    expect(t('about.checkNow')).toBe('Rechercher une mise à jour');
    expect(t('about.install')).toBe('Installer');
  });
});
