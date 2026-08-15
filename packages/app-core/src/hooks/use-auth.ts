import { useState } from "react";
import { api } from "../lib/api";
import { clearToken, getToken, setToken } from "../lib/auth";

// ログイン状態。トークンは端末に持たせるので、再訪時はそのまま認証済みで始まる
export function useAuth() {
  const [isAuthed, setIsAuthed] = useState(() => getToken() !== null);

  return {
    isAuthed,

    login: async (password: string) => {
      const { token } = await api.login(password);
      setToken(token);
      setIsAuthed(true);
    },

    // 画面ごとの取得済みデータを残さないよう、状態を戻さず読み込み直す
    logout: () => {
      clearToken();
      window.location.reload();
    },
  };
}
