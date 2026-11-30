// trcanjecrnagora.com: godišnji kalendar kao tekst, naslov po trci ("25. januar: Naziv") pa spisak podataka.
// Uslovi portala dozvoljavaju preuzimanje uz navođenje izvora.

import { clean, distancesFromText, eventId, isoDate, plain, safeUrl, type SourceDefinition, type SourceEvent } from "./shared";

const URL = "https://trcanjecrnagora.com";
const PAGE = `${URL}/kalendar-trka-crna-gora/`;
const MONTHS = ["jan", "feb", "mar", "apr", "maj", "jun", "jul", "av", "sep", "okt", "nov", "dec"];

function parse([html]: string[]): SourceEvent[] {
  const content = html.slice(Math.max(0, html.indexOf("<h2")));
  // Naslovi nemaju uvek godinu; tada važi ona koja se u kalendaru najčešće pominje.
  const counts = new Map<string, number>();
  for (const [, year] of clean(content).matchAll(/\b(20[2-4]\d)\b/g)) counts.set(year, (counts.get(year) ?? 0) + 1);
  const common = [...counts].sort((a, b) => b[1] - a[1])[0]?.[0];

  return content.split(/<h3[^>]*>/).slice(1).flatMap((block) => {
    const [heading, rest = ""] = block.split("</h3>");
    const parts = clean(heading).match(/^(\d{1,2})\.(?:\s*[-–]\s*(\d{1,2})\.)?\s*(\p{Letter}+)\s*:\s*(.+)$/u);
    if (!parts) return [];
    const [, first, last, monthName, name] = parts;
    const month = MONTHS.findIndex((m) => plain(monthName).startsWith(m)) + 1;
    const year = name.match(/\b(20[2-4]\d)\b/)?.[1] ?? common;
    if (!month || !year) return [];
    const start = isoDate(year, month, first);
    if (!start) return [];
    const end = last ? isoDate(year, month, last) : start;
    const list = rest.split("</ul>")[0];
    const field = (label: string) => clean(list.match(new RegExp(`<li>\\s*${label}:\\s*([\\s\\S]*?)</li>`))?.[1] ?? "");
    return [
      {
        id: eventId("tcg", name, start),
        name: name.trim(),
        start,
        end: end > start ? end : start,
        location: field("Lokacija"),
        url: safeUrl(list.match(/<a href="([^"]+)"/)?.[1] ?? PAGE, PAGE),
        races: distancesFromText(field("Distanca")),
      },
    ];
  });
}

export const trcanjeCg: SourceDefinition = {
  key: "tcg",
  name: "trcanjecrnagora.com",
  url: URL,
  pages: [PAGE],
  parse,
};
