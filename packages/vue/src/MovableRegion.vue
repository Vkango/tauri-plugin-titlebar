<script setup lang="ts">
defineProps<{
  ariaLabel?: string;
}>();
</script>

<template>
  <div class="tb-movable" data-tauri-drag-region :aria-label="ariaLabel ?? 'Move window'">
    <slot />
  </div>
</template>
