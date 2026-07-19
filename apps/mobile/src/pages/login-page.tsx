import { useState } from "react";
import "./login-page.css";

type Props = {
  onLogin: (password: string) => Promise<void>;
};

export function LoginPage({ onLogin }: Props) {
  const [password, setPassword] = useState("");
  const [hasError, setHasError] = useState(false);

  return (
    <form
      className="login-page"
      onSubmit={(e) => {
        e.preventDefault();
        setHasError(false);
        onLogin(password).catch(() => setHasError(true));
      }}
    >
      <h1 className="login-page__title">ログイン</h1>
      <input
        className="login-page__input"
        type="password"
        placeholder="パスワード"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />
      {hasError && <p className="login-page__error">パスワードが違います</p>}
      <button
        className="login-page__submit"
        type="submit"
        disabled={password === ""}
      >
        ログイン
      </button>
    </form>
  );
}
