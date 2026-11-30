import { requireMember } from "@/lib/session";
import { summarize, todayISO } from "@/lib/race-stats";
import { filtersQuery, parseFilters } from "@/lib/race-filters";
import { getCompetitors } from "@/lib/standings";
import Header from "@/components/Header";
import StandingsTable from "@/components/StandingsTable";
import StandingsFilters from "@/components/StandingsFilters";

// Stranica čita sesiju (cookie) – renderuje se na serveru pri svakom zahtevu.
export const instant = false;

// Pojedinačni pregled: sumarni podaci po članu; red prijavljenog člana je istaknut.
export default async function DashboardPage({ searchParams }: PageProps<"/dashboard">) {
  const { user } = await requireMember();
  const today = todayISO();
  const filters = parseFilters(await searchParams, today);
  const { gender, from, to } = filters;
  const filtered = gender !== "" || filters.dated;
  const members = await getCompetitors(filters);

  // Redosled određuje tabela (klik na naslov kolone); početni je po kilometrima.
  const rows = members.map(({ user: member, ...profile }) => ({
    ...profile,
    image: member.image,
    own: profile.userId === user.id,
    stats: summarize(member.races),
  }));

  return (
    <>
      <Header
        name={user.name}
        image={user.image}
        active="dashboard"
        standings={{ view: "pojedinacni", query: filtersQuery(filters) }}
      />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8">
        <h1 className="text-2xl font-bold text-brand">Tabela uspeha</h1>
        <p className="mt-1 mb-4 text-sm text-slate-500">Pojedinačni: rezultati po takmičaru.</p>

        <StandingsFilters action="/dashboard" filters={filters} today={today} />

        {rows.length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-10 text-center text-sm text-slate-500">
            {filtered ? "Nema takmičara za izabrane filtere." : "Još nema prijavljenih članova."}
          </p>
        ) : (
          <StandingsTable rows={rows} filterKey={`${gender}|${from}|${to}`} />
        )}
      </main>
    </>
  );
}
