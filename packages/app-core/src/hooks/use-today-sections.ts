import { useCallback } from "react";
import { api } from "../lib/api";
import { useRemoteList } from "./use-remote-list";

// 指定日のセクション構成をAPIから取得する（daily_sectionsはAPI側で自動生成）
export function useTodaySections(date: string) {
  const { items: dailySections, refetch } = useRemoteList(
    useCallback(() => api.getDailySections(date), [date]),
  );

  return { dailySections, refetch };
}
