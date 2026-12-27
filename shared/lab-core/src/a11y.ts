/**
 * L2 组件设计：无障碍与受控组件核心逻辑。
 * 后端类比：aria 属性 ≈ 接口契约的元数据——视觉是给人眼的，aria 是给辅助技术的「API」；
 * 受控组件 ≈ 服务端持有权威状态、前端只发意图（命令），与五系统「金额服务端算价」同构。
 */

/**
 * Roving tabindex 键盘导航：方向键在组内移动焦点，Home/End 跳首尾，
 * 循环或钳制由 loop 决定。返回新的焦点下标；非导航键返回原下标。
 * 这是 tablist / toolbar / radio 组等复合控件的 WAI-ARIA 标准模式。
 */
export function nextFocusIndex(
  current: number, key: string, count: number,
  opts: { loop?: boolean; orientation?: 'horizontal' | 'vertical' } = {},
): number {
  if (count <= 0) return -1
  const loop = opts.loop ?? true
  const horiz = (opts.orientation ?? 'horizontal') === 'horizontal'
  const move = (delta: number) =>
    loop ? (current + delta + count) % count
         : Math.min(count - 1, Math.max(0, current + delta))
  switch (key) {
    case 'ArrowRight': return horiz ? move(1) : current
    case 'ArrowLeft': return horiz ? move(-1) : current
    case 'ArrowDown': return horiz ? current : move(1)
    case 'ArrowUp': return horiz ? current : move(-1)
    case 'Home': return 0
    case 'End': return count - 1
    default: return current
  }
}

/** 受控数值输入的钳制：父组件持有 value，子组件只上报意图，父决定最终值（可拒绝/修正）。 */
export function clampControlled(raw: string, min: number, max: number, fallback: number): number {
  const n = Number(raw)
  if (raw.trim() === '' || Number.isNaN(n)) return fallback
  return Math.min(max, Math.max(min, n))
}

/** 生成稳定的 aria 关联 id（label/describedby 用），避免手写字符串拼错导致关联失效。 */
export function ariaIds(base: string) {
  return { label: `${base}-label`, input: `${base}-input`, hint: `${base}-hint`, error: `${base}-error` }
}

/**
 * 校验 aria 关联完整性：describedby 引用的每个 id 都必须真实存在，
 * 否则读屏会静默跳过——这是最常见的「写了 aria 却没生效」。
 */
export function checkAriaRefs(describedBy: string, existingIds: string[]): string[] {
  const set = new Set(existingIds)
  return describedBy.split(/\s+/).filter(Boolean).filter((id) => !set.has(id))
}
