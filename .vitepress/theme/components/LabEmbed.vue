<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { labs } from '../labs'

const props = defineProps<{ id: string }>()
const entry = computed(() => labs[props.id])
const host = ref<HTMLElement | null>(null)

let cleanup: (() => void) | undefined
let observer: MutationObserver | undefined

const siteTheme = () =>
  document.documentElement.classList.contains('dark') ? 'dark' : 'light'

function teardown() {
  if (observer) {
    observer.disconnect()
    observer = undefined
  }
  if (cleanup) {
    try {
      cleanup()
    } catch (e) {
      console.error('[lab-embed] cleanup', e)
    }
    cleanup = undefined
  }
}

function syncTheme(el: HTMLElement) {
  const theme = siteTheme()
  if (el.getAttribute('data-theme') !== theme) el.setAttribute('data-theme', theme)
  const refresh = (el as HTMLElement & { __labRefresh?: () => void }).__labRefresh
  if (typeof refresh === 'function') refresh()
}

onMounted(() => {
  const el = host.value
  const mod = entry.value
  if (!el || !mod) return
  // 脚本内部有独立的主题切换（读取 kt-theme / 系统偏好），挂载后统一跟随站点深浅色
  el.setAttribute('data-theme', siteTheme())
  try {
    cleanup = mod.mount(el)
  } catch (e) {
    console.error('[lab-embed] mount 失败', e)
  }
  syncTheme(el)
  if (typeof MutationObserver !== 'undefined') {
    observer = new MutationObserver(() => syncTheme(el))
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
  }
})

onBeforeUnmount(teardown)
</script>

<template>
  <section class="lab-embed-shell" aria-labelledby="lab-embed-title">
    <header class="lab-embed-head">
      <div class="lab-embed-heading">
        <span class="lab-embed-kicker">交互实验室 · 在正文里直接动手</span>
        <h2 id="lab-embed-title" class="lab-embed-title">把这一讲的公式亲手跑一遍</h2>
      </div>
      <p class="lab-embed-hint">参数实时可算<br />固定随机种子 · 可重置</p>
    </header>
    <div
      v-if="entry"
      id="lab-embed"
      ref="host"
      class="lab-embed"
      data-theme="light"
      v-html="entry.html"
    ></div>
    <p v-else class="lab-embed-missing">这一讲的交互模块还在生成中，先读上面的文字讲义。</p>
  </section>
</template>

<style scoped>
.lab-embed-shell {
  margin: 60px 0 4px;
  padding-top: 22px;
  border-top: 2px solid var(--vp-c-brand-2);
  scroll-margin-top: 84px;
}

.lab-embed-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 18px;
  padding: 0 6px 18px;
}

.lab-embed-heading {
  min-width: 0;
}

.lab-embed-kicker {
  display: block;
  margin-bottom: 6px;
  font-size: 11.5px;
  font-weight: 600;
  letter-spacing: 0.12em;
  color: var(--vp-c-brand-1);
}

.lab-embed-shell .lab-embed-title {
  margin: 0;
  padding: 0;
  border: 0;
  font-family: Georgia, "Noto Serif SC", "Source Han Serif SC", "Songti SC", "STSong", "SimSun", serif;
  font-size: 25px;
  line-height: 1.35;
  font-weight: 600;
  letter-spacing: 0.01em;
  scroll-margin-top: 84px;
}

.lab-embed-hint {
  flex: none;
  margin: 0;
  font-size: 12px;
  line-height: 1.65;
  color: var(--vp-c-text-3);
  text-align: right;
}

.lab-embed-missing {
  margin: 0;
  padding: 18px 20px;
  border-radius: 12px;
  background: var(--vp-c-bg-soft);
  color: var(--vp-c-text-2);
  font-size: 14px;
}

@media (max-width: 640px) {
  .lab-embed-shell {
    margin-top: 44px;
    padding-top: 18px;
  }

  .lab-embed-head {
    flex-direction: column;
    align-items: flex-start;
    gap: 6px;
    padding: 0 2px 14px;
  }

  .lab-embed-shell .lab-embed-title {
    font-size: 21px;
  }

  .lab-embed-hint {
    text-align: left;
  }
}
</style>
