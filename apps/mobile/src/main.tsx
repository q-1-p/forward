import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.tsx";

// キーボード表示でOSが visual viewport を縮小/移動しても、
// アプリ全体（fixed のシート含む）を可視領域内に収めるための同期
const syncViewport = () => {
  const vv = window.visualViewport;
  // レイアウト前は height が 0 のことがある → 0 は無視し 100dvh フォールバックに任せる
  if (vv === null || vv.height === 0) return;
  const root = document.documentElement;
  root.style.setProperty("--vvh", `${vv.height}px`);
  root.style.setProperty("--vvt", `${vv.offsetTop}px`);
};
window.visualViewport?.addEventListener("resize", syncViewport);
window.visualViewport?.addEventListener("scroll", syncViewport);
window.addEventListener("resize", syncViewport);
syncViewport();

const rootElement = document.getElementById("root");
if (rootElement === null) throw new Error("#root not found");

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
