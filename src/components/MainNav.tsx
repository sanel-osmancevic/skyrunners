"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import useMenu from "@/components/useMenu";

const STANDINGS_VIEWS = [
  { id: "pojedinacni", href: "/dashboard", label: "Pojedinačni" },
  { id: "grupni", href: "/dashboard/grupni", label: "Grupni" },
] as const;

export type StandingsState = {
  /** Otvoreni pregled tabele uspeha. */
  view: (typeof STANDINGS_VIEWS)[number]["id"];
  /** Izabrani filteri kao nastavak adrese, da ostanu pri prelasku na drugi pregled. */
  query: string;
};

type Props = {
  /** Tabovi koji vode pravo na stranicu. */
  children: ReactNode;
  /** Ikonica i naziv taba „Tabela uspeha”. */
  standingsTab: ReactNode;
  tabCls: string;
  /** Zadaje se samo na stranicama tabele uspeha. */
  standings?: StandingsState;
};

/** Glavni meni; poslednji tab otvara podmeni sa pregledima tabele uspeha. */
export default function MainNav({ children, standingsTab, tabCls, standings }: Props) {
  const { open, setOpen, ref } = useMenu();

  return (
    // Podmeni stoji van <nav>, jer meni na uskom ekranu seče sadržaj.
    <div ref={ref} className="relative mb-2 w-fit max-w-full sm:mb-3">
      <nav
        aria-label="Glavni meni"
        // Izbor drugog taba zatvara podmeni.
        onClick={(e) => !(e.target as Element).closest("button") && setOpen(false)}
        className="flex w-fit max-w-full gap-0.5 overflow-x-auto rounded-full bg-white/10 p-1 text-xs ring-1 ring-white/15 ring-inset min-[375px]:text-sm sm:gap-1"
      >
        {children}
        <button
          type="button"
          aria-expanded={open}
          aria-current={standings ? "page" : undefined}
          onClick={() => setOpen((value) => !value)}
          className={`${tabCls} cursor-pointer aria-expanded:bg-white/15 aria-[current=page]:aria-expanded:bg-white`}
        >
          {standingsTab}
          <span aria-hidden className="-ml-1 text-[10px] max-[359px]:hidden">▾</span>
        </button>
      </nav>
      <div
        hidden={!open}
        className="absolute top-full right-0 z-20 mt-1 w-44 overflow-hidden rounded-lg border border-slate-200 bg-white py-1 text-sm text-slate-700 shadow-lg"
      >
        {STANDINGS_VIEWS.map((view) => (
          <Link
            key={view.id}
            href={`${view.href}${standings?.query ?? ""}`}
            aria-current={view.id === standings?.view ? "page" : undefined}
            onClick={() => setOpen(false)}
            className="block px-4 py-2 hover:bg-slate-100 aria-[current=page]:bg-brand/10 aria-[current=page]:font-semibold aria-[current=page]:text-brand max-sm:py-3"
          >
            {view.label}
          </Link>
        ))}
      </div>
    </div>
  );
}
