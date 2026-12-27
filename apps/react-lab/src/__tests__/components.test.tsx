import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { Order } from '@lab/mock-api';
import { OrderTable } from '../components/OrderTable';
import { Modal } from '../components/Modal';
import { StatusBadge } from '../components/StatusBadge';

/** 组件测试：按用户能看到的文本/角色查询，不碰内部 state。 */
const sampleOrder: Order = {
  id: 1, no: 'ORD-20261201-0001', storeId: 1, storeName: '赤羽台店',
  status: 'SUBMITTED', total: 1960, createdAt: '2026-12-01T09:30:00.000Z',
  items: [{ dishId: 1, name: '招牌牛肉饭套餐', qty: 2, price: 980, amount: 1960 }],
};

describe('OrderTable', () => {
  it('渲染订单行：单号、门店、状态标签、总额', () => {
    render(<OrderTable orders={[sampleOrder]} />);
    expect(screen.getByText('ORD-20261201-0001')).toBeInTheDocument();
    expect(screen.getByText('赤羽台店')).toBeInTheDocument();
    expect(screen.getByText('已提交')).toBeInTheDocument();
    expect(screen.getByText('1,960')).toBeInTheDocument();
  });

  it('空列表显示空态文案', () => {
    render(<OrderTable orders={[]} />);
    expect(screen.getByText('暂无订单')).toBeInTheDocument();
  });

  it('点击行触发 onRowClick 并传回该订单', () => {
    const onRowClick = vi.fn();
    render(<OrderTable orders={[sampleOrder]} onRowClick={onRowClick} />);
    fireEvent.click(screen.getByText('ORD-20261201-0001'));
    expect(onRowClick).toHaveBeenCalledTimes(1);
    expect(onRowClick.mock.calls[0][0].id).toBe(1);
  });
});

describe('Modal / StatusBadge', () => {
  it('Modal 打开时渲染 children，点关闭触发 onClose；关闭时不渲染', () => {
    const onClose = vi.fn();
    const { rerender } = render(
      <Modal open title="测试弹窗" onClose={onClose}><p>弹窗内容</p></Modal>,
    );
    expect(screen.getByText('弹窗内容')).toBeInTheDocument();
    fireEvent.click(screen.getByText('关闭'));
    expect(onClose).toHaveBeenCalledTimes(1);
    rerender(<Modal open={false} title="测试弹窗" onClose={onClose}><p>弹窗内容</p></Modal>);
    expect(screen.queryByText('弹窗内容')).not.toBeInTheDocument();
  });

  it('StatusBadge 把状态码映射为中文标签', () => {
    render(<StatusBadge status="DELIVERED" />);
    expect(screen.getByText('已配送')).toBeInTheDocument();
  });
});
