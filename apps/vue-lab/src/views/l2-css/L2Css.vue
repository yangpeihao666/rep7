<script setup lang="ts">
import { computed, ref } from 'vue'
import ChapterIntro from '@/components/ChapterIntro.vue'
import { breakpointForWidth, compareSpecificity, gridColumns, specificity, stackingOrder } from '@lab/lab-core'

/**
 * L2 CSS 布局专题（双边实现：与 React 版同题对照，核心计算共用 @lab/lab-core）。
 * 选择双边而非单页共享的理由：布局本身框架无关，但 scoped 样式（Vue）vs CSS Modules/
 * 内联样式（React）的工程习惯不同，面试常问；演示逻辑相同、写法对照才有价值。
 */
const justify = ref('space-between')
const align = ref('center')
const direction = ref('row')
const gap = ref(12)
const containerW = ref(720)
const minCol = ref(180)
const cols = computed(() => gridColumns(containerW.value, minCol.value, 16))
const bp = computed(() => breakpointForWidth(containerW.value))
const selA = ref('#nav .item a')
const selB = ref('.menu .item.active span')
const specA = computed(() => specificity(selA.value))
const specB = computed(() => specificity(selB.value))
const winner = computed(() => {
  const c = compareSpecificity(specA.value, specB.value)
  return c > 0 ? 'A 胜' : c < 0 ? 'B 胜' : '平局：后写的规则胜（层叠顺序）'
})
const stack = stackingOrder([
  { name: '弹窗内按钮 z=9999（祖先上下文 z=1）', contextZ: 1, z: 9999 },
  { name: '页眉 z=2（根上下文）', contextZ: 2, z: 2 },
  { name: '普通卡片 z=0', contextZ: 0, z: 0 },
])
</script>

<template>
  <ChapterIntro title="L2 · CSS 布局：Flex / Grid / 响应式 / 层叠上下文" doc="docs/L2-01-CSS布局.md"
    :points="['Flex 一维、Grid 二维：先问自己排的是行还是面', '响应式 = 移动优先 + 断点逐级覆盖，不是写三套页面', 'z-index 只在同一层叠上下文内有效，9999 也越不过祖先']" />

  <section class="card">
    <h3>① Flex  playground（改参数看排布）</h3>
    <div class="row">
      <label>flex-direction
        <select v-model="direction" class="input"><option>row</option><option>column</option><option>row-reverse</option></select></label>
      <label>justify-content（主轴）
        <select v-model="justify" class="input">
          <option>flex-start</option><option>center</option><option>space-between</option><option>space-around</option>
        </select></label>
      <label>align-items（交叉轴）
        <select v-model="align" class="input"><option>stretch</option><option>center</option><option>flex-end</option></select></label>
      <label>gap {{ gap }}px <input v-model.number="gap" type="range" min="0" max="40" /></label>
    </div>
    <div class="flex-demo" :style="{ flexDirection: direction as any, justifyContent: justify, alignItems: align, gap: gap + 'px' }">
      <div v-for="n in 4" :key="n" class="box" :style="{ height: 36 + n * 10 + 'px' }">{{ n }}</div>
    </div>
    <p class="muted">后端类比：Flex ≈ 一行流水线（主轴排队、交叉轴对齐）；导航栏、按钮组、表单行都用它。</p>
  </section>

  <section class="card">
    <h3>② Grid + 响应式：auto-fit / minmax 自适应列数</h3>
    <div class="row">
      <label>容器宽 {{ containerW }}px <input v-model.number="containerW" type="range" min="320" max="1000" step="20" /></label>
      <label>最小列宽 {{ minCol }}px <input v-model.number="minCol" type="range" min="120" max="300" step="20" /></label>
      <span class="badge badge-APPROVED">{{ bp }} · {{ cols }} 列</span>
    </div>
    <div class="grid-demo" :style="{ width: containerW + 'px', maxWidth: '100%', gridTemplateColumns: `repeat(auto-fit, minmax(${minCol}px, 1fr))` }">
      <div v-for="n in 8" :key="n" class="box">门店 {{ n }}</div>
    </div>
    <p class="muted"><code>repeat(auto-fit, minmax({{ minCol }}px, 1fr))</code> 一行搞定响应式卡片墙，不用写媒体查询逐档改列数；断点（640/1024）管的是布局形态切换（如侧栏折叠）。</p>
  </section>

  <section class="card">
    <h3>③ 层叠上下文：为什么 z-index:9999 还被盖住</h3>
    <div class="stack-demo">
      <div class="stack-parent">弹窗容器（transform 形成层叠上下文，z=1）
        <div class="stack-child">按钮 z=9999</div>
      </div>
      <div class="stack-header">页眉 z=2</div>
    </div>
    <p class="muted">从底到顶：{{ stack.join(' → ') }}。transform / opacity&lt;1 / position+z-index 等都会创建层叠上下文；子元素先跟「父辈」比，输了就整体在下面。</p>
  </section>

  <section class="card">
    <h3>④ 特异性计算器（a=ID, b=类/伪类, c=元素）</h3>
    <div class="row">
      <input v-model="selA" class="input" aria-label="选择器 A" /> <code>({{ specA.join(',') }})</code>
      <span>vs</span>
      <input v-model="selB" class="input" aria-label="选择器 B" /> <code>({{ specB.join(',') }})</code>
      <strong>{{ winner }}</strong>
    </div>
    <p class="muted">逐位比较、不进位：10 个类也赢不了 1 个 ID。工程纪律：少用 ID 选择器与 !important，靠单类 + 层叠顺序管理样式。</p>
  </section>
</template>

<style scoped>
.flex-demo { display: flex; border: 1px dashed var(--line); border-radius: 8px; padding: 12px; min-height: 110px; background: #fbfcfd; }
.box { background: #dff3e8; border: 1px solid #9fd8ba; border-radius: 8px; padding: 10px 14px; font-size: 14px; }
.grid-demo { display: grid; gap: 16px; border: 1px dashed var(--line); border-radius: 8px; padding: 12px; transition: width .2s; }
.stack-demo { position: relative; height: 130px; border: 1px dashed var(--line); border-radius: 8px; }
.stack-parent { position: absolute; left: 16px; top: 16px; width: 300px; height: 96px; background: #e8f0fe; border-radius: 8px; padding: 8px; transform: translateZ(0); z-index: 1; font-size: 13px; }
.stack-child { position: absolute; right: -30px; bottom: 10px; background: #fde3e3; border: 1px solid #f0a3a3; padding: 8px 12px; border-radius: 8px; z-index: 9999; }
.stack-header { position: absolute; right: 16px; top: 16px; width: 220px; height: 96px; background: #fff3d6; border-radius: 8px; padding: 8px; z-index: 2; font-size: 13px; }
</style>
