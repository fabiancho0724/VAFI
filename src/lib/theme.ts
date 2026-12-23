/**
 * Sistema centralizado de temas VAFI (Claro, Oscuro y Automático según SO).
 * Sincroniza preferencia persistida en localStorage, media query prefers-color-scheme
 * y evento custom para mantener Topnav, CoverScreen y demás vistas alineadas sin FOUC.
 */

export type ThemePreference = 'dark' | 'light' | 'system';
export type ResolvedTheme = 'dark' | 'light';

export const THEME_STORAGE_KEY = 'vafi_theme';
const THEME_CHANGE_EVENT = 'vafi:theme-change';

export function getStoredThemePreference(): ThemePreference {
  if (typeof window === 'undefined') return 'dark';
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'light' || saved === 'dark' || saved === 'system') return saved;
  } catch {
    /* ignore storage restrictions */
  }
  return 'dark';
}

export function resolveTheme(pref: ThemePreference): ResolvedTheme {
  if (pref === 'light') return 'light';
  if (pref === 'dark') return 'dark';
  if (typeof window !== 'undefined' && window.matchMedia) {
    return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
  }
  return 'dark';
}

export function applyThemePreference(pref: ThemePreference): ResolvedTheme {
  const resolved = resolveTheme(pref);
  if (typeof document !== 'undefined') {
    document.documentElement.setAttribute('data-theme', resolved);
    document.documentElement.setAttribute('data-theme-pref', pref);
  }
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(THEME_STORAGE_KEY, pref);
    } catch {
      /* ignore */
    }
    window.dispatchEvent(new CustomEvent(THEME_CHANGE_EVENT, { detail: { pref, resolved } }));
  }
  return resolved;
}

export function subscribeThemeChanges(
  callback: (pref: ThemePreference, resolved: ResolvedTheme) => void
): () => void {
  if (typeof window === 'undefined') return () => {};

  const onCustom = () => {
    const pref = getStoredThemePreference();
    callback(pref, resolveTheme(pref));
  };

  const mq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: light)') : null;
  const onMedia = () => {
    const pref = getStoredThemePreference();
    if (pref === 'system') {
      const resolved = resolveTheme('system');
      document.documentElement.setAttribute('data-theme', resolved);
      callback('system', resolved);
    }
  };

  window.addEventListener(THEME_CHANGE_EVENT, onCustom);
  window.addEventListener('storage', onCustom);
  mq?.addEventListener?.('change', onMedia);

  return () => {
    window.removeEventListener(THEME_CHANGE_EVENT, onCustom);
    window.removeEventListener('storage', onCustom);
    mq?.removeEventListener?.('change', onMedia);
  };
}
