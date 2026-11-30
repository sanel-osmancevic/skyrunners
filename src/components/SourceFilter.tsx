"use client";

import { useRouter } from "next/navigation";

type Props = {
  month: string;
  /** Izabrani sajt, ili "" za sve. */
  value: string;
  options: { value: string; label: string }[];
};

/** Izbor sajta čije se trke vide u kalendaru; menja adresu, da ostane i pri prelasku na drugi mesec. */
export default function SourceFilter({ month, value, options }: Props) {
  const router = useRouter();

  return (
    <label className="mb-4 flex items-center gap-2 text-sm font-medium text-slate-700">
      Izvor
      <select
        value={value}
        onChange={(e) => {
          const source = e.target.value ? `&izvor=${e.target.value}` : "";
          router.push(`/kalendar?mesec=${month}${source}`, { scroll: false });
        }}
        className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-base font-normal outline-none focus:border-brand focus:ring-2 focus:ring-brand/20 sm:flex-none sm:text-sm"
      >
        <option value="">Svi izvori</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}
