import type { Section } from "@task/domain";
import { type FormEvent, useState } from "react";
import { Modal } from "../../base/modal";

// section 未指定なら追加、指定ありなら編集（保存・削除）
export function SectionEditDialog({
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
    <Modal
      title={section === undefined ? "セクションを追加" : "セクションを編集"}
      onClose={onClose}
    >
      <form className="modal-form" onSubmit={submit}>
        <input
          className="modal-form__name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="セクション名"
        />

        <label className="modal-form__field">
          <span>開始時刻</span>
          <input
            type="time"
            value={time}
            onChange={(event) => setTime(event.target.value)}
          />
        </label>

        <p className="modal-form__note">
          時刻の変更は、生成済みの当日分には反映されず翌日以降に反映されます。
        </p>

        <div className="modal-form__actions">
          {onDelete !== undefined && (
            <button
              type="button"
              className="modal-form__button modal-form__button--danger"
              onClick={handleDelete}
            >
              削除
            </button>
          )}
          <button
            type="button"
            className="modal-form__button"
            onClick={onClose}
          >
            キャンセル
          </button>
          <button
            type="submit"
            className="modal-form__button modal-form__button--primary"
            disabled={!canSubmit}
          >
            {section === undefined ? "追加" : "保存"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
