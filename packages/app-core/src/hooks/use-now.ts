import { useEffect, useState } from "react";

// 一定間隔で進む現在時刻。経過時間のように秒が動く表示で使う
export function useNow(intervalMs: number): Date {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);

  return now;
}
