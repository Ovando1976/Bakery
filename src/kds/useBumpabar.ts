"use client";
import * as React from "react";
export function useBumpBar(actions: {
  start: () => void;
  ready: () => void;
  park: () => void;
  recall: () => void;
}) {
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const k = e.key.toLowerCase();
      if (k === "enter") actions.start();
      if (k === "r") actions.ready();
      if (k === "p") actions.park();
      if (k === "c") actions.recall();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [actions]);
}
