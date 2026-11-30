// utrka.com: tabele predstojećih i završenih utrka.

import { clean, eventId, isoDate, safeUrl, type SourceDefinition, type SourceEvent } from "./shared";

const URL = "https://www.utrka.com";

function parse(pages: string[]): SourceEvent[] {
  const found = new Map<string, SourceEvent>();
  for (const html of pages) {
    for (const row of html.split("<tr").slice(1)) {
      const date = row.match(/utrke-list-datum">[\s\S]*?(\d{1,2})\.(\d{1,2})\.(\d{4})\./);
      const link = row.match(/utrke-list-naziv">\s*<a href="([^"]+)">([\s\S]*?)<\/a>/);
      if (!date || !link) continue;
      const start = isoDate(date[3], date[2], date[1]);
      const name = clean(link[2]);
      if (!start || !name) continue;
      const id = eventId("utrka", link[1].replace(/^\/utrke\//, ""));
      found.set(id, { id, name, start, end: start, location: "", url: safeUrl(link[1], URL) });
    }
  }
  return [...found.values()];
}

export const utrka: SourceDefinition = {
  key: "utrka",
  name: "utrka.com",
  url: URL,
  pages: [`${URL}/`, `${URL}/zavrsene/`],
  parse,
};
