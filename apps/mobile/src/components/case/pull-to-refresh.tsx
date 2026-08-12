import { type ReactNode, useEffect, useRef, useState } from "react";
import "./pull-to-refresh.css";

// 引っ張り量がこれを超えたら更新。指の移動量はRESISTANCEで割り引いて重さを出す
const PULL_THRESHOLD = 64;
const MAX_PULL = 96;
const RESISTANCE = 0.5;
// 引っ張りかどうかを判定し始める最小移動量
const MOVE_SLOP = 4;
// dnd-kitのTouchSensorと同じ長押し時間。これを超えてから指が動いた場合は
// 並び替えドラッグの開始とみなし、引っ張りには入らない
const DRAG_DELAY_MS = 250;
// 即座に応答が返っても更新した手応えが残るようにする最短表示時間
const MIN_SPIN_MS = 400;
// 引っ張り0のときにインジケーターを上端の外へ隠しておく距離
const INDICATOR_HIDDEN = 48;

type Phase = "idle" | "watching" | "pulling";

function SpinnerIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <path
        d="M12 4a8 8 0 1 1-5.66 2.34"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * スクロールコンテナ。先頭で下方向に引っ張ると onRefresh を呼ぶ。
 * html/bodyのスクロールを止めている都合でブラウザ標準の引っ張り更新が働かないため、
 * PWAでもブラウザでも同じ挙動になるよう自前で実装する。
 */
export function PullToRefresh({
  className,
  onRefresh,
  children,
}: {
  className?: string;
  onRefresh: () => Promise<unknown>;
  children: ReactNode;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);
  // リスナーは張り替えずに常に最新のonRefreshを呼ぶ
  const onRefreshRef = useRef(onRefresh);
  onRefreshRef.current = onRefresh;

  const [pull, setPull] = useState(0);
  const [isPulling, setIsPulling] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  useEffect(() => {
    const element = scrollRef.current;
    if (element === null) return;

    let phase: Phase = "idle";
    let startX = 0;
    let startY = 0;
    let startedAt = 0;
    let pulled = 0;
    let refreshing = false;

    const setPulled = (value: number) => {
      pulled = value;
      setPull(value);
    };

    const endPhase = () => {
      phase = "idle";
      setIsPulling(false);
    };

    const runRefresh = () => {
      refreshing = true;
      setIsRefreshing(true);
      setPulled(PULL_THRESHOLD);
      Promise.all([
        onRefreshRef.current(),
        new Promise((resolve) => setTimeout(resolve, MIN_SPIN_MS)),
      ])
        .catch(console.error)
        .finally(() => {
          refreshing = false;
          setIsRefreshing(false);
          setPulled(0);
        });
    };

    const handleTouchStart = (event: TouchEvent) => {
      const touch = event.touches[0];
      if (refreshing || event.touches.length !== 1 || touch === undefined) {
        phase = "idle";
        return;
      }
      startX = touch.clientX;
      startY = touch.clientY;
      startedAt = performance.now();
      phase = element.scrollTop <= 0 ? "watching" : "idle";
    };

    const handleTouchMove = (event: TouchEvent) => {
      const touch = event.touches[0];
      if (phase === "idle" || touch === undefined) return;

      const dx = touch.clientX - startX;
      const dy = touch.clientY - startY;

      if (phase === "watching") {
        if (Math.abs(dx) < MOVE_SLOP && Math.abs(dy) < MOVE_SLOP) return;
        const isPull =
          dy > 0 &&
          dy > Math.abs(dx) &&
          element.scrollTop <= 0 &&
          performance.now() - startedAt < DRAG_DELAY_MS;
        if (!isPull) {
          phase = "idle";
          return;
        }
        phase = "pulling";
        setIsPulling(true);
      }

      // 引っ張り中はスクロール（iOSのバウンス）を止めて指に追従させる
      if (event.cancelable) event.preventDefault();
      setPulled(Math.min(dy * RESISTANCE, MAX_PULL));
    };

    const handleTouchEnd = () => {
      if (phase !== "pulling") {
        phase = "idle";
        return;
      }
      endPhase();
      if (pulled < PULL_THRESHOLD) {
        setPulled(0);
        return;
      }
      runRefresh();
    };

    const handleTouchCancel = () => {
      if (phase === "pulling") setPulled(0);
      endPhase();
    };

    element.addEventListener("touchstart", handleTouchStart, { passive: true });
    element.addEventListener("touchmove", handleTouchMove, { passive: false });
    element.addEventListener("touchend", handleTouchEnd);
    element.addEventListener("touchcancel", handleTouchCancel);
    return () => {
      element.removeEventListener("touchstart", handleTouchStart);
      element.removeEventListener("touchmove", handleTouchMove);
      element.removeEventListener("touchend", handleTouchEnd);
      element.removeEventListener("touchcancel", handleTouchCancel);
    };
  }, []);

  const progress = Math.min(pull / PULL_THRESHOLD, 1);

  return (
    <div
      ref={scrollRef}
      className={
        className === undefined
          ? "pull-to-refresh"
          : `pull-to-refresh ${className}`
      }
      data-pulling={isPulling}
    >
      <div className="pull-to-refresh__indicator" aria-hidden={pull === 0}>
        <div
          className="pull-to-refresh__spinner"
          data-refreshing={isRefreshing}
          style={{
            transform: `translateY(${pull - INDICATOR_HIDDEN}px)`,
            opacity: progress,
          }}
        >
          <span
            className="pull-to-refresh__icon"
            style={
              isRefreshing
                ? undefined
                : { transform: `rotate(${progress * 270}deg)` }
            }
          >
            <SpinnerIcon />
          </span>
        </div>
      </div>
      {children}
    </div>
  );
}
