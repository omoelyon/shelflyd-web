'use client';

import { useEffect, useSyncExternalStore } from 'react';

/** The dashboard and admin colour mode. "system" follows the device (and changes with it). */
export type ColorMode = 'system' | 'light' | 'dark';

import { COLOR_MODE_KEY } from './color-mode-script';
export { COLOR_MODE_KEY };
const EVENT = 'shelflyd-color-mode';

function readMode(): ColorMode {
  try {
    const v = localStorage.getItem(COLOR_MODE_KEY);
    return v === 'light' || v === 'dark' ? v : 'system';
  } catch {
    return 'system';
  }
}

function subscribeMode(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  window.addEventListener('storage', onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener('storage', onChange);
  };
}

function subscribeSystem(onChange: () => void) {
  const mq = window.matchMedia('(prefers-color-scheme: dark)');
  mq.addEventListener('change', onChange);
  return () => mq.removeEventListener('change', onChange);
}

export function useColorMode() {
  const mode = useSyncExternalStore(subscribeMode, readMode, () => 'system' as ColorMode);
  const systemDark = useSyncExternalStore(
    subscribeSystem,
    () => window.matchMedia('(prefers-color-scheme: dark)').matches,
    () => false,
  );
  const setMode = (next: ColorMode) => {
    try {
      if (next === 'system') localStorage.removeItem(COLOR_MODE_KEY);
      else localStorage.setItem(COLOR_MODE_KEY, next);
    } catch {
      // private mode: the choice just isn't remembered
    }
    window.dispatchEvent(new Event(EVENT));
  };
  return { mode, setMode, dark: mode === 'dark' || (mode === 'system' && systemDark) };
}

/** Puts the dashboard/admin into dark mode while mounted (stores and the marketplace keep their own colours). */
export function useApplyColorMode() {
  const { dark } = useColorMode();
  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    return () => document.documentElement.classList.remove('dark');
  }, [dark]);
}
