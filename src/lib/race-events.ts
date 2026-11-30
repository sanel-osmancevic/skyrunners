import "server-only";
import { prisma } from "@/lib/prisma";
import { combineRaces, mergeDuplicates } from "@/lib/race-merge";
import { RUNTRACE_URL, getRuntraceEvents, getRuntraceRaces } from "@/lib/runtrace";
import { TRKA_URL, getTrkaEvents, getTrkaRaces } from "@/lib/trka-rs";
import { EXTRA_SOURCES, type ExtraSourceKey } from "@/lib/sources";
import { getSourceEvents } from "@/lib/sources/load";
import { getKeptWebRaces } from "@/lib/web-races";
import type { TrkaEvent, TrkaRace } from "@/lib/trka-rs-parse";

const extraKeys = Object.keys(EXTRA_SOURCES) as ExtraSourceKey[];

export type SourceKey = "trka" | "runtrace" | ExtraSourceKey | "club";

export const SOURCES: Record<SourceKey, { name: string; url: string | null }> = {
  trka: { name: "trka.rs", url: TRKA_URL },
  runtrace: { name: "runtrace.net", url: RUNTRACE_URL },
  ...EXTRA_SOURCES,
  club: { name: "trke koje su dodali članovi", url: null },
};

export type RaceEvent = TrkaEvent & {
  source: SourceKey;
  /** Drugi sajtovi na kojima je ista trka. */
  also?: SourceKey[];
  /** Distance poznate već iz spiska; za trka.rs i runtrace čitaju se sa stranice trke. */
  races?: TrkaRace[];
  /** Spojene trke sa drugih sajtova: njihove distance se nude uz distance ove. */
  parts?: RaceEvent[];
  /** Ko je dodao ručnu trku. */
  createdById?: string | null;
};

/** Trke koje su članovi dodali ručno. Nemaju stranicu (url je prazan). */
async function getClubEvents(): Promise<RaceEvent[]> {
  const races = await prisma.clubRace.findMany({ include: { distances: { orderBy: { distanceKm: "desc" } } } });
  return races.map((race) => {
    const day = race.date.toISOString().slice(0, 10);
    return {
      id: `club-${race.id}`,
      name: race.name,
      start: day,
      end: day,
      location: race.location ?? "",
      url: "",
      source: "club",
      createdById: race.createdById,
      // Bez naziva distance: prikazuje se samo dužina.
      races: race.distances.map((d) => ({ id: d.id, name: "", distanceKm: d.distanceKm })),
    };
  });
}

/**
 * Trke iz svih izvora po datumu; ista trka sa više sajtova prikazuje se jednom, pod prvim izvorom.
 * Nedostupan izvor se preskače i navodi u `unavailable`.
 */
export async function getCalendar() {
  const loaders: [SourceKey, () => Promise<RaceEvent[]>][] = [
    // Redosled je prednost: ID trke iz prvih izvora ostaje isti i kada je ima i drugi sajt.
    ["trka", async () => (await getTrkaEvents()).map((event) => ({ ...event, source: "trka" }))],
    ["runtrace", async () => (await getRuntraceEvents()).map((event) => ({ ...event, source: "runtrace" }))],
    ...extraKeys.map((key): [SourceKey, () => Promise<RaceEvent[]>] => [
      key,
      async () => (await getSourceEvents(key)).map((event) => ({ ...event, source: key })),
    ]),
    ["club", getClubEvents],
  ];
  const results = await Promise.allSettled(loaders.map(([, load]) => load()));
  // Za sajt koji trenutno ne radi prikazuju se sačuvane trke.
  const kept = await Promise.all(
    extraKeys.map(async (key) => {
      const index = loaders.findIndex(([source]) => source === key);
      if (results[index].status === "fulfilled") return [];
      return (await getKeptWebRaces(key)).map((event): RaceEvent => ({ ...event, source: key }));
    }),
  );

  const web: RaceEvent[] = [];
  const club: RaceEvent[] = [];
  const unavailable: string[] = [];
  results.forEach((result, index) => {
    const [key] = loaders[index];
    if (result.status === "fulfilled") (key === "club" ? club : web).push(...result.value);
    else {
      console.error(`Preuzimanje trka nije uspelo (${SOURCES[key].name}):`, result.reason);
      unavailable.push(SOURCES[key].name);
    }
  });

  web.push(...kept.flat());

  // Ručno dodate trke se ne spajaju: uz njih su vezani rezultati i mogu se menjati.
  const events = [...mergeDuplicates(web), ...club];
  events.sort((a, b) => a.start.localeCompare(b.start) || a.name.localeCompare(b.name, "sr"));
  return { events, unavailable };
}

/** Trke koje su već počele – samo za njih može da se unese rezultat. Najnovije prve. */
export async function getStartedEvents(today: string) {
  const { events, unavailable } = await getCalendar();
  return { events: events.filter((event) => event.start <= today).reverse(), unavailable };
}

/** Distance koje se čitaju sa stranice trke; ostali izvori ih navode u spisku. */
async function getPageRaces(event: RaceEvent): Promise<TrkaRace[]> {
  if (event.source === "runtrace") return getRuntraceRaces(event);
  if (event.source === "trka") return getTrkaRaces(event);
  return [];
}

/** Distance jedne trke sa svih sajtova koji je navode; prazan spisak znači da dužinu član upisuje sam. */
export async function getEventRaces(event: RaceEvent): Promise<TrkaRace[]> {
  const lists = await Promise.all(
    [event, ...(event.parts ?? [])].map(async (part) => ({
      source: part.source,
      races: part.races ?? (await getPageRaces(part)),
    })),
  );
  return combineRaces(lists);
}
