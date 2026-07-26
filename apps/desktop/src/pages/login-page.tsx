import { useState } from "react";
import "./login-page.css";

export function LoginPage({
  onLogin,
}: {
  onLogin: (password: string) => Promise<void>;
}) {
  const [password, setPassword] = useState("");
  const [hasError, setHasError] = useState(false);

  return (
    <form
      className="login-page"
      onSubmit={(event) => {
        event.preventDefault();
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
        onChange={(event) => setPassword(event.target.value)}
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
