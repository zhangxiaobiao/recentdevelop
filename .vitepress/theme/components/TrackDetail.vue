<script setup lang="ts">
import { computed } from 'vue'
import { withBase } from 'vitepress'
import catalog from '../../data/catalog.json'

const props = defineProps<{ slug: string }>()

const track = computed(() => catalog.tracks.find((t) => t.slug === props.slug))
const byId = Object.fromEntries(catalog.lectures.map((l) => [l.id, l]))
const pads = (n: number) => '●'.repeat(n) + '○'.repeat(5 - n)
</script>

<template>
  <div v-if="track" class="td">
    <p class="lead">共 {{ track.lectures.length }} 讲 · 按讲次递进排列。回到 <a :href="withBase('/tracks/')">全部学习路径</a>。</p>
    <a
      v-for="(id, i) in track.lectures"
      :key="id"
      class="item"
      :href="withBase(`/lectures/${id}`)"
    >
      <span class="step">{{ String(i + 1).padStart(2, '0') }}</span>
      <span class="body">
        <span class="head">
          <span class="id">{{ id }}</span>
          <span class="title">{{ byId[id]!.title }}</span>
        </span>
        <span v-if="byId[id]!.subtitle" class="sub">{{ byId[id]!.subtitle }}</span>
        <span v-if="byId[id]!.summary" class="summary">{{ byId[id]!.summary }}</span>
        <span class="foot">
          <span>{{ byId[id]!.date }}</span>
          <span class="dots">{{ pads(byId[id]!.difficulty) }}</span>
          <span>约 {{ byId[id]!.readingMinutes }} 分钟</span>
          <span v-if="byId[id]!.hasLab" class="lab">含交互实验</span>
        </span>
      </span>
    </a>
  </div>
  <div v-else class="missing">没有找到这条学习路径。</div>
</template>

<style scoped>
.lead {
  margin: 0 0 18px;
  font-size: 14px;
  color: var(--vp-c-text-2);
}

.lead a {
  color: var(--vp-c-brand-1);
}

.item {
  display: flex;
  gap: 14px;
  margin-bottom: 12px;
  padding: 16px 18px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 16px;
  background: var(--vp-c-bg-elv);
  text-decoration: none;
  transition: border-color 0.2s ease;
}

.item:hover {
  border-color: var(--vp-c-brand-2);
}

.step {
  flex: none;
  font-family: var(--vp-font-family-mono);
  font-size: 12px;
  color: var(--vp-c-text-3);
  padding-top: 2px;
}

.body {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}

.head {
  display: flex;
  align-items: baseline;
  gap: 8px;
  flex-wrap: wrap;
}

.id {
  font-family: var(--vp-font-family-mono);
  font-size: 12px;
  color: var(--vp-c-brand-1);
  background: var(--vp-c-brand-soft);
  border-radius: 6px;
  padding: 1px 7px;
}

.title {
  font-size: 16px;
  font-weight: 600;
  color: var(--vp-c-text-1);
}

.sub {
  font-size: 13px;
  color: var(--vp-c-text-2);
}

.summary {
  margin-top: 2px;
  font-size: 13.5px;
  line-height: 1.75;
  color: var(--vp-c-text-2);
}

.foot {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 12px;
  margin-top: 6px;
  font-size: 12px;
  color: var(--vp-c-text-3);
}

.dots {
  letter-spacing: 1px;
  color: var(--vp-c-warning-2);
}

.lab {
  color: var(--vp-c-brand-1);
}

.missing {
  padding: 20px;
  color: var(--vp-c-text-2);
}
</style>
