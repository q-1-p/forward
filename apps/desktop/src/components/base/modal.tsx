import { type ReactNode, useEffect, useRef } from "react";
import "./modal.css";

// ネイティブの <dialog showModal()> を使う。Escapeキー・フォーカストラップ・
// バックドロップの暗転はブラウザ標準の挙動に任せる。
export function Modal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (ref.current?.open === false) ref.current.showModal();
  }, []);

  const close = () => ref.current?.close();

  return (
    <dialog ref={ref} className="modal" onClose={onClose}>
      <div className="modal__header">
        <h2 className="modal__title">{title}</h2>
        <button
          type="button"
          className="modal__close"
          onClick={close}
          aria-label="閉じる"
        >
          ×
        </button>
      </div>
      {children}
    </dialog>
  );
}
