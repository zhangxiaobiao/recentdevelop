<script setup lang="ts">
import { withBase } from 'vitepress'
import catalog from '../../data/catalog.json'

const byId = Object.fromEntries(catalog.lectures.map((l) => [l.id, l]))
const tracks = catalog.tracks
</script>

<template>
  <div class="tracks">
    <p class="lead">
      学习日志里的「下一讲预案」写在文字里；这里把它变成看得见的结构：一条路径 = 一组按讲次递进的概念。
    </p>
    <section v-for="t in tracks" :key="t.slug" class="track">
      <h2 class="track-title">
        <a :href="withBase(`/tracks/${t.slug}`)">{{ t.name }}</a>
        <span class="count">{{ t.lectures.length }} 讲</span>
      </h2>
      <ol class="track-list">
        <li v-for="id in t.lectures" :key="id">
          <a :href="withBase(`/lectures/${id}`)">
            <span class="id">{{ id }}</span>
            <span class="name">{{ byId[id]!.title }}</span>
          </a>
          <span class="meta">{{ byId[id]!.date }}</span>
        </li>
      </ol>
    </section>
  </div>
</template>

<style scoped>
.lead {
  margin: 0 0 20px;
  font-size: 14px;
  line-height: 1.8;
  color: var(--vp-c-text-2);
}

.track {
  margin-top: 22px;
  padding: 16px 18px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 16px;
  background: var(--vp-c-bg-elv);
}

.track-title {
  margin: 0 0 8px;
  padding-top: 0;
  border-top: 0;
  font-family: Georgia, "Noto Serif SC", "Source Han Serif SC", "Songti SC", "STSong", "SimSun", serif;
  font-size: 18px;
  font-weight: 600;
}

.track-title a {
  color: var(--vp-c-text-1);
  text-decoration: none;
}

.track-title a:hover {
  color: var(--vp-c-brand-1);
}

.count {
  margin-left: 8px;
  font-family: var(--vp-font-family-base);
  font-size: 12px;
  font-weight: 400;
  color: var(--vp-c-text-3);
}

.track-list {
  margin: 0;
  padding: 0;
  list-style: none;
}

.track-list li {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  padding: 7px 0;
  border-top: 1px solid var(--vp-c-divider);
  font-size: 14px;
}

.track-list a {
  color: var(--vp-c-text-1);
  text-decoration: none;
}

.track-list a:hover {
  color: var(--vp-c-brand-1);
}

.id {
  display: inline-block;
  min-width: 34px;
  font-family: var(--vp-font-family-mono);
  font-size: 12.5px;
  color: var(--vp-c-brand-1);
}

.meta {
  flex: none;
  font-size: 12px;
  color: var(--vp-c-text-3);
}
</style>
