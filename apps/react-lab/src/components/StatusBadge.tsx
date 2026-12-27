import type { OrderStatus } from '@lab/mock-api';

/** 状态 → 中文标签 + 颜色。Record<OrderStatus, ...> 保证状态加新值时编译报错提醒补齐。 */
const META: Record<OrderStatus, { label: string; className: string }> = {
  DRAFT: { label: '草稿', className: 'badge-draft' },
  SUBMITTED: { label: '已提交', className: 'badge-submitted' },
  APPROVED: { label: '已批准', className: 'badge-approved' },
  REJECTED: { label: '已驳回', className: 'badge-rejected' },
  DELIVERED: { label: '已配送', className: 'badge-delivered' },
};

export const STATUS_OPTIONS: { value: OrderStatus; label: string }[] = (
  Object.keys(META) as OrderStatus[]
).map((value) => ({ value, label: META[value].label }));

export function StatusBadge({ status }: { status: OrderStatus }) {
  const meta = META[status];
  return <span className={`badge ${meta.className}`}>{meta.label}</span>;
}
