<script setup lang="ts">
import { computed } from 'vue'
import { withBase } from 'vitepress'

const props = defineProps<{ id: string; title?: string }>()

const src = computed(() => withBase(`/labs/${props.id}/`))
const heading = computed(() => props.title || `第 ${props.id} 讲 · 交互实验室`)
</script>

<template>
  <section id="lab" class="lab">
    <header class="lab-head">
      <div class="lab-titles">
        <span class="lab-kicker">交互实验室</span>
        <strong class="lab-title">{{ heading }}</strong>
      </div>
      <a class="lab-open" :href="src" target="_blank" rel="noopener">全屏打开 ↗</a>
    </header>
    <iframe class="lab-frame" :src="src" :title="heading" loading="lazy"></iframe>
    <p class="lab-note">
      独立自包含网页，零外部依赖、可离线运行；若加载稍慢，可点右上角「全屏打开」。
    </p>
  </section>
</template>

<style scoped>
.lab {
  margin: 44px 0 12px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 16px;
  background: var(--vp-c-bg-elv);
  overflow: hidden;
  scroll-margin-top: 84px;
}

.lab-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 16px;
  border-bottom: 1px solid var(--vp-c-divider);
  background: var(--vp-c-bg-soft);
}

.lab-titles {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.lab-kicker {
  font-size: 11.5px;
  letter-spacing: 0.08em;
  color: var(--vp-c-brand-1);
}

.lab-title {
  font-size: 14px;
  font-weight: 600;
  color: var(--vp-c-text-1);
}

.lab-open {
  flex: none;
  font-size: 12.5px;
  padding: 5px 12px;
  border-radius: 999px;
  background: var(--vp-c-brand-2);
  color: #fbf8f1;
  text-decoration: none;
}

.lab-open:hover {
  background: var(--vp-c-brand-1);
}

html.dark .lab-open {
  color: #0d1512;
}

.lab-frame {
  display: block;
  width: 100%;
  height: 86vh;
  min-height: 620px;
  border: 0;
  background: var(--vp-c-bg);
}

.lab-note {
  margin: 0;
  padding: 10px 16px 12px;
  font-size: 12.5px;
  color: var(--vp-c-text-3);
  border-top: 1px solid var(--vp-c-divider);
}

@media (max-width: 767px) {
  .lab-frame {
    min-height: 560px;
    height: 80vh;
  }
}
</style>
