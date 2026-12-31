import type { InjectionKey, Ref } from 'vue';

export type TitleBarPlatform = 'windows' | 'macos' | 'linux';

export interface TitleBarContext {
  platform: Ref<TitleBarPlatform>;
  realPlatform: Ref<TitleBarPlatform>;
  isPreviewing: Ref<boolean>;
  maximized: Ref<boolean>;
  focused: Ref<boolean>;
  trafficLightInset: Ref<number>;
  snapLayoutEnabled: Ref<boolean>;
}

export const TITLEBAR_KEY: InjectionKey<TitleBarContext> = Symbol('tauri-plugin-titlebar');

export function detectPlatform(): TitleBarPlatform {
  const ua = navigator.userAgent;
  if (/Macintosh|Mac OS X/i.test(ua)) return 'macos';
  if (/Windows/i.test(ua)) return 'windows';
  return 'linux';
}
