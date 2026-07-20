import type { DailySection } from "@task/domain";
import { useEffect, useState } from "react";
import { api } from "../lib/api";
import { todayString } from "../lib/format";

// 今日のセクション構成をAPIから取得する（daily_sectionsはAPI側で自動生成）
export function useTodaySections() {
  const [dailySections, setDailySections] = useState<readonly DailySection[]>(
    [],
  );

  useEffect(() => {
    api
      .getDailySections(todayString())
      .then(setDailySections)
      .catch(console.error);
  }, []);

  return { dailySections };
}
