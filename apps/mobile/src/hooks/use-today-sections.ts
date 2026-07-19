import type { DailySection, Section } from "@task/domain";
import { useEffect, useState } from "react";
import { api } from "../lib/api";

// 今日のセクション構成をAPIから取得する（daily_sectionsはAPI側で自動生成）
export function useTodaySections() {
  const [sections, setSections] = useState<readonly Section[]>([]);
  const [dailySections, setDailySections] = useState<readonly DailySection[]>(
    [],
  );

  useEffect(() => {
    const today = new Date().toISOString().slice(0, 10);
    api.getSections().then(setSections).catch(console.error);
    api.getDailySections(today).then(setDailySections).catch(console.error);
  }, []);

  return { sections, dailySections };
}
