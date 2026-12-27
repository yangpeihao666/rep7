<script setup lang="ts" generic="T extends { id: number }">
/**
 * 泛型组件：generic="T extends { id: number }" 声明类型参数，
 * 类比 Java 的 class GenericList<T extends HasId>。
 * 父组件传 Dish[] 时，插槽参数 item 自动推导为 Dish，模板里写错字段编译报错；
 * 传 Store[] 则推导为 Store——一份组件、两处复用、类型不丢。
 * 约束 extends { id: number } 保证每行有稳定 key 可用。
 */
defineProps<{ items: T[] }>()

defineSlots<{
  /** 每行内容的渲染插槽，item 类型随传入数组推导。 */
  item: (props: { item: T; index: number }) => unknown
  empty?: () => unknown
}>()
</script>

<template>
  <ul v-if="items.length" style="margin: 0; padding-left: 18px; line-height: 1.9">
    <li v-for="(item, index) in items" :key="item.id">
      <slot name="item" :item="item" :index="index" />
    </li>
  </ul>
  <slot v-else name="empty"><p class="muted">暂无数据</p></slot>
</template>
