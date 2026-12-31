import { createContext, useContext } from 'react';

export type TitleBarPlatform = 'windows' | 'macos' | 'linux';

export interface TitleBarContextValue {
  platform: TitleBarPlatform;
  realPlatform: TitleBarPlatform;
  isPreviewing: boolean;
  maximized: boolean;
  focused: boolean;
  trafficLightInset: number;
  snapLayoutEnabled: boolean;
}

export const TitleBarContext = createContext<TitleBarContextValue | null>(null);

export function useTitleBar(): TitleBarContextValue {
  const ctx = useContext(TitleBarContext);
  if (!ctx) {
    throw new Error('TitleBar sub-components must be rendered inside <TitleBar>.');
  }
  return ctx;
}

export function detectPlatform(): TitleBarPlatform {
  if (typeof navigator === 'undefined') return 'linux';
  const ua = navigator.userAgent;
  if (/Macintosh|Mac OS X/i.test(ua)) return 'macos';
  if (/Windows/i.test(ua)) return 'windows';
  return 'linux';
}
