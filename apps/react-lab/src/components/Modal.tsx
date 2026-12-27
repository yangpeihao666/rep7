import type { ReactNode } from 'react';

/**
 * Modal：children 演示。children 就是「调用方塞进标签中间的内容」，
 * 类比 Java 模板引擎的插槽 / Vue 的 slot。组件只管外框（遮罩、标题、关闭），
 * 内容由调用方决定——组合（composition）优于继承，这是 React 的核心思想。
 * 受控组件：open 由父组件 state 决定，本组件不持有开关状态。
 */
export interface ModalProps {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
}

export function Modal({ open, title, onClose, children }: ModalProps) {
  if (!open) return null;
  return (
    <div className="modal-mask" onClick={onClose}>
      {/* stopPropagation：点内容区不冒泡到遮罩，避免误关 */}
      <div className="modal-box" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={title}>
        <div className="modal-head">
          <strong>{title}</strong>
          <button type="button" onClick={onClose}>关闭</button>
        </div>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  );
}
