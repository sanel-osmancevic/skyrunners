import "server-only";
import { cacheLife } from "next/cache";
import { FIRST_SEASON, todayISO } from "@/lib/race-stats";
import { keepWebRaces } from "@/lib/web-races";
import { EXTRA_SOURCES, type ExtraSourceKey } from "./index";
import type { SourceEvent } from "./shared";

async function fetchText(url: string) {
  const response = await fetch(url, {
    headers: { "User-Agent": "ClubRaceCalendar/1.0" },
    signal: AbortSignal.timeout(20_000),
    // Keširaju se pročitane trke (dole), ne cele stranice.
    cache: "no-store",
  });
  if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);
  return response.text();
}

/**
 * Trke jednog dodatnog izvora od prve sezone, uz sačuvane koje je sajt u međuvremenu uklonio.
 * Keširano: izvor se osvežava najviše na 6 sati.
 */
export async function getSourceEvents(key: ExtraSourceKey): Promise<SourceEvent[]> {
  "use cache";
  cacheLife({ stale: 300, revalidate: 6 * 60 * 60, expire: 7 * 24 * 60 * 60 });

  const source = EXTRA_SOURCES[key];
  const parsed = source.parse(await Promise.all(source.pages.map(fetchText)));
  // Prazan spisak znači da se stranica promenila – greška se ne kešira.
  if (parsed.length === 0) throw new Error(`${source.name}: nijedna trka nije prepoznata`);

  const today = todayISO();
  const from = `${FIRST_SEASON}-01-01`;
  const to = `${Number(today.slice(0, 4)) + 2}-12-31`;
  const listed = parsed.filter((event) => event.start >= from && event.start <= to);
  try {
    return await keepWebRaces(key, listed, today);
  } catch (error) {
    // Kalendar radi i kada čuvanje ne uspe.
    console.error(`Čuvanje trka nije uspelo (${source.name}):`, error);
    return listed;
  }
}
