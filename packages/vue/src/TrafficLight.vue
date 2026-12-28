<script setup lang="ts">
import { inject } from 'vue';
import { TITLEBAR_KEY } from './context';

const ctx = inject(TITLEBAR_KEY);
</script>

<template>
  <div class="tb-traffic-light" data-tauri-drag-region aria-hidden="true">
    <template v-if="ctx?.isPreviewing.value">
      <span class="tb-traffic-dot" />
      <span class="tb-traffic-dot" />
      <span class="tb-traffic-dot" />
    </template>
    <slot v-else />
  </div>
</template>
