<script setup lang="ts">
import { computed } from 'vue'
import { withBase } from 'vitepress'
import catalog from '../../data/catalog.json'

const lectures = catalog.lectures
const latest = computed(() => lectures[lectures.length - 1])
const recent = computed(() => [...lectures].reverse().slice(1, 7))
const totalMinutes = computed(() =>
  lectures.reduce((sum, l) => sum + (l.readingMinutes || 0), 0),
)
const latestSlug = computed(
  () => catalog.tracks.find((t) => t.name === latest.value?.track)?.slug ?? '',
)
const pads = (n: number) => '●'.repeat(n) + '○'.repeat(5 - n)
</script>

<template>
  <div v-if="latest" class="home">
    <section class="hero">
      <p class="kicker">最新一讲 · 第 {{ latest.id }} 讲 · {{ latest.date }}</p>
      <h1 class="hero-title">{{ latest.title }}</h1>
      <p v-if="latest.subtitle" class="hero-sub">{{ latest.subtitle }}</p>
      <p v-if="latest.summary" class="hero-summary">{{ latest.summary }}</p>
      <div class="hero-actions">
        <a class="btn btn-primary" :href="withBase(`/lectures/${latest.id}`)">读讲义</a>
        <a v-if="latest.hasLab" class="btn btn-ghost" :href="withBase(`/lectures/${latest.id}#lab-embed-title`)">进交互实验室</a>
        <a class="btn btn-text" :href="withBase('/tracks/')">看学习路径 →</a>
      </div>
      <ul class="hero-meta">
        <li>难度 <span class="dots">{{ pads(latest.difficulty) }}</span></li>
        <li>约 {{ latest.readingMinutes }} 分钟</li>
        <li v-if="latestSlug">
          路径 <a :href="withBase(`/tracks/${latestSlug}`)">{{ latest.track }}</a>
        </li>
      </ul>
    </section>

    <section class="stats" aria-label="系列进度">
      <div class="stat">
        <strong>{{ lectures.length }}</strong>
        <span>已上线讲次</span>
      </div>
      <div class="stat">
        <strong>{{ totalMinutes }}</strong>
        <span>累计阅读分钟</span>
      </div>
      <div class="stat">
        <strong>{{ latest.date }}</strong>
        <span>最近更新</span>
      </div>
      <div class="stat">
        <strong>{{ lectures[0].date }}</strong>
        <span>系列起点</span>
      </div>
    </section>

    <section v-if="recent.length" class="recent">
      <h2 class="section-title">最近更新</h2>
      <ol class="recent-list">
        <li v-for="l in recent" :key="l.id">
          <a class="recent-link" :href="withBase(`/lectures/${l.id}`)">
            <span class="recent-id">{{ l.id }}</span>
            <span class="recent-main">
              <span class="recent-title">{{ l.title }}</span>
              <span class="recent-sub">{{ l.date }} · {{ l.track }} · 约 {{ l.readingMinutes }} 分钟</span>
            </span>
            <span class="recent-dots" aria-hidden="true">{{ pads(l.difficulty) }}</span>
          </a>
        </li>
      </ol>
      <p class="recent-more">
        <a :href="withBase('/lectures/')">全部讲次 →</a>
        <a :href="withBase('/progress')">学习日志 →</a>
      </p>
    </section>
  </div>
</template>

<style scoped>
.home {
  margin-top: 4px;
}

.hero {
  padding: 30px 30px 26px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 20px;
  background: var(--vp-c-bg-elv);
}

.kicker {
  margin: 0 0 12px;
  font-size: 12.5px;
  letter-spacing: 0.06em;
  color: var(--vp-c-brand-1);
}

.hero-title {
  margin: 0;
  font-family: Georgia, "Noto Serif SC", "Source Han Serif SC", "Songti SC", "STSong", "SimSun", serif;
  font-size: 32px;
  line-height: 1.4;
  font-weight: 600;
  color: var(--vp-c-text-1);
}

.hero-sub {
  margin: 10px 0 0;
  font-size: 15.5px;
  line-height: 1.7;
  color: var(--vp-c-text-2);
}

