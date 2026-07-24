import type { TaskSuggestion } from "@task/api-client";
import { useEffect, useState } from "react";
import { api } from "../lib/api";

// 入力中のタイトルに部分一致する過去タスクを候補として返す（連続入力中は300ms待って問い合わせ）
export function useTaskSuggestions(query: string) {
  const [suggestions, setSuggestions] = useState<readonly TaskSuggestion[]>([]);

  useEffect(() => {
    if (query.trim() === "") {
      setSuggestions([]);
      return;
    }
    const timer = setTimeout(() => {
      api.getTaskSuggestions(query).then(setSuggestions).catch(console.error);
    }, 300);
    return () => clearTimeout(timer);
  }, [query]);

  return suggestions;
}
