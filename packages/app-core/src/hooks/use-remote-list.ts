import { type Dispatch, type SetStateAction, useEffect, useState } from "react";

export type RemoteList<T> = {
  items: readonly T[];
  setItems: Dispatch<SetStateAction<readonly T[]>>;
  refetch: () => Promise<void>;
  // 楽観更新の裏でAPIを呼び、失敗したらサーバーの状態に戻す
  sync: (promise: Promise<unknown>) => void;
};

// APIから取得した一覧を保持し、楽観更新とその巻き戻しを引き受ける。
// fetchItemsはuseCallbackで包んだものを渡す（取得条件が変わったときだけ再取得する）
export function useRemoteList<T>(
  fetchItems: () => Promise<readonly T[]>,
): RemoteList<T> {
  const [items, setItems] = useState<readonly T[]>([]);

  useEffect(() => {
    fetchItems().then(setItems).catch(console.error);
  }, [fetchItems]);

  const refetch = () => fetchItems().then(setItems).catch(console.error);

  return {
    items,
    setItems,
    refetch,
    sync: (promise) => {
      promise.catch((error) => {
        console.error(error);
        void refetch();
      });
    },
  };
}
