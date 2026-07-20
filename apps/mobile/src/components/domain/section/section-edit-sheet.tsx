import type { Section } from "@task/domain";
import { type FormEvent, useState } from "react";
import "./section-edit-sheet.css";

// section未指定なら追加、指定ありなら編集（保存・削除）
export function SectionEditSheet({
  section,
  onSave,
  onDelete,
  onClose,
}: {
  section?: Section;
  onSave: (changes: { name: string; time: string }) => void;
  onDelete?: () => void;
  onClose: () => void;
}) {
  const [name, setName] = useState(section?.name ?? "");
  const [time, setTime] = useState(section?.time ?? "06:00");

  const canSubmit = name.trim() !== "";

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canSubmit) return;
    onSave({ name: name.trim(), time });
    onClose();
  };

  const handleDelete = () => {
    if (!window.confirm("このセクションを削除しますか？")) return;
    onDelete?.();
    onClose();
  };

  return (
    <div className="section-edit-sheet__overlay">
      <button
        type="button"
        className="section-edit-sheet__backdrop"
        onClick={onClose}
        aria-label="閉じる"
      />
      <form className="section-edit-sheet" onSubmit={submit}>
        <div className="section-edit-sheet__header">
          <input
            className="section-edit-sheet__title"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="セクション名"
          />
          <button
            type="button"
            className="section-edit-sheet__close"
            onClick={onClose}
            aria-label="閉じる"
          >
            ×
          </button>
        </div>

        <label className="section-edit-sheet__field">
          <span>開始時刻</span>
          <input
            type="time"
            value={time}
            onChange={(event) => setTime(event.target.value)}
          />
        </label>

        <button
          type="submit"
          className="section-edit-sheet__submit"
          disabled={!canSubmit}
        >
          {section === undefined ? "追加" : "保存"}
        </button>
        {section !== undefined && (
          <button
            type="button"
            className="section-edit-sheet__delete"
            onClick={handleDelete}
          >
            削除
          </button>
        )}
      </form>
    </div>
  );
}