.hero-summary {
  margin: 16px 0 0;
  padding: 12px 16px;
  border-left: 3px solid var(--vp-c-brand-2);
  border-radius: 0 10px 10px 0;
  background: var(--vp-c-bg-soft);
  font-size: 14.5px;
  line-height: 1.8;
  color: var(--vp-c-text-1);
}

.hero-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px 14px;
  margin-top: 22px;
}

.btn {
  display: inline-block;
  padding: 8px 20px;
  border-radius: 999px;
  font-size: 14px;
  line-height: 1.6;
  text-decoration: none;
  transition: background-color 0.2s ease, color 0.2s ease;
}

.btn-primary {
  background: var(--vp-c-brand-2);
  color: #fbf8f1;
  font-weight: 600;
}

.btn-primary:hover {
  background: var(--vp-c-brand-1);
}

html.dark .btn-primary {
  color: #0d1512;
}

.btn-ghost {
  border: 1px solid var(--vp-c-divider);
  background: var(--vp-c-bg-soft);
  color: var(--vp-c-text-1);
}

.btn-ghost:hover {
  border-color: var(--vp-c-brand-2);
  color: var(--vp-c-brand-1);
}

.btn-text {
  padding: 8px 4px;
  color: var(--vp-c-brand-1);
}

.btn-text:hover {
  text-decoration: underline;
  text-underline-offset: 3px;
}

.hero-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 6px 20px;
  margin: 18px 0 0;
  padding: 0;
  list-style: none;
  font-size: 13px;
  color: var(--vp-c-text-2);
}

.hero-meta a {
  color: var(--vp-c-brand-1);
  text-decoration: none;
}

.hero-meta a:hover {
  text-decoration: underline;
}

.dots {
  letter-spacing: 1px;
  color: var(--vp-c-warning-2);
  font-size: 12px;
}

.stats {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
  margin-top: 18px;
}

.stat {
  padding: 14px 16px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 14px;
  background: var(--vp-c-bg-elv);
}

.stat strong {
  display: block;
  font-size: 20px;
  font-weight: 600;
  line-height: 1.4;
  color: var(--vp-c-text-1);
  font-variant-numeric: tabular-nums;
}

.stat span {
  display: block;
  margin-top: 2px;
  font-size: 12px;
  color: var(--vp-c-text-3);
}

.recent {
  margin-top: 34px;
}

.section-title {
  margin: 0 0 12px;
  font-family: Georgia, "Noto Serif SC", "Source Han Serif SC", "Songti SC", "STSong", "SimSun", serif;
  font-size: 19px;
  font-weight: 600;
  color: var(--vp-c-text-1);
}

.recent-list {
  margin: 0;
  padding: 0;
  list-style: none;
  border: 1px solid var(--vp-c-divider);
  border-radius: 16px;
  background: var(--vp-c-bg-elv);
  overflow: hidden;
}

.recent-list li + li {
  border-top: 1px solid var(--vp-c-divider);
}

.recent-link {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 13px 16px;
  text-decoration: none;
  transition: background-color 0.2s ease;
}

.recent-link:hover {
  background: var(--vp-c-bg-soft);
}

.recent-id {
  flex: none;
  font-family: var(--vp-font-family-mono);
  font-size: 13px;
  color: var(--vp-c-brand-1);
  background: var(--vp-c-brand-soft);
  border-radius: 8px;
  padding: 3px 8px;
}

.recent-main {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
  flex: 1;
}

.recent-title {
  font-size: 14.5px;
  font-weight: 500;
  color: var(--vp-c-text-1);
}

.recent-sub {
  font-size: 12px;
  color: var(--vp-c-text-3);
}

.recent-dots {
  flex: none;
  font-size: 11px;
  letter-spacing: 1px;
  color: var(--vp-c-warning-2);
}

.recent-more {
  display: flex;
  gap: 20px;
  margin: 12px 2px 0;
  font-size: 13px;
}

.recent-more a {
  color: var(--vp-c-brand-1);
  text-decoration: none;
}

.recent-more a:hover {
  text-decoration: underline;
  text-underline-offset: 3px;
}

@media (max-width: 767px) {
  .hero {
    padding: 22px 18px 20px;
    border-radius: 16px;
  }

  .hero-title {
    font-size: 25px;
  }

  .stats {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .recent-dots {
    display: none;
  }
}
</style>
