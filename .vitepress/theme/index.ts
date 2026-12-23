import DefaultTheme from 'vitepress/theme'
import type { Theme } from 'vitepress'
import Layout from './Layout.vue'
import ArchiveTimeline from './components/ArchiveTimeline.vue'
import LabEmbed from './components/LabEmbed.vue'
import LatestHero from './components/LatestHero.vue'
import TagCloud from './components/TagCloud.vue'
import TrackDetail from './components/TrackDetail.vue'
import TrackList from './components/TrackList.vue'
import './custom.css'

export default {
  extends: DefaultTheme,
  Layout,
  enhanceApp({ app }) {
    // markdown 里直接写的 <LatestHero /> 等自定义组件需要全局注册，否则渲染成空注释
    app.component('ArchiveTimeline', ArchiveTimeline)
    app.component('LabEmbed', LabEmbed)
    app.component('LatestHero', LatestHero)
    app.component('TagCloud', TagCloud)
    app.component('TrackDetail', TrackDetail)
    app.component('TrackList', TrackList)
  },
} satisfies Theme
