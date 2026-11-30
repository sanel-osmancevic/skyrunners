// mountain-race.rs: kalendar u sebi nosi podatke (Nuxt), gde objekti upućuju na druge preko rednog broja.

import { eventId, isoDate, safeUrl, toRaces, type SourceDefinition, type SourceEvent } from "./shared";

const URL = "https://mountain-race.rs";

/** Trke sa jedne stranice (kalendar ili rezultati). */
function parsePage(html: string): SourceEvent[] {
  const json = html.match(/<script[^>]*id="__NUXT_DATA__"[^>]*>([\s\S]*?)<\/script>/)?.[1];
  if (!json) return [];
  const data = JSON.parse(json) as unknown[];

  /** Vrednost na mestu `index`; spiskovi i objekti se razrešavaju do zadate dubine. */
  const resolve = (index: unknown, depth = 3): unknown => {
    if (typeof index !== "number") return index;
    const value = data[index];
    if (depth === 0 || value === null || typeof value !== "object") return value;
    if (Array.isArray(value)) {
      // Omotači kao ["Reactive", broj] samo upućuju dalje.
      if (typeof value[0] === "string") return resolve(value[1], depth);
      return value.map((item) => resolve(item, depth - 1));
    }
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, resolve(item, depth - 1)]));
  };

  const found = new Map<string, SourceEvent>();
  data.forEach((value, index) => {
    if (!value || typeof value !== "object" || !("date_start" in value) || !("race_slug" in value)) return;
    const race = resolve(index) as {
      title?: string;
      date_start?: string;
      date_end?: string;
      location?: string;
      distances?: ({ length?: number } | number)[];
      race_slug?: string;
      start_slug?: string;
      isCanceled?: boolean;
    };
    const day = (text?: string) => (text ? isoDate(text.slice(0, 4), text.slice(5, 7), text.slice(8, 10)) : "");
    const start = day(race.date_start);
    if (!race.title || !race.race_slug || !start || race.isCanceled) return;
    const end = day(race.date_end);
    const lengths = (race.distances ?? []).map((d) => (typeof d === "number" ? d : Number(d.length)));
    const id = eventId("mr", race.race_slug, race.start_slug ?? start);
    found.set(id, {
      id,
      name: race.title.trim(),
      start,
      end: end > start ? end : start,
      location: (race.location ?? "").replace(/\s+,/g, ",").trim(),
      url: safeUrl(`/trka/${race.race_slug}/${race.start_slug ?? ""}/`, URL),
      races: toRaces(lengths),
    });
  });
  return [...found.values()];
}

/** Ista trka na obe stranice ostaje po prvoj (kalendar navodi i mesto). */
function parse(pages: string[]): SourceEvent[] {
  const found = new Map<string, SourceEvent>();
  for (const event of pages.flatMap(parsePage)) {
    if (!found.has(event.id)) found.set(event.id, event);
  }
  return [...found.values()];
}

export const mountainRace: SourceDefinition = {
  key: "mr",
  name: "mountain-race.rs",
  url: URL,
  pages: [`${URL}/kalendar-trka/`, `${URL}/rezultati-trka/`],
  parse,
};
