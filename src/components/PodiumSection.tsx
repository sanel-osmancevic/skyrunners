import type { Podiums } from "@/lib/race-stats";
import { statCardCls } from "@/components/StatCards";

const PLACES = [
  { key: "gold", medal: "🥇", label: "1. mesto", tint: "bg-amber-50" },
  { key: "silver", medal: "🥈", label: "2. mesto", tint: "bg-slate-100" },
  { key: "bronze", medal: "🥉", label: "3. mesto", tint: "bg-orange-50" },
] as const;

type Props = {
  all: Podiums;
  individual: Podiums;
  age: Podiums;
  team: Podiums;
  /** Kategorije su skrivene dok se ne otvore dugmetom. */
  collapsible?: boolean;
};

/** Postolja: ukupno po mestima i zasebna kartica za svaku kategoriju. */
export default function PodiumSection({ all, individual, age, team, collapsible = false }: Props) {
  const categories = [
    { label: "Individualna", podiums: individual },
    { label: "AGE kategorija", podiums: age },
    { label: "Timska", podiums: team },
  ];
  const cards = (
    <ul className="grid gap-3 sm:grid-cols-3">
      {categories.map((category) => (
        <li key={category.label} className={statCardCls}>
          <div className="flex items-baseline justify-between gap-3">
            <h3 className="font-semibold text-slate-700">{category.label}</h3>
            <p className="text-2xl font-bold text-brand">{category.podiums.total}</p>
          </div>
          <dl className="mt-3 grid grid-cols-3 border-t border-slate-100 pt-3">
            {PLACES.map(({ key, medal, label }) => (
              <div key={key} className="flex items-center justify-center gap-2">
                <dt title={label}>
                  <span aria-hidden className="text-xl">{medal}</span>
                  <span className="sr-only">{label}</span>
                </dt>
                <dd className="text-xl font-semibold text-slate-800">{category.podiums[key]}</dd>
              </div>
            ))}
          </dl>
        </li>
      ))}
    </ul>
  );

  return (
    <section className="mt-8">
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <h2 className="text-lg font-semibold text-brand">Postolja</h2>
        <p className="text-sm text-slate-500">
          ukupno <span className="ml-1 text-3xl font-bold text-brand">{all.total}</span>
        </p>
      </div>

      <dl className="grid grid-cols-3 gap-3">
        {PLACES.map(({ key, medal, label, tint }) => (
          <div key={key} className={`flex flex-col items-center rounded-xl border border-slate-200 py-4 shadow-sm ${tint}`}>
            <dt className="order-3 text-sm text-slate-600">{label}</dt>
            <dd className="order-2 text-4xl font-bold text-brand">{all[key]}</dd>
            <span aria-hidden className="order-1 mb-1 text-3xl">{medal}</span>
          </div>
        ))}
      </dl>

      {collapsible ? (
        <details className="group mt-3">
          <summary className="flex cursor-pointer list-none items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-brand shadow-sm hover:bg-slate-50 [&::-webkit-details-marker]:hidden">
            <span className="group-open:hidden">Detaljnije po kategorijama ▾</span>
            <span className="hidden group-open:inline">Sakrij kategorije ▴</span>
          </summary>
          <div className="mt-3">{cards}</div>
        </details>
      ) : (
        <div className="mt-6">{cards}</div>
      )}
    </section>
  );
}
