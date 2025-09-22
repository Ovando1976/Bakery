"use client";
import * as React from "react";
const KEY = "kds.station";
export function useStationLock() {
  const [station, setStation] = React.useState<string | null>(null);
  React.useEffect(() => {
    if (typeof window !== "undefined") {
      setStation(localStorage.getItem(KEY));
    }
  }, []);
  const lock = (s: string) => {
    localStorage.setItem(KEY, s);
    setStation(s);
  };
  const unlock = () => {
    localStorage.removeItem(KEY);
    setStation(null);
  };
  return { station, lock, unlock };
}
