<script setup lang="ts">
import { computed } from 'vue'
import { withBase } from 'vitepress'
import catalog from '../../data/catalog.json'

const props = defineProps<{ id: string }>()

const lec = computed(() => catalog.lectures.find((l) => l.id === props.id))
const slug = computed(
  () => catalog.tracks.find((t) => t.name === lec.value?.track)?.slug ?? '',
)
const dots = computed(() =>
  lec.value ? '●'.repeat(lec.value.difficulty) + '○'.repeat(5 - lec.value.difficulty) : '',
)
</script>

<template>
  <div v-if="lec" class="lecm">
    <div class="lecm-row">
      <span class="lecm-badge">第 {{ lec.id }} 讲</span>
      <span class="lecm-item">{{ lec.date }}</span>
      <a v-if="slug" class="lecm-item lecm-link" :href="withBase(`/tracks/${slug}`)">{{ lec.track }}</a>
      <span class="lecm-item" :title="`难度 ${lec.difficulty} / 5`">难度 <span class="lecm-dots">{{ dots }}</span></span>
      <span class="lecm-item">约 {{ lec.readingMinutes }} 分钟</span>
      <span v-if="lec.hasLab" class="lecm-item lecm-lab">含交互实验</span>
    </div>
    <div v-if="lec.tags.length" class="lecm-tags">
      <span v-for="t in lec.tags" :key="t" class="lecm-tag"># {{ t }}</span>
    </div>
  </div>
</template>

<style scoped>
.lecm {
  margin: 8px 0 22px;
  padding-bottom: 16px;
  border-bottom: 1px dashed var(--vp-c-divider);
}

.lecm-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 14px;
  font-size: 13px;
  color: var(--vp-c-text-2);
}

.lecm-badge {
  display: inline-block;
  padding: 2px 10px;
  border-radius: 999px;
  background: var(--vp-c-brand-soft);
  color: var(--vp-c-brand-1);
  font-weight: 600;
  font-size: 12.5px;
  letter-spacing: 0.02em;
}

.lecm-link {
  color: var(--vp-c-brand-1);
  text-decoration: none;
}

.lecm-link:hover {
  text-decoration: underline;
}

.lecm-dots {
  letter-spacing: 1px;
  color: var(--vp-c-warning-2);
  font-size: 12px;
}

.lecm-lab {
  color: var(--vp-c-brand-1);
}

.lecm-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px 10px;
  margin-top: 10px;
}

.lecm-tag {
  font-size: 12px;
  color: var(--vp-c-text-3);
  background: var(--vp-c-bg-soft);
  border-radius: 6px;
  padding: 2px 8px;
}
</style>
