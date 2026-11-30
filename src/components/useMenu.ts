"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";

/**
 * Stanje podmenija u zaglavlju. Zatvaraju ga Esc i klik van elementa kome je dat `ref`,
 * a posle odlaska sa stranice ponovo kreće zatvoren.
 */
export default function useMenu() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  // Next čuva stanje napuštenih stranica, a meni treba uvek da krene zatvoren.
  useLayoutEffect(() => () => setOpen(false), []);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return { open, setOpen, ref };
}
