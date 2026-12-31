# tauri-plugin-titlebar

Declarative dynamic titlebar plugin for Tauri v2.

## Structure

- `src/` — Rust Tauri v2 plugin crate (`tauri-plugin-titlebar`)
  - Native Windows 11 Snap Layouts via a `WS_EX_NOREDIRECTIONBITMAP` child `HWND` returning `HTMAXBUTTON`
  - Emits `titlebar://snap-state` and `titlebar://maximize-click` events
  - `get_platform_info` command & `WebviewWindowTitlebarExt::setup_titlebar()`
- `packages/vue/` — Standalone Vue 3 package (`tauri-plugin-titlebar-vue`)
- `packages/react/` — Standalone React 18/19 package (`tauri-plugin-titlebar-react`)
- `examples/basic-tabs/` — Runnable Tauri v2 + Vue 3 tabs-in-titlebar example

## Cargo Features

- `snap-layout` *(enabled by default)*: Enables the native Windows 11 Snap Layouts overlay child `HWND` (`WS_EX_NOREDIRECTIONBITMAP` + `HTMAXBUTTON`). Pulls in `windows-sys` only on Windows.

To disable the extra child `HWND` (and drop the `windows-sys` dependency):

```toml
tauri-plugin-titlebar = { version = "0.1", default-features = false }
```

You can also toggle it per-window from the frontend via `<ControlBar :snap-layout="false" />` (Vue) or `<ControlBar snapLayout={false} />` (React).

## Run the Example

```powershell
cd examples/basic-tabs
pnpm install
pnpm tauri dev
```

## Vue 3 Usage

```ts
import 'tauri-plugin-titlebar-vue/style.css';
```

```vue
<script setup lang="ts">
import {
  AppIcon,
  ControlBar,
  MovableRegion,
  TitleBar,
  TrafficLight,
} from 'tauri-plugin-titlebar-vue';
</script>

<template>
  <TitleBar :height="42" :min-drag-width="72">
    <TrafficLight />
    <AppIcon><span class="brand-badge">TB</span></AppIcon>
    <Tabs />
    <MovableRegion />
    <ControlBar :before-close="() => window.confirm('Close?')" />
  </TitleBar>
</template>
```

## React Usage

```tsx
import 'tauri-plugin-titlebar-react/style.css';
import {
  AppIcon,
  ControlBar,
  MovableRegion,
  TitleBar,
  TrafficLight,
} from 'tauri-plugin-titlebar-react';

export function WindowHeader() {
  return (
    <TitleBar height={42} minDragWidth={72}>
      <TrafficLight />
      <AppIcon label="TB" />
      <Tabs />
      <MovableRegion />
      <ControlBar beforeClose={() => window.confirm('Close?')} />
    </TitleBar>
  );
}
```

### Headless Mode (React)

```tsx
<ControlBar>
  {({ minimize, toggleMaximize, close, maximized, snapHover, snapActive, setMaximizeEl }) => (
    <>
      <button onClick={minimize}>_</button>
      <button
        ref={setMaximizeEl}
        data-snap-hover={snapHover}
        data-snap-active={snapActive}
        onClick={toggleMaximize}
      >
        {maximized ? 'Restore' : 'Max'}
      </button>
      <button onClick={close}>×</button>
    </>
  )}
</ControlBar>
```
