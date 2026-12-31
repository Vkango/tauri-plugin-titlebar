<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, provide, ref } from 'vue';
import { invoke } from '@tauri-apps/api/core';
import { getCurrentWindow } from '@tauri-apps/api/window';
import { detectPlatform, TITLEBAR_KEY, type TitleBarPlatform } from './context';

const props = withDefaults(
  defineProps<{
    platform?: TitleBarPlatform;
    height?: number;
    minDragWidth?: number;
  }>(),
  {
    height: 42,
    minDragWidth: 64,
  }
);

const realPlatform = ref<TitleBarPlatform>(detectPlatform());
const trafficLightInset = ref(realPlatform.value === 'macos' ? 78 : 78);
const snapLayoutEnabled = ref(false);
const maximized = ref(false);
const focused = ref(true);

const activePlatform = computed<TitleBarPlatform>(() => props.platform ?? realPlatform.value);
const isPreviewing = computed(() => props.platform !== undefined && props.platform !== realPlatform.value);

const unlisteners: Array<() => void> = [];

provide(TITLEBAR_KEY, {
  platform: activePlatform,
  realPlatform,
  isPreviewing,
  maximized,
  focused,
  trafficLightInset,
  snapLayoutEnabled,
});

onMounted(async () => {
  try {
    const info = await invoke<{
      os: TitleBarPlatform;
      trafficLightLeftInset: number;
      snapLayoutEnabled?: boolean;
    }>('plugin:titlebar|get_platform_info');
    realPlatform.value = info.os;
    snapLayoutEnabled.value = Boolean(info.snapLayoutEnabled);
    if (info.trafficLightLeftInset > 0) {
      trafficLightInset.value = info.trafficLightLeftInset;
    }
  } catch {
    // Running outside Tauri (plain Vite preview)
  }

  try {
    const win = getCurrentWindow();
    maximized.value = await win.isMaximized();
    focused.value = await win.isFocused();

    unlisteners.push(
      await win.onResized(async () => {
        maximized.value = await win.isMaximized();
      }),
      await win.onFocusChanged(({ payload }) => {
        focused.value = payload;
      })
    );
  } catch {
    // Running outside Tauri
  }
});

onBeforeUnmount(() => {
  for (const unlisten of unlisteners) unlisten();
});
</script>

<template>
  <header
    class="tb-root"
    :data-platform="activePlatform"
    :data-maximized="maximized"
    :data-focused="focused"
    :style="{
      '--tb-height': `${height}px`,
      '--tb-min-drag-width': `${minDragWidth}px`,
      '--tb-traffic-inset': `${trafficLightInset}px`,
    }"
  >
    <slot />
  </header>
</template>
