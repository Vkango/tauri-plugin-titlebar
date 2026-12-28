<script setup lang="ts">
defineProps<{
  label?: string;
}>();
</script>

<template>
  <div class="tb-app-icon" data-tauri-drag-region>
    <slot>
      <span>{{ label }}</span>
    </slot>
  </div>
</template>
