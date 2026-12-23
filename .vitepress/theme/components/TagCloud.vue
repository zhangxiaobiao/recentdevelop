<script setup lang="ts">
import { withBase } from 'vitepress'
import catalog from '../../data/catalog.json'

const byId = Object.fromEntries(catalog.lectures.map((l) => [l.id, l]))
const tags = catalog.tags
</script>

<template>
  <div class="tags">
    <p class="lead">共 {{ tags.length }} 个标签。点的越多，说明这条线被反复回看。</p>
    <section v-for="(t, i) in tags" :key="t.name" :id="`tag-${i + 1}`" class="tag-sec">
      <h2 class="tag-name">
        # {{ t.name }}
        <span class="count">{{ t.count }} 讲</span>
      </h2>
      <ul>
        <li v-for="id in t.lectures" :key="id">
          <a :href="withBase(`/lectures/${id}`)">{{ id }} · {{ byId[id]!.title }}</a>
          <span class="date">{{ byId[id]!.date }}</span>
        </li>
      </ul>
    </section>
  </div>
</template>

<style scoped>
.lead {
  margin: 0 0 16px;
  font-size: 14px;
  color: var(--vp-c-text-2);
}

.tag-sec {
  margin-top: 18px;
  padding: 12px 16px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 14px;
  background: var(--vp-c-bg-elv);
  scroll-margin-top: 84px;
}

.tag-name {
  margin: 0 0 6px;
  padding-top: 0;
  border-top: 0;
  font-size: 15px;
  font-family: var(--vp-font-family-base);
  font-weight: 600;
}

.count {
  margin-left: 6px;
  font-size: 12px;
  font-weight: 400;
  color: var(--vp-c-text-3);
}

ul {
  margin: 0;
  padding: 0;
  list-style: none;
}

li {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  padding: 5px 0;
  font-size: 13.5px;
  border-top: 1px solid var(--vp-c-divider);
}

li a {
  color: var(--vp-c-text-1);
  text-decoration: none;
}

li a:hover {
  color: var(--vp-c-brand-1);
}

.date {
  flex: none;
  font-size: 12px;
  color: var(--vp-c-text-3);
}
</style>
