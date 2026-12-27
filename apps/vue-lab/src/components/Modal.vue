<script setup lang="ts">
import { onBeforeUnmount, watch } from 'vue'

/**
 * 通用弹窗：演示 slots（默认插槽 + 具名 footer 插槽）与 Teleport。
 * - props.open 控制显隐（受控组件：状态在父组件，弹窗自己不存 open）。
 * - emit('close') 通知父组件关闭；点遮罩、按 Esc、点 × 都走同一出口。
 * - Teleport 把 DOM 挪到 body 下，避免被父级 overflow/transform/z-index 困住，
 *   但逻辑上仍是当前组件的子树（props/emit 不受影响）。
 * 类比 Java Swing 的 JDialog：内容区由调用方填（插槽），关闭事件回调通知。
 */
const props = defineProps<{
  open: boolean
  title: string
}>()

const emit = defineEmits<{ close: [] }>()

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape') emit('close')
}

// 打开时才监听键盘，关闭/卸载时摘掉——监听器成对增删是基本功。
watch(
  () => props.open,
  (open) => {
    if (open) window.addEventListener('keydown', onKeydown)
    else window.removeEventListener('keydown', onKeydown)
  },
)
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown))
</script>

<template>
  <Teleport to="body">
    <div v-if="open" class="modal-mask" @click.self="emit('close')">
      <div class="modal-box" role="dialog" aria-modal="true" :aria-label="title">
        <header>
          <h3>{{ title }}</h3>
          <button class="btn" aria-label="关闭" @click="emit('close')">×</button>
        </header>
        <!-- 默认插槽：父组件写在 <Modal>...</Modal> 中间的内容落到这里 -->
        <slot />
        <!-- 具名插槽：父组件用 <template #footer> 定制底部按钮区 -->
        <footer v-if="$slots.footer">
          <slot name="footer" />
        </footer>
      </div>
    </div>
  </Teleport>
</template>
