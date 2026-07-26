import {
  DAY_LABELS,
  defaultFrequency,
  FREQUENCY_TYPE_LABELS,
  type RoutineFrequencyType,
  WEEK_OPTIONS,
} from "@task/app-core";
import { RoutineFrequency } from "@task/domain";
import { DayOfWeekPicker } from "../../base/day-of-week-picker";
import "./routine-frequency-picker.css";

// 常に妥当な頻度だけをonChangeする（不正入力は無視して現在値を維持）
export function RoutineFrequencyPicker({
  value,
  onChange,
}: {
  value: RoutineFrequency;
  onChange: (frequency: RoutineFrequency) => void;
}) {
  return (
    <div className="routine-frequency-picker">
      <label className="routine-frequency-picker__field">
        <span>頻度</span>
        <select
          value={value.type}
          onChange={(event) =>
            onChange(
              defaultFrequency(event.target.value as RoutineFrequencyType),
            )
          }
        >
          {Object.entries(FREQUENCY_TYPE_LABELS).map(([type, label]) => (
            <option key={type} value={type}>
              {label}
            </option>
          ))}
        </select>
      </label>

      {value.type === "weekly" && (
        <DayOfWeekPicker
          value={value.daysOfWeek}
          onChange={(days) => {
            if (days.length > 0) onChange(RoutineFrequency.weekly(days));
          }}
        />
      )}

      {value.type === "interval" && (
        <>
          <label className="routine-frequency-picker__field">
            <span>間隔(日)</span>
            <input
              type="number"
              min="1"
              value={value.days}
              onChange={(event) => {
                const days = Number(event.target.value);
                if (Number.isInteger(days) && days >= 1) {
                  onChange(RoutineFrequency.interval(days, value.startDate));
                }
              }}
            />
          </label>
          <label className="routine-frequency-picker__field">
            <span>起点日</span>
            <input
              type="date"
              value={value.startDate}
              onChange={(event) => {
                if (event.target.value !== "") {
                  onChange(
                    RoutineFrequency.interval(value.days, event.target.value),
                  );
                }
              }}
            />
          </label>
        </>
      )}

      {value.type === "monthlyByDate" && (
        <label className="routine-frequency-picker__field">
          <span>日付</span>
          <input
            type="number"
            min="1"
            max="31"
            value={value.dayOfMonth}
            onChange={(event) => {
              const day = Number(event.target.value);
              if (Number.isInteger(day) && day >= 1 && day <= 31) {
                onChange(RoutineFrequency.monthlyByDate(day));
              }
            }}
          />
        </label>
      )}

      {value.type === "monthlyByWeek" && (
        <label className="routine-frequency-picker__field">
          <span>週・曜日</span>
          <span className="routine-frequency-picker__inline">
            <select
              value={value.week}
              onChange={(event) =>
                onChange(
                  RoutineFrequency.monthlyByWeek(
                    Number(event.target.value),
                    value.dayOfWeek,
                  ),
                )
              }
            >
              {WEEK_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <select
              value={value.dayOfWeek}
              onChange={(event) =>
                onChange(
                  RoutineFrequency.monthlyByWeek(
                    value.week,
                    Number(event.target.value),
                  ),
                )
              }
            >
              {DAY_LABELS.map((label, day) => (
                <option key={label} value={day}>
                  {label}曜
                </option>
              ))}
            </select>
          </span>
        </label>
      )}
    </div>
  );
}
