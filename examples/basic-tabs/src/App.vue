<script setup lang="ts">
import { computed, ref } from 'vue';
import {
  AppIcon,
  ControlBar,
  MovableRegion,
  TitleBar,
  TrafficLight,
  type TitleBarPlatform,
} from 'tauri-plugin-titlebar-vue';

interface TabItem {
  id: number;
  title: string;
}

const previewMode = ref<'auto' | TitleBarPlatform>('auto');
const previewPlatform = computed<TitleBarPlatform | undefined>(() =>
  previewMode.value === 'auto' ? undefined : previewMode.value
);

let nextId = 4;
const tabs = ref<TabItem[]>([
  { id: 1, title: '首页' },
  { id: 2, title: '吧务讨论' },
  { id: 3, title: '设置' },
]);
const activeTabId = ref(1);

const activeTab = computed(() => tabs.value.find((t) => t.id === activeTabId.value) ?? tabs.value[0]);

const confirmOnClose = ref(false);

function handleBeforeClose() {
  if (!confirmOnClose.value) return true;
  return window.confirm('确定要关闭窗口吗？');
}

function addTab() {
  const id = nextId++;
  tabs.value.push({ id, title: `新标签页 ${id}` });
  activeTabId.value = id;
}

function closeTab(id: number) {
  if (tabs.value.length <= 1) return;
  const idx = tabs.value.findIndex((t) => t.id === id);
  tabs.value.splice(idx, 1);
  if (activeTabId.value === id) {
    activeTabId.value = tabs.value[Math.max(0, idx - 1)].id;
  }
}
</script>

<template>
  <div class="app-shell">
    <!-- Declarative dynamic titlebar -->
    <TitleBar :platform="previewPlatform" :height="42" :min-drag-width="72">
      <TrafficLight />

      <AppIcon>
        <span class="brand-badge">TB</span>
      </AppIcon>

      <!-- User's own tabs component: automatically fills remaining space -->
      <div class="tabs-bar">
        <div
          v-for="tab in tabs"
          :key="tab.id"
          class="tab-item"
          :class="{ active: tab.id === activeTabId }"
          @click="activeTabId = tab.id"
        >
          <span class="tab-title">{{ tab.title }}</span>
          <button
            v-if="tabs.length > 1"
            type="button"
            class="tab-close"
            @click.stop="closeTab(tab.id)"
          >
            ×
          </button>
        </div>
        <button type="button" class="tab-add" title="新建标签页" @click="addTab">+</button>
      </div>

      <!-- Guaranteed draggable / double-click-to-maximize region -->
      <MovableRegion />

      <!-- Auto-hidden on macOS; native Snap Layouts on Windows; supports before-close / scoped slot -->
      <ControlBar :before-close="handleBeforeClose" />
    </TitleBar>

    <main class="content">
      <section class="card">
        <h1>tauri-plugin-titlebar Example</h1>
        <p class="subtitle">
          当前标签：<strong>{{ activeTab?.title }}</strong>（共 {{ tabs.length }} 个）
        </p>

        <div class="controls">
          <span class="label">布局预览：</span>
          <button
            type="button"
            :class="{ active: previewMode === 'auto' }"
            @click="previewMode = 'auto'"
          >
            跟随系统
          </button>
          <button
            type="button"
            :class="{ active: previewMode === 'windows' }"
            @click="previewMode = 'windows'"
          >
            Windows
          </button>
          <button
            type="button"
            :class="{ active: previewMode === 'macos' }"
            @click="previewMode = 'macos'"
          >
            macOS
          </button>
        </div>

        <label class="guard-toggle">
          <input v-model="confirmOnClose" type="checkbox" />
          关闭前弹出确认提示（测试 <code>:before-close</code>）
        </label>

        <ul class="tips">
          <li>鼠标悬停右上角最大化按钮：原生弹出 Windows 11 Snap Layouts（不抢焦点、不发 Alt）。</li>
          <li>切换为 macOS 预览：左侧出现红绿灯占位，右侧控制按钮区自动消失、零留白。</li>
          <li>猛点 <strong>+</strong> 新建标签页：标签区会横向滚动，右侧始终保留 72px 可拖动区。</li>
          <li>双击空白标题栏区域即可最大化 / 还原，拖动可移动窗口。</li>
        </ul>
      </section>
    </main>
  </div>
