import Form from "next/form";
import Link from "next/link";
import type { Filters } from "@/lib/race-filters";
import { GENDERS, labelOf } from "@/lib/member-options";
import { formatDay } from "@/lib/calendar";
import FilterPanel from "@/components/FilterPanel";
import ResetOnLeave from "@/components/ResetOnLeave";
import { inputCls } from "@/components/form-ui";

const filterCls = "min-w-0 text-sm font-medium text-slate-700";

type Props = {
  /** Stranica na kojoj se filtrira. */
  action: "/dashboard" | "/dashboard/grupni";
  filters: Filters;
  today: string;
};

/** Filteri tabele uspeha: pol i datum održavanja trke. */
export default function StandingsFilters({ action, filters, today }: Props) {
  const { gender, from, to, dated } = filters;
  // Šta je izabrano – piše na dugmetu za filtere na telefonu.
  const range =
    from && to ? `${formatDay(from)} – ${formatDay(to)}` : from ? `od ${formatDay(from)}` : to ? `do ${formatDay(to)}` : "";
  const summary = `${gender ? labelOf(GENDERS, gender) : "Svi polovi"}, ${range || `${today.slice(0, 4)}.`}`;

  return (
    <ResetOnLeave>
      {/* key: polja prate filtere iz adrese (npr. posle „Skini filtere”), a na telefonu se panel zatvara. */}
      <FilterPanel key={`${gender}|${from}|${to}`} summary={summary}>
        <Form
          action={action}
          className="grid grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-[1fr_1fr_1fr_auto]"
        >
          <label className={`${filterCls} col-span-2 sm:col-span-1`}>
            Pol
            <select name="pol" defaultValue={gender} className={`${inputCls} mt-1 font-normal`}>
              <option value="">Svi polovi</option>
              {GENDERS.map((g) => (
                <option key={g.value} value={g.value}>
                  {g.label}
                </option>
              ))}
            </select>
          </label>
          <label className={filterCls}>
            Trke od datuma
            <input type="date" name="od" defaultValue={from} className={`${inputCls} mt-1 font-normal`} />
          </label>
          <label className={filterCls}>
            Do datuma
            <input type="date" name="do" defaultValue={to} className={`${inputCls} mt-1 font-normal`} />
          </label>
          <div className="col-span-2 flex items-end gap-4 sm:col-span-1">
            <button type="submit" className="rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-dark">
              Primeni
            </button>
            {(gender !== "" || dated) && (
              <Link href={action} className="py-2 text-sm whitespace-nowrap text-brand hover:underline">
                Skini filtere
              </Link>
            )}
          </div>
        </Form>
      </FilterPanel>
    </ResetOnLeave>
  );
}
