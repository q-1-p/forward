import type { DailySection } from "@task/domain";
import { useCallback, useEffect, useState } from "react";
import { api } from "../lib/api";

// 指定日のセクション構成をAPIから取得する（daily_sectionsはAPI側で自動生成）
export function useTodaySections(date: string) {
  const [dailySections, setDailySections] = useState<readonly DailySection[]>(
    [],
  );

  const refetch = useCallback(
    () =>
      api.getDailySections(date).then(setDailySections).catch(console.error),
    [date],
  );

  useEffect(() => {
    refetch();
  }, [refetch]);

  return { dailySections, refetch };
}
