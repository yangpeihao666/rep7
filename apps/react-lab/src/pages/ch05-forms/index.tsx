import { useMemo, useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createOrder, DISHES, STORES, type Order } from '@lab/mock-api';
import { ChapterIntro } from '../../components/ChapterIntro';

/**
 * ch05 复杂表单（订货单新建）：
 * - 行项目动态增删：数组 state + 不可变更新；每行要有稳定 key（本地自增 id），
 *   不能用下标——删中间行时下标错位，input 内容会串行（经典 bug）。
 * - 金额联动：总额是派生值，用 useMemo 算，不要再存一份 state 手工同步
 *   （双写必不一致，类比后端冗余字段要靠触发器维护的痛苦）。
 *   注意前端算的只是预览，落库金额以服务端为准（防篡改）。
 * - 校验：提交时全量校验 + 行内错误提示；服务端校验仍是最后防线。
 * - 提交防重复：mutation.isPending 期间禁用按钮（类比后端幂等键的前端版，
 *   真正的幂等仍需服务端）。
 */
interface Line { key: number; dishId: number; qty: number }
let nextKey = 1;
const newLine = (): Line => ({ key: nextKey++, dishId: DISHES[0].id, qty: 1 });

export default function Ch05() {
  const queryClient = useQueryClient();
  const [storeId, setStoreId] = useState(STORES[0].id);
  const [lines, setLines] = useState<Line[]>([newLine()]);
  const [remark, setRemark] = useState('');
  const [errors, setErrors] = useState<string[]>([]);
  const [created, setCreated] = useState<Order | null>(null);

  const dishById = useMemo(() => new Map(DISHES.map((d) => [d.id, d])), []);
  const total = useMemo(
    () => lines.reduce((sum, l) => sum + (dishById.get(l.dishId)?.price ?? 0) * l.qty, 0),
    [lines, dishById],
  );

  const updateLine = (key: number, patch: Partial<Line>) =>
    setLines((prev) => prev.map((l) => (l.key === key ? { ...l, ...patch } : l)));
  const removeLine = (key: number) =>
    setLines((prev) => (prev.length > 1 ? prev.filter((l) => l.key !== key) : prev));

  const mutation = useMutation({
    mutationFn: () => createOrder({
      storeId,
      items: lines.map(({ dishId, qty }) => ({ dishId, qty })),
      remark: remark.trim() || undefined,
    }),
    onSuccess: (order) => {
      setCreated(order);
      setErrors([]);
      queryClient.invalidateQueries({ queryKey: ['orders'] }); // 列表缓存失效
    },
    onError: (e) => setErrors([(e as Error).message]),
  });

  const validate = (): string[] => {
    const errs: string[] = [];
    if (lines.length === 0) errs.push('至少一行明细');
    const seen = new Set<number>();
    lines.forEach((l, i) => {
      if (!Number.isInteger(l.qty) || l.qty <= 0) errs.push(`第 ${i + 1} 行数量必须为正整数`);
      if (l.qty > 999) errs.push(`第 ${i + 1} 行数量过大（上限 999）`);
      if (seen.has(l.dishId)) errs.push(`菜品重复：${dishById.get(l.dishId)?.name}，请合并数量`);
      seen.add(l.dishId);
    });
    if (remark.length > 100) errs.push('备注不能超过 100 字');
    return errs;
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (mutation.isPending) return; // 防重复提交（按钮禁用之外的第二道）
    const errs = validate();
    setErrors(errs);
    setCreated(null);
    if (errs.length === 0) mutation.mutate();
  };

  return (
    <>
      <ChapterIntro
        title="ch05 复杂表单"
        lecture="讲义 ch05（与 Vue 版同场景：订货单新建）"
        points={[
          '行项目动态增删：数组不可变更新 + 稳定 key（禁用下标）',
          '金额联动：总额是派生值（useMemo），不存第二份 state；落库以服务端算价为准',
          '校验：正整数、重复菜品、备注长度，错误集中展示',
          '提交防重复：isPending 禁用按钮 + 提交函数内二次拦截',
        ]}
      />
      <form className="card" onSubmit={onSubmit}>
        <div className="row">
          <label>订货门店：
            <select value={storeId} onChange={(e) => setStoreId(Number(e.target.value))}>
              {STORES.map((s) => <option key={s.id} value={s.id}>{s.name}（{s.region}）</option>)}
            </select>
          </label>
        </div>
        <table className="table">
          <thead><tr><th>菜品</th><th>单价</th><th>数量</th><th>行金额</th><th>操作</th></tr></thead>
          <tbody>
            {lines.map((l) => {
              const dish = dishById.get(l.dishId)!;
              return (
                <tr key={l.key}>
                  <td>
                    <select value={l.dishId} onChange={(e) => updateLine(l.key, { dishId: Number(e.target.value) })}>
                      {DISHES.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                    </select>
                  </td>
                  <td className="num">¥{dish.price.toLocaleString()}/{dish.unit}</td>
                  <td>
                    <input type="number" min={1} value={l.qty} style={{ width: 80 }}
                      onChange={(e) => updateLine(l.key, { qty: Number(e.target.value) })} />
                  </td>
                  <td className="num">¥{(dish.price * l.qty).toLocaleString()}</td>
                  <td><button type="button" disabled={lines.length <= 1} onClick={() => removeLine(l.key)}>删除</button></td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <div className="row" style={{ marginTop: 10 }}>
          <button type="button" onClick={() => setLines((p) => [...p, newLine()])}>+ 添加行</button>
          <strong>预估总额：¥{total.toLocaleString()}</strong>
          <span className="hint">（前端预览，服务端重新算价落库）</span>
        </div>
        <div className="row">
          <label>备注：<input value={remark} onChange={(e) => setRemark(e.target.value)} placeholder="选填，≤100 字" style={{ width: 320 }} /></label>
        </div>
        {errors.length > 0 && (
          <div className="error">{errors.map((e) => <div key={e}>{e}</div>)}</div>
        )}
        {created && (
          <p className="ok">创建成功：{created.no}，状态 {created.status}，服务端总额 ¥{created.total.toLocaleString()}。去 ch03/ch04 列表可看到它（缓存已失效）。</p>
        )}
        <div className="row" style={{ marginTop: 12 }}>
          <button type="submit" className="primary" disabled={mutation.isPending}>
            {mutation.isPending ? '提交中…' : '提交订货单'}
          </button>
          <span className="hint">连点试试：提交中按钮禁用，不会重复建单。</span>
        </div>
      </form>
    </>
  );
}
