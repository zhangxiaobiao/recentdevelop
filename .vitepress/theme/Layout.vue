<script setup lang="ts">
import DefaultTheme from 'vitepress/theme'
import { useData } from 'vitepress'
import LectureMeta from './components/LectureMeta.vue'
import LabFrame from './components/LabFrame.vue'

const { Layout } = DefaultTheme
const { frontmatter } = useData()
</script>

<template>
  <Layout>
    <template #doc-before>
      <LectureMeta v-if="frontmatter.id" :id="String(frontmatter.id)" />
    </template>
    <template #doc-after>
      <LabFrame v-if="frontmatter.id && frontmatter.lab" :id="String(frontmatter.lab)" />
    </template>
  </Layout>
</template>
