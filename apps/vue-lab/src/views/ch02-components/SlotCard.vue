<script setup lang="ts">
/**
 * 插槽演示卡片：默认插槽放正文，具名插槽 header/footer 定制头尾，
 * 作用域插槽把子组件内部数据（expanded）传回父组件的插槽内容。
 * 类比 Java：模板方法模式——骨架在子组件，具体内容由调用方填。
 */
import { ref } from 'vue'

defineProps<{ title: string }>()
const expanded = ref(true)
</script>

<template>
  <div class="card">
    <div class="row">
      <h3 style="margin: 0">{{ title }}</h3>
      <span class="spacer" />
      <slot name="header" />
      <button class="btn" @click="expanded = !expanded">{{ expanded ? '收起' : '展开' }}</button>
    </div>
    <!-- 作用域插槽：父组件 <template #default="{ expanded }"> 能拿到这个状态 -->
    <div v-if="expanded" style="margin-top: 10px">
      <slot :expanded="expanded" />
    </div>
    <div v-if="$slots.footer" style="margin-top: 10px">
      <slot name="footer" />
    </div>
  </div>
</template>
