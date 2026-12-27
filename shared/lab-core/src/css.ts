/**
 * L2 CSS 布局核心逻辑（纯函数，可单测）。
 * 后端类比：选择器优先级 ≈ 规则引擎的权重排序；层叠上下文 ≈ 作用域/命名空间，
 * z-index 只在同一上下文内比较，跨上下文先比祖先——这正是「z-index:9999 还被盖住」的原因。
 */

/** 计算选择器特异性 (a,b,c)：a=ID 数，b=类/属性/伪类数，c=元素/伪元素数。简化版：不处理 :is/:where 嵌套。 */
export function specificity(selector: string): [number, number, number] {
  const s = selector.trim()
  const a = (s.match(/#[\w-]+/g) ?? []).length
  const b =
    (s.match(/\.[\w-]+/g) ?? []).length +
    (s.match(/\[[^\]]+\]/g) ?? []).length +
    (s.match(/(?<!:):(?!:)[a-z-]+/gi) ?? []).length
  const pseudoElements = (s.match(/::[a-z-]+/gi) ?? []).length
  // 去掉已计数的部分后，剩下的裸标识符才是元素选择器
  const rest = s
    .replace(/#[\w-]+/g, ' ')
    .replace(/\.[\w-]+/g, ' ')
    .replace(/\[[^\]]+\]/g, ' ')
    .replace(/::?[a-z-]+(\([^)]*\))?/gi, ' ')
    .replace(/[>+~*,]/g, ' ')
  const elements = rest.split(/\s+/).filter(Boolean).length
  return [a, b, elements + pseudoElements]
}

/** 比较两个特异性：逐位比较，返回 >0 表示 x 胜。注意不是十进制进位，10 个类也赢不了 1 个 ID。 */
export function compareSpecificity(x: [number, number, number], y: [number, number, number]): number {
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] - y[i]
  return 0
}

/** 响应式断点判定（与演示页媒体查询一致）：移动优先，min-width 逐级覆盖。 */
export function breakpointForWidth(width: number): 'mobile' | 'tablet' | 'desktop' {
  if (width < 640) return 'mobile'
  if (width < 1024) return 'tablet'
  return 'desktop'
}

/** Grid 列数：auto-fit + minmax(min,1fr) 的等价计算——容器能塞下几列就几列，至少 1 列。 */
export function gridColumns(containerWidth: number, minColWidth: number, gap: number): number {
  if (containerWidth <= 0) return 1
  return Math.max(1, Math.floor((containerWidth + gap) / (minColWidth + gap)))
}

export interface StackItem {
  name: string
  /** 所属层叠上下文的祖先 z-index（根上下文为 0）；先比它，再比自身 z */
  contextZ: number
  z: number
}

/** 层叠排序：先比上下文祖先，再比自身 z-index；同值按 DOM 顺序（后者居上）。返回从底到顶。 */
export function stackingOrder(items: StackItem[]): string[] {
  return items
    .map((it, i) => ({ ...it, i }))
    .sort((p, q) => p.contextZ - q.contextZ || p.z - q.z || p.i - q.i)
    .map((it) => it.name)
}
