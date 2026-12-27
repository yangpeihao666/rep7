import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import type { Order } from '@lab/mock-api'
import OrderTable from '@/components/OrderTable.vue'
import StatusBadge from '@/components/StatusBadge.vue'
import SearchBox from '@/views/ch02-components/SearchBox.vue'

/**
 * 组件测试：mount 挂到 jsdom，断言对外契约——
 * props 进去渲染成什么、交互后 emit 什么，不测内部实现细节。
 */
const sampleOrder: Order = {
  id: 1,
  no: 'ORD-20261101-0001',
  storeId: 1,
  storeName: '赤羽台店',
  status: 'SUBMITTED',
  total: 1960,
  createdAt: '2026-11-01T09:00:00.000Z',
  items: [{ dishId: 1, name: '招牌牛肉饭套餐', qty: 2, price: 980, amount: 1960 }],
}

describe('StatusBadge', () => {
  it('按状态渲染中文标签与对应样式类', () => {
    const wrapper = mount(StatusBadge, { props: { status: 'APPROVED' } })
    expect(wrapper.text()).toBe('已批准')
    expect(wrapper.classes()).toContain('badge-APPROVED')
  })
})

describe('OrderTable', () => {
  it('渲染订单行，点击行 emit select 并带整单', async () => {
    const wrapper = mount(OrderTable, { props: { orders: [sampleOrder] } })
    expect(wrapper.text()).toContain('ORD-20261101-0001')
    expect(wrapper.text()).toContain('赤羽台店')
    await wrapper.find('tbody tr').trigger('click')
    expect(wrapper.emitted('select')?.[0]).toEqual([sampleOrder])
  })

  it('无订单时显示空状态（具名插槽默认内容）', () => {
    const wrapper = mount(OrderTable, { props: { orders: [] } })
    expect(wrapper.text()).toContain('暂无订单')
    expect(wrapper.find('table').exists()).toBe(false)
  })
})

describe('SearchBox（受控组件）', () => {
  it('输入时 emit update:modelValue，值由父组件持有', async () => {
    const wrapper = mount(SearchBox, { props: { modelValue: '' } })
    await wrapper.find('input').setValue('牛肉饭')
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual(['牛肉饭'])
  })
})
