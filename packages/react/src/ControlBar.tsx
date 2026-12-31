import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { listen, type UnlistenFn } from '@tauri-apps/api/event';
import { getCurrentWindow } from '@tauri-apps/api/window';
import { useTitleBar } from './context';

export type ActionGuard = () => boolean | void | Promise<boolean | void>;

export interface ControlBarRenderProps {
  minimize: () => Promise<void>;
  toggleMaximize: () => Promise<void>;
  close: () => Promise<void>;
  maximized: boolean;
  focused: boolean;
  snapHover: boolean;
  snapActive: boolean;
  setMaximizeEl: (el: HTMLElement | null) => void;
}

export interface ControlBarProps {
  beforeMinimize?: ActionGuard;
  beforeMaximize?: ActionGuard;
  beforeClose?: ActionGuard;
  snapLayout?: boolean;
  className?: string;
  renderMinimize?: () => ReactNode;
  renderMaximize?: (state: { maximized: boolean }) => ReactNode;
  renderClose?: () => ReactNode;
  children?: ReactNode | ((props: ControlBarRenderProps) => ReactNode);
}

export function ControlBar({
  beforeMinimize,
  beforeMaximize,
  beforeClose,
  snapLayout = true,
  className,
  renderMinimize,
  renderMaximize,
  renderClose,
  children,
}: ControlBarProps) {
  const ctx = useTitleBar();
  const maxBtnElRef = useRef<HTMLElement | null>(null);
  const resizeObserverRef = useRef<ResizeObserver | null>(null);
  const syncRafRef = useRef(0);
  const ctxRef = useRef(ctx);
  ctxRef.current = ctx;
  const snapLayoutPropRef = useRef(snapLayout);
  snapLayoutPropRef.current = snapLayout;

  const [snapHover, setSnapHover] = useState(false);
  const [snapActive, setSnapActive] = useState(false);

  const syncOverlay = useCallback(() => {
    if (syncRafRef.current) return;
    syncRafRef.current = requestAnimationFrame(() => {
      syncRafRef.current = 0;
      const current = ctxRef.current;
      if (!current.snapLayoutEnabled) return;
      const btn = maxBtnElRef.current;
      const isRealWindows = current.realPlatform === 'windows';
      const visible = Boolean(
        snapLayoutPropRef.current &&
          isRealWindows &&
          btn &&
          current.platform === 'windows' &&
          !current.isPreviewing
      );
      const rect = btn?.getBoundingClientRect();

      invoke('plugin:titlebar|sync_maximize_overlay', {
        x: rect?.left ?? 0,
        y: rect?.top ?? 0,
        width: rect?.width ?? 0,
        height: rect?.height ?? 0,
        visible: visible && (rect?.width ?? 0) > 0 && (rect?.height ?? 0) > 0,
      }).catch(() => undefined);
    });
  }, []);

  const setMaximizeEl = useCallback(
    (next: HTMLElement | null) => {
      if (next === maxBtnElRef.current) return;
      if (resizeObserverRef.current && maxBtnElRef.current) {
        resizeObserverRef.current.unobserve(maxBtnElRef.current);
      }
      maxBtnElRef.current = next;
      if (resizeObserverRef.current && next) {
        resizeObserverRef.current.observe(next);
      }
      syncOverlay();
    },
    [syncOverlay]
  );

  const runWithGuard = useCallback(async (guard: ActionGuard | undefined, action: () => Promise<void>) => {
    if (guard) {
      const allowed = await guard();
      if (allowed === false) return;
    }
    try {
      await action();
    } catch {
      // Running outside Tauri (plain web preview)
    }
  }, []);

  const minimize = useCallback(
    () => runWithGuard(beforeMinimize, () => getCurrentWindow().minimize()),
    [beforeMinimize, runWithGuard]
  );

  const toggleMaximize = useCallback(
    () => runWithGuard(beforeMaximize, () => getCurrentWindow().toggleMaximize()),
    [beforeMaximize, runWithGuard]
  );

  const close = useCallback(
    () => runWithGuard(beforeClose, () => getCurrentWindow().close()),
    [beforeClose, runWithGuard]
  );

  const toggleMaximizeRef = useRef(toggleMaximize);
  toggleMaximizeRef.current = toggleMaximize;

  useEffect(() => {
    window.addEventListener('resize', syncOverlay);
    if (typeof ResizeObserver === 'function') {
      resizeObserverRef.current = new ResizeObserver(syncOverlay);
      if (maxBtnElRef.current) {
        resizeObserverRef.current.observe(maxBtnElRef.current);
      }
    }

    let unlistenSnap: UnlistenFn | null = null;
    let unlistenMaxClick: UnlistenFn | null = null;
    let unlistenResize: UnlistenFn | null = null;

    (async () => {
      try {
        unlistenSnap = await listen<string>('titlebar://snap-state', ({ payload }) => {
          setSnapHover(payload === 'hover');
          setSnapActive(payload === 'active');
        });
        unlistenMaxClick = await listen('titlebar://maximize-click', () => {
          toggleMaximizeRef.current();
        });
        unlistenResize = await getCurrentWindow().onResized(syncOverlay);
      } catch {
        // Running outside Tauri
      }
      syncOverlay();
    })();

    return () => {
      if (syncRafRef.current) cancelAnimationFrame(syncRafRef.current);
      window.removeEventListener('resize', syncOverlay);
      resizeObserverRef.current?.disconnect();
      unlistenSnap?.();
      unlistenMaxClick?.();
      unlistenResize?.();
    };
  }, [syncOverlay]);

  useEffect(() => {
    syncOverlay();
  }, [ctx.platform, ctx.isPreviewing, ctx.snapLayoutEnabled, snapLayout, syncOverlay]);

  const maxBtnClass = [
    'tb-ctrl-btn',
    'tb-ctrl-btn--maximize',
    snapHover ? 'is-hover' : '',
    snapActive ? 'is-active' : '',
  ]
    .filter(Boolean)
    .join(' ');

  const renderProps: ControlBarRenderProps = {
    minimize,
    toggleMaximize,
    close,
    maximized: ctx.maximized,
    focused: ctx.focused,
    snapHover,
    snapActive,
    setMaximizeEl,
  };

  return (
    <div className={className ? `tb-control-bar ${className}` : 'tb-control-bar'}>
      {typeof children === 'function' ? (
        children(renderProps)
      ) : (
        <>
          <button
            type="button"
            className="tb-ctrl-btn tb-ctrl-btn--minimize"
            aria-label="Minimize"
            onClick={minimize}
          >
            {renderMinimize ? renderMinimize() : '\uE921'}
          </button>

          <button
            ref={setMaximizeEl}
            type="button"
            className={maxBtnClass}
            aria-label="Maximize"
            onClick={toggleMaximize}
          >
            {renderMaximize
              ? renderMaximize({ maximized: ctx.maximized })
              : ctx.maximized
                ? '\uE923'
                : '\uE922'}
          </button>

          <button
            type="button"
            className="tb-ctrl-btn tb-ctrl-btn--close"
            aria-label="Close"
            onClick={close}
          >
            {renderClose ? renderClose() : '\uE8BB'}
          </button>
        </>
      )}
    </div>
  );
}
