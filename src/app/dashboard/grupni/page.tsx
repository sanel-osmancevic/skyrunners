import { requireMember } from "@/lib/session";
import { formatKm, summarize, todayISO } from "@/lib/race-stats";
import { filtersQuery, parseFilters } from "@/lib/race-filters";
import { getCompetitors } from "@/lib/standings";
import Header from "@/components/Header";
import StandingsFilters from "@/components/StandingsFilters";
import PodiumSection from "@/components/PodiumSection";
import { Stat } from "@/components/StatCards";

// Stranica čita sesiju (cookie) – renderuje se na serveru pri svakom zahtevu.
export const instant = false;

// Grupni pregled: zbir rezultata svih takmičara koji prolaze filtere. Trka koju su istrčala dva člana broji se dva puta.
export default async function GroupStandingsPage({ searchParams }: PageProps<"/dashboard/grupni">) {
  const { user } = await requireMember();
  const today = todayISO();
  const filters = parseFilters(await searchParams, today);
  const members = await getCompetitors(filters);

  const competitors = members.filter((member) => member.user.races.length > 0).length;
  const stats = summarize(members.flatMap((member) => member.user.races));

  return (
    <>
      <Header
        name={user.name}
        image={user.image}
        active="dashboard"
        standings={{ view: "grupni", query: filtersQuery(filters) }}
      />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8">
        <h1 className="text-2xl font-bold text-brand">Tabela uspeha</h1>
        <p className="mt-1 mb-4 text-sm text-slate-500">Grupni: zbir rezultata svih takmičara koji prolaze filtere.</p>

        <StandingsFilters action="/dashboard/grupni" filters={filters} today={today} />

        {stats.races === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-10 text-center text-sm text-slate-500">
            {filters.gender !== "" || filters.dated
              ? "Nema rezultata za izabrane filtere."
              : `Još nema upisanih trka u ${today.slice(0, 4)}. godini.`}
          </p>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <Stat label="Takmičara" value={competitors} />
              <Stat label="Istrčane trke" value={stats.races} />
              <Stat label="Kilometri" value={formatKm(stats.km)} className="col-span-2 sm:col-span-1" />
            </div>
            <PodiumSection all={stats.podiums} individual={stats.individual} age={stats.age} team={stats.team} />
          </>
        )}
      </main>
    </>
  );
}
