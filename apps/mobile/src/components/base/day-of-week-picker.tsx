import { DAY_LABELS } from "../../lib/format";
import "./day-of-week-picker.css";

export function DayOfWeekPicker({
  value,
  onChange,
}: {
  value: readonly number[];
  onChange: (days: number[]) => void;
}) {
  const toggle = (day: number) => {
    const next = value.includes(day)
      ? value.filter((d) => d !== day)
      : [...value, day];
    onChange(next.sort((a, b) => a - b));
  };

  return (
    <div className="day-of-week-picker">
      {DAY_LABELS.map((label, day) => (
        <button
          key={label}
          type="button"
          className={`day-of-week-picker__day${
            value.includes(day) ? " day-of-week-picker__day--active" : ""
          }`}
          onClick={() => toggle(day)}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
