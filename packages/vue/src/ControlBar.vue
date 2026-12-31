<script setup lang="ts">
import { type ComponentPublicInstance, inject, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { invoke } from '@tauri-apps/api/core';
import { listen, type UnlistenFn } from '@tauri-apps/api/event';
import { getCurrentWindow } from '@tauri-apps/api/window';
import { TITLEBAR_KEY } from './context';

export type ActionGuard = () => boolean | void | Promise<boolean | void>;

const props = withDefaults(
  defineProps<{
    beforeMinimize?: ActionGuard;
    beforeMaximize?: ActionGuard;
    beforeClose?: ActionGuard;
    snapLayout?: boolean;
  }>(),
  {
    snapLayout: true,
  }
);

const ctx = inject(TITLEBAR_KEY);
const maxBtnEl = ref<HTMLElement | null>(null);
const snapHover = ref(false);
const snapActive = ref(false);

let resizeObserver: ResizeObserver | null = null;
let unlistenSnap: UnlistenFn | null = null;
let unlistenMaxClick: UnlistenFn | null = null;
let unlistenResize: UnlistenFn | null = null;
let syncRaf = 0;

function resolveElement(target: Element | ComponentPublicInstance | null): HTMLElement | null {
  if (!target) return null;
  if (target instanceof HTMLElement) return target;
  if ('$el' in target && target.$el instanceof HTMLElement) return target.$el;
  return null;
}

function setMaximizeEl(target: Element | ComponentPublicInstance | null) {
  const next = resolveElement(target);
  if (next === maxBtnEl.value) return;

  if (resizeObserver && maxBtnEl.value) {
    resizeObserver.unobserve(maxBtnEl.value);
  }
  maxBtnEl.value = next;
  if (resizeObserver && next) {
    resizeObserver.observe(next);
  }
  syncOverlay();
}

function syncOverlay() {
  if (syncRaf) return;
  syncRaf = requestAnimationFrame(() => {
    syncRaf = 0;
    if (!ctx?.snapLayoutEnabled.value) return;
    const btn = maxBtnEl.value;
    const isRealWindows = ctx.realPlatform.value === 'windows';
    const visible = Boolean(
      props.snapLayout &&
        isRealWindows &&
        btn &&
        ctx.platform.value === 'windows' &&
        !ctx.isPreviewing.value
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
}

async function runWithGuard(guard: ActionGuard | undefined, action: () => Promise<void>) {
  if (guard) {
    const allowed = await guard();
    if (allowed === false) return;
  }
  try {
    await action();
  } catch {
    // Running outside Tauri (plain web preview)
  }
}

function minimize() {
  return runWithGuard(props.beforeMinimize, () => getCurrentWindow().minimize());
}

function toggleMaximize() {
  return runWithGuard(props.beforeMaximize, () => getCurrentWindow().toggleMaximize());
}

function close() {
  return runWithGuard(props.beforeClose, () => getCurrentWindow().close());
}

onMounted(async () => {
  window.addEventListener('resize', syncOverlay);
  if (typeof ResizeObserver === 'function') {
    resizeObserver = new ResizeObserver(syncOverlay);
    if (maxBtnEl.value) {
      resizeObserver.observe(maxBtnEl.value);
    }
  }

  try {
    unlistenSnap = await listen<string>('titlebar://snap-state', ({ payload }) => {
      snapHover.value = payload === 'hover';
      snapActive.value = payload === 'active';
    });
    unlistenMaxClick = await listen('titlebar://maximize-click', () => {
      toggleMaximize();
    });
    unlistenResize = await getCurrentWindow().onResized(syncOverlay);
  } catch {
    // Running outside Tauri
  }

  syncOverlay();
});

watch(
  () => [ctx?.platform.value, ctx?.isPreviewing.value, ctx?.snapLayoutEnabled.value, props.snapLayout],
  () => syncOverlay()
);

onBeforeUnmount(() => {
  if (syncRaf) cancelAnimationFrame(syncRaf);
  window.removeEventListener('resize', syncOverlay);
  resizeObserver?.disconnect();
  unlistenSnap?.();
  unlistenMaxClick?.();
  unlistenResize?.();
});
</script>

<template>
  <div class="tb-control-bar">
    <slot
      :minimize="minimize"
      :toggle-maximize="toggleMaximize"
      :close="close"
      :maximized="ctx?.maximized.value ?? false"
      :focused="ctx?.focused.value ?? true"
      :snap-hover="snapHover"
      :snap-active="snapActive"
      :set-maximize-el="setMaximizeEl"
    >
      <button
        type="button"
        class="tb-ctrl-btn tb-ctrl-btn--minimize"
        aria-label="Minimize"
        @click="minimize"
      >
        <slot name="minimize">&#xE921;</slot>
      </button>

      <button
        :ref="setMaximizeEl"
        type="button"
        class="tb-ctrl-btn tb-ctrl-btn--maximize"
        :class="{ 'is-hover': snapHover, 'is-active': snapActive }"
        aria-label="Maximize"
        @click="toggleMaximize"
      >
        <slot name="maximize" :maximized="ctx?.maximized.value ?? false">
          {{ ctx?.maximized.value ? '\uE923' : '\uE922' }}
        </slot>
      </button>

      <button
        type="button"
        class="tb-ctrl-btn tb-ctrl-btn--close"
        aria-label="Close"
        @click="close"
      >
        <slot name="close">&#xE8BB;</slot>
      </button>
    </slot>
  </div>
</template>
