// trkesrbija.rs: stranica kalendara u sebi nosi spisak trka po datumima (Next.js podaci).

import { eventId, isoDate, toRaces, type SourceDefinition, type SourceEvent } from "./shared";

const URL = "https://trkesrbija.rs";

type Item = {
  event: { id: string; eventName: string };
  races: { id: string; slug: string; raceName: string; length: number | null; startLocation: string | null }[];
};

/** JSON objekat koji počinje na mestu `start`; ostatak teksta se ne čita. */
function objectAt(text: string, start: number) {
  let depth = 0;
  let inString = false;
  for (let i = start; i < text.length; i++) {
    const c = text[i];
    if (inString) {
      if (c === "\\") i++;
      else if (c === '"') inString = false;
    } else if (c === '"') inString = true;
    else if (c === "{") depth++;
    else if (c === "}" && --depth === 0) return JSON.parse(text.slice(start, i + 1));
  }
  return null;
}

/** Najveći razmak između dana iste trke: dva dana. */
const MAX_GAP = 2 * 24 * 60 * 60 * 1000;

function parse([html]: string[]): SourceEvent[] {
  const payload = [...html.matchAll(/self\.__next_f\.push\(\[1,("(?:[^"\\]|\\.)*")\]\)/g)]
    .map((chunk) => JSON.parse(chunk[1]) as string)
    .join("");
  const marker = '"eventsByDate":';
  const at = payload.indexOf(marker);
  if (at < 0) return [];
  const byDate = objectAt(payload, at + marker.length) as Record<string, Item[]> | null;
  if (!byDate) return [];

  type Edition = { item: Item; start: string; end: string; races: Map<string, Item["races"][number]> };
  const editions: Edition[] = [];
  const latest = new Map<string, Edition>();
  for (const day of Object.keys(byDate).sort()) {
    const date = isoDate(day.slice(0, 4), day.slice(5, 7), day.slice(8, 10));
    if (!date) continue;
    for (const item of byDate[day]) {
      // Višednevna trka stoji pod više datuma zaredom. Isti ID posle dužeg razmaka je drugo izdanje ili kolo.
      let edition = latest.get(item.event.id);
      if (!edition || Date.parse(date) - Date.parse(edition.end) > MAX_GAP) {
        edition = { item, start: date, end: date, races: new Map() };
        latest.set(item.event.id, edition);
        editions.push(edition);
      }
      edition.end = date;
      for (const race of item.races) edition.races.set(race.id, race);
    }
  }

  return editions.map(({ item, start, end, races }) => {
    const list = [...races.values()];
    const listed = toRaces(list.flatMap((race) => race.length ?? []));
    return {
      id: eventId("tsr", item.event.id, start),
      name: item.event.eventName.trim(),
      start,
      end,
      // Umesto naziva mesta ponekad stoji link ka mapi.
      location: list.map((race) => race.startLocation?.trim() ?? "").find((place) => place && !place.startsWith("http")) ?? "",
      url: list[0] ? `${URL}/trke/${encodeURIComponent(list[0].slug)}` : `${URL}/kalendar`,
      races: listed,
    };
  });
}

export const trkesrbija: SourceDefinition = {
  key: "tsr",
  name: "trkesrbija.rs",
  url: URL,
  pages: [`${URL}/kalendar`],
  parse,
};
