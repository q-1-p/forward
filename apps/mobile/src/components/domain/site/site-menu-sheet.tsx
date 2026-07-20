import type { AppView } from "./site-footer";
import "./site-menu-sheet.css";

// フッターに置かない画面への遷移メニュー。画面が増えたらここに項目を足す
export function SiteMenuSheet({
  onSelect,
  onClose,
}: {
  onSelect: (view: AppView) => void;
  onClose: () => void;
}) {
  const select = (view: AppView) => {
    onSelect(view);
    onClose();
  };

  return (
    <div className="site-menu-sheet__overlay">
      <button
        type="button"
        className="site-menu-sheet__backdrop"
        onClick={onClose}
        aria-label="閉じる"
      />
      <div className="site-menu-sheet">
        <button
          type="button"
          className="site-menu-sheet__item"
          onClick={() => select("section")}
        >
          セクション管理
        </button>
      </div>
    </div>
  );
}
