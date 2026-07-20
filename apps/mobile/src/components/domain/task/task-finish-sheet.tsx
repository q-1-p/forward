import "./task-finish-sheet.css";

// ルーチンタスクの完了時に「通常通り／イレギュラー」を1タップで記録する
export function TaskFinishSheet({
  taskTitle,
  onFinish,
  onClose,
}: {
  taskTitle: string;
  onFinish: (isIrregular: boolean) => void;
  onClose: () => void;
}) {
  const finish = (isIrregular: boolean) => {
    onFinish(isIrregular);
    onClose();
  };

  return (
    <div className="task-finish-sheet__overlay">
      <button
        type="button"
        className="task-finish-sheet__backdrop"
        onClick={onClose}
        aria-label="閉じる"
      />
      <div className="task-finish-sheet">
        <p className="task-finish-sheet__title">{taskTitle} を完了</p>
        <div className="task-finish-sheet__choices">
          <button
            type="button"
            className="task-finish-sheet__choice"
            onClick={() => finish(false)}
          >
            通常通り
          </button>
          <button
            type="button"
            className="task-finish-sheet__choice task-finish-sheet__choice--irregular"
            onClick={() => finish(true)}
          >
            イレギュラー
          </button>
        </div>
      </div>
    </div>
  );
}
