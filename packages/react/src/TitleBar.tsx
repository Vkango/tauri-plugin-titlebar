import { type CSSProperties, type ReactNode, useEffect, useMemo, useState } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { getCurrentWindow } from '@tauri-apps/api/window';
import { detectPlatform, TitleBarContext, type TitleBarPlatform } from './context';

export interface TitleBarProps {
  platform?: TitleBarPlatform;
  height?: number;
  minDragWidth?: number;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
}

export function TitleBar({
  platform,
  height,
  minDragWidth,
  className,
  style,
  children,
}: TitleBarProps) {
  const [realPlatform, setRealPlatform] = useState<TitleBarPlatform>(() => detectPlatform());
  const [trafficLightInset, setTrafficLightInset] = useState(78);
  const [snapLayoutEnabled, setSnapLayoutEnabled] = useState(false);
  const [maximized, setMaximized] = useState(false);
  const [focused, setFocused] = useState(true);

  const activePlatform = platform ?? realPlatform;
  const isPreviewing = platform !== undefined && platform !== realPlatform;

  useEffect(() => {
    let active = true;
    const unlisteners: Array<() => void> = [];

    (async () => {
      try {
        const info = await invoke<{
          os: TitleBarPlatform;
          trafficLightLeftInset: number;
          snapLayoutEnabled?: boolean;
        }>('plugin:titlebar|get_platform_info');
        if (!active) return;
        setRealPlatform(info.os);
        setSnapLayoutEnabled(Boolean(info.snapLayoutEnabled));
        if (info.trafficLightLeftInset > 0) {
          setTrafficLightInset(info.trafficLightLeftInset);
        }
      } catch {
        // Running outside Tauri (plain web preview)
      }

      try {
        const win = getCurrentWindow();
        const [isMax, isFoc] = await Promise.all([win.isMaximized(), win.isFocused()]);
        if (!active) return;
        setMaximized(isMax);
        setFocused(isFoc);

        const unResize = await win.onResized(async () => {
          if (!active) return;
          setMaximized(await win.isMaximized());
        });
        const unFocus = await win.onFocusChanged(({ payload }) => {
          if (!active) return;
          setFocused(payload);
        });
        unlisteners.push(unResize, unFocus);
      } catch {
        // Running outside Tauri
      }
    })();

    return () => {
      active = false;
      for (const unlisten of unlisteners) unlisten();
    };
  }, []);

  const contextValue = useMemo(
    () => ({
      platform: activePlatform,
      realPlatform,
      isPreviewing,
      maximized,
      focused,
      trafficLightInset,
      snapLayoutEnabled,
    }),
    [activePlatform, realPlatform, isPreviewing, maximized, focused, trafficLightInset, snapLayoutEnabled]
  );

  const mergedStyle: CSSProperties = {
    ...(height !== undefined ? { '--tb-height': `${height}px` } : null),
    ...(minDragWidth !== undefined ? { '--tb-min-drag-width': `${minDragWidth}px` } : null),
    '--tb-traffic-inset': `${trafficLightInset}px`,
    ...style,
  } as CSSProperties;

  return (
    <TitleBarContext.Provider value={contextValue}>
      <header
        className={className ? `tb-root ${className}` : 'tb-root'}
        data-platform={activePlatform}
        data-maximized={String(maximized)}
        data-focused={String(focused)}
        style={mergedStyle}
      >
        {children}
      </header>
    </TitleBarContext.Provider>
  );
}
