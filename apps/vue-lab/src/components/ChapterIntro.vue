<script setup lang="ts">
/**
 * 每章顶部的说明块：本章要点 + 对应讲义路径。
 * 抽成组件保证八章版式一致，也顺带演示最基础的 props 传递。
 */
defineProps<{
  title: string
  /** 对应讲义，如 docs/01-reactivity.md（讲义在 frontend-lab/docs/ 下） */
  doc: string
  points: string[]
}>()
</script>

<template>
  <section class="chapter-intro">
    <h2>{{ title }}</h2>
    <div class="doc">对应讲义：<code>{{ doc }}</code></div>
    <ul>
      <li v-for="point in points" :key="point">{{ point }}</li>
    </ul>
  </section>
</template>
