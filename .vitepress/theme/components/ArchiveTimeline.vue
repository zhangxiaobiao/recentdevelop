<script setup lang="ts">
import { withBase } from 'vitepress'
import catalog from '../../data/catalog.json'

const byId = Object.fromEntries(catalog.lectures.map((l) => [l.id, l]))
const months = catalog.months
const pads = (n: number) => '●'.repeat(n) + '○'.repeat(5 - n)
</script>

<template>
  <div class="archive">
    <p class="archive-lead">
      共 {{ catalog.lectures.length }} 讲，按月分组；每讲含讲义与可动手的交互实验室。最新的排在最前。
    </p>
    <section v-for="m in months" :key="m.key" class="month">
      <h2 class="month-title">
        {{ m.label }}
        <span class="month-count">{{ m.lectures.length }} 讲</span>
      </h2>
      <a
        v-for="id in [...m.lectures].reverse()"
        :key="id"
        class="card"
        :href="withBase(`/lectures/${id}`)"
      >
        <div class="card-top">
          <span class="card-id">{{ id }}</span>
          <span class="card-date">{{ byId[id]!.date }}</span>
          <span class="card-track">{{ byId[id]!.track }}</span>
          <span v-if="byId[id]!.hasLab" class="card-lab">含实验</span>
        </div>
        <div class="card-title">{{ byId[id]!.title }}</div>
        <div v-if="byId[id]!.subtitle" class="card-sub">{{ byId[id]!.subtitle }}</div>
        <p v-if="byId[id]!.summary" class="card-summary">{{ byId[id]!.summary }}</p>
        <div class="card-foot">
          <span class="dots" :title="`难度 ${byId[id]!.difficulty} / 5`">{{ pads(byId[id]!.difficulty) }}</span>
          <span>约 {{ byId[id]!.readingMinutes }} 分钟</span>
          <span v-for="t in byId[id]!.tags.slice(0, 3)" :key="t" class="tag"># {{ t }}</span>
        </div>
      </a>
    </section>
  </div>
</template>

<style scoped>
.archive-lead {
  margin: 0 0 20px;
  font-size: 14px;
  color: var(--vp-c-text-2);
}

.month {
  margin-top: 26px;
}

.month-title {
  margin: 0 0 12px;
  padding-top: 14px;
  border-top: 1px solid var(--vp-c-divider);
  font-family: Georgia, "Noto Serif SC", "Source Han Serif SC", "Songti SC", "STSong", "SimSun", serif;
  font-size: 19px;
  font-weight: 600;
  color: var(--vp-c-text-1);
}

.month-count {
  margin-left: 8px;
  font-family: var(--vp-font-family-base);
  font-size: 12px;
  font-weight: 400;
  color: var(--vp-c-text-3);
}

.card {
  display: block;
  margin-bottom: 12px;
  padding: 16px 18px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 16px;
  background: var(--vp-c-bg-elv);
  text-decoration: none;
  transition: border-color 0.2s ease, transform 0.2s ease;
}

.card:hover {
  border-color: var(--vp-c-brand-2);
  transform: translateY(-1px);
}

.card-top {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px 12px;
  font-size: 12px;
  color: var(--vp-c-text-3);
}

.card-id {
  font-family: var(--vp-font-family-mono);
  color: var(--vp-c-brand-1);
  background: var(--vp-c-brand-soft);
  border-radius: 7px;
  padding: 1px 8px;
}

.card-lab {
  color: var(--vp-c-brand-1);
}

.card-title {
  margin-top: 8px;
  font-size: 17px;
  font-weight: 600;
  color: var(--vp-c-text-1);
}

.card-sub {
  margin-top: 3px;
  font-size: 13.5px;
  color: var(--vp-c-text-2);
}

.card-summary {
  margin: 8px 0 0;
  font-size: 13.5px;
  line-height: 1.75;
  color: var(--vp-c-text-2);
}

.card-foot {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px 12px;
  margin-top: 10px;
  font-size: 12px;
  color: var(--vp-c-text-3);
}

.dots {
  letter-spacing: 1px;
  color: var(--vp-c-warning-2);
}

.tag {
  background: var(--vp-c-bg-soft);
  border-radius: 6px;
  padding: 1px 7px;
}
</style>
