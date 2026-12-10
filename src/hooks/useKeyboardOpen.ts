"use client";

// 터치 기기에서 화면 키보드가 열렸는지 추정한다.
// 보이는 영역 높이가 평소 최대 높이보다 150px 이상 줄면 열린 것으로 본다.
import { useEffect, useState } from "react";
import { useIsCoarsePointer } from "./useMediaQuery";

const KEYBOARD_THRESHOLD_PX = 150;

export function useKeyboardOpen(): boolean {
  const coarse = useIsCoarsePointer();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!coarse) return;
    const viewport = window.visualViewport;
    let baseline = window.innerHeight;

    const update = () => {
      baseline = Math.max(baseline, window.innerHeight);
      const visible = viewport?.height ?? window.innerHeight;
      setOpen(baseline - visible > KEYBOARD_THRESHOLD_PX);
    };
    const resetBaseline = () => {
      baseline = window.innerHeight;
      update();
    };

    viewport?.addEventListener("resize", update);
    window.addEventListener("resize", update);
    window.addEventListener("orientationchange", resetBaseline);
    return () => {
      viewport?.removeEventListener("resize", update);
      window.removeEventListener("resize", update);
      window.removeEventListener("orientationchange", resetBaseline);
    };
  }, [coarse]);

  return coarse && open;
}