</template>

<style>
*,
*::before,
*::after {
  box-sizing: border-box;
}

html,
body,
#app {
  margin: 0;
  padding: 0;
  width: 100%;
  height: 100%;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Microsoft YaHei', sans-serif;
  background: #ffffff;
  color: #0f172a;
}

.app-shell {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
}

.brand-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  border-radius: 5px;
  background: #2563eb;
  color: #fff;
  font-size: 10px;
  font-weight: 700;
}

.tabs-bar {
  flex: 0 1 auto;
  min-width: 0;
  display: flex;
  align-items: flex-end;
  gap: 2px;
  padding: 6px 4px 0;
  overflow-x: auto;
  scrollbar-width: none;
}

.tabs-bar::-webkit-scrollbar {
  display: none;
}

.tab-item {
  flex: 0 0 auto;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  height: 35px;
  max-width: 180px;
  padding: 0 10px 0 12px;
  border-radius: 8px 8px 0 0;
  font-size: 13px;
  color: #475569;
  cursor: pointer;
  transition: background-color 0.12s ease, color 0.12s ease;
}

.tab-item:hover {
  background: rgba(15, 23, 42, 0.06);
  color: #0f172a;
}

.tab-item.active {
  background: #ffffff;
  color: #0f172a;
  font-weight: 500;
  box-shadow: 0 1px 0 #ffffff;
}

.tab-title {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.tab-close {
  border: none;
  background: transparent;
  color: inherit;
  opacity: 0.5;
  font-size: 14px;
  line-height: 1;
  width: 18px;
  height: 18px;
  border-radius: 4px;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0;
}

.tab-close:hover {
  opacity: 1;
  background: rgba(15, 23, 42, 0.1);
}

.tab-add {
  flex: 0 0 auto;
  width: 28px;
  height: 28px;
  margin: 0 0 3px 2px;
  border: none;
  border-radius: 6px;
  background: transparent;
  color: #475569;
  font-size: 18px;
  line-height: 1;
  cursor: pointer;
}

.tab-add:hover {
  background: rgba(15, 23, 42, 0.08);
  color: #0f172a;
}

.content {
  flex: 1;
  min-height: 0;
  overflow: auto;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 32px;
  background: #ffffff;
}

.card {
  max-width: 560px;
  width: 100%;
  padding: 28px 32px;
  border: 1px solid rgba(15, 23, 42, 0.08);
  border-radius: 16px;
  background: #f8fafc;
}

.card h1 {
  margin: 0 0 6px;
  font-size: 20px;
}

.subtitle {
  margin: 0 0 20px;
  font-size: 14px;
  color: #475569;
}

.controls {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 18px;
}

.controls .label {
  font-size: 13px;
  color: #64748b;
}

.controls button {
  padding: 6px 12px;
  border: 1px solid rgba(15, 23, 42, 0.14);
  border-radius: 8px;
  background: #fff;
  color: #334155;
  font-size: 13px;
  cursor: pointer;
}

.controls button.active {
  background: #2563eb;
  border-color: #2563eb;
  color: #fff;
}

.guard-toggle {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 16px;
  font-size: 13px;
  color: #334155;
  cursor: pointer;
}

.guard-toggle code {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 12px;
  background: rgba(15, 23, 42, 0.06);
  padding: 1px 5px;
  border-radius: 4px;
}

.tips {
  margin: 0;
  padding-left: 18px;
  font-size: 13px;
  line-height: 1.8;
  color: #475569;
}
</style>
