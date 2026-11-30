import "server-only";
import { prisma } from "@/lib/prisma";
import { FIRST_SEASON } from "@/lib/race-stats";
import type { SourceEvent } from "@/lib/sources/shared";

// Trke preuzete sa drugih sajtova čuvaju se u bazi, jer ih neki sajtovi posle održavanja uklone.

type Row = Awaited<ReturnType<typeof prisma.webRace.findMany>>[number];

const toEvent = ({ id, name, start, end, location, url, races }: Row): SourceEvent => ({
  id,
  name,
  start,
  end,
  location,
  url,
  races: races ? (JSON.parse(races) as SourceEvent["races"]) : undefined,
});

/** Sačuvane trke jednog izvora od prve sezone. */
export async function getKeptWebRaces(source: string): Promise<SourceEvent[]> {
  const rows = await prisma.webRace.findMany({ where: { source, start: { gte: `${FIRST_SEASON}-01-01` } } });
  return rows.map(toEvent);
}

/**
 * Upisuje trke koje sajt trenutno navodi i vraća ih zajedno sa ranije sačuvanim održanim trkama kojih na
 * sajtu više nema. Buduće trke koje sajt više ne navodi (otkazane ili preimenovane) se brišu.
 */
export async function keepWebRaces(source: string, listed: SourceEvent[], today: string): Promise<SourceEvent[]> {
  const current = new Set(listed.map((event) => event.id));
  // Trka ispravljena na sajtu dobija nov ID; stari zapis sa istim danom i nazivom je suvišan.
  const sameDayAndName = new Set(listed.map((event) => `${event.start} ${event.name.toLowerCase()}`));

  const gone = (await getKeptWebRaces(source)).filter((event) => !current.has(event.id));
  const held = gone.filter(
    (event) => event.start <= today && !sameDayAndName.has(`${event.start} ${event.name.toLowerCase()}`),
  );
  const keep = new Set(held.map((event) => event.id));

  await prisma.$transaction([
    prisma.webRace.deleteMany({ where: { id: { in: gone.filter((e) => !keep.has(e.id)).map((e) => e.id) } } }),
    ...listed.map(({ id, name, start, end, location, url, races }) => {
      const data = { source, name, start, end, location, url, races: races ? JSON.stringify(races) : null };
      return prisma.webRace.upsert({ where: { id }, update: data, create: { id, ...data } });
    }),
  ]);

  return [...listed, ...held];
}
