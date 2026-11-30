// prijave.run: kartice predstojećih i završenih događaja.
// Kartice sadrže i imena prijavljenih i kontakte organizatora: čitaju se samo naziv, datum, mesto i link.

import { clean, eventId, isoDate, safeUrl, type SourceDefinition, type SourceEvent } from "./shared";

const URL = "https://prijave.run";

function parse(pages: string[]): SourceEvent[] {
  const found = new Map<string, SourceEvent>();
  const add = (href: string, title: string, start: string, location: string) => {
    const name = clean(title);
    if (!name || !start) return;
    const id = eventId("prijave", href.replace(/^\/e\//, ""));
    found.set(id, { id, name, start, end: start, location, url: safeUrl(href, URL) });
  };

  for (const html of pages) {
    // Predstojeći: datum i mesto stoje kao oznake kartice.
    for (const card of html.matchAll(
      /data-location="([^"]*)"\s+data-date="(\d{4})-(\d\d)-(\d\d)"[^>]*>\s*<a href="(\/e\/[^"]+)"[\s\S]*?class="event-naziv">([\s\S]*?)<\/div>/g,
    )) {
      add(card[5], card[6], isoDate(card[2], card[3], card[4]), clean(card[1]));
    }
    // Završeni: "28. 11. 2026. · Mesto".
    for (const card of html.matchAll(
      /class="archive-datum">([\s\S]*?)<\/div>[\s\S]*?class="archive-naziv">\s*<a href="(\/e\/[^"]+)">([\s\S]*?)<\/a>/g,
    )) {
      const date = clean(card[1]).match(/^(\d{1,2})\.\s*(\d{1,2})\.\s*(\d{4})\.?\s*(?:·\s*(.*))?$/);
      if (date) add(card[2], card[3], isoDate(date[3], date[2], date[1]), date[4] ?? "");
    }
  }
  return [...found.values()];
}

export const prijave: SourceDefinition = {
  key: "prijave",
  name: "prijave.run",
  url: URL,
  // Spisak završenih je podeljen na strane; broj posle poslednje vraća poslednju, pa se ponovljeni odbacuju.
  pages: [`${URL}/`, ...[1, 2, 3, 4].map((page) => `${URL}/events/archive/?page=${page}`)],
  parse,
};
