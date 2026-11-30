// ocrbalkan.com: kalendar trka sa preprekama je u jednom JSON fajlu, po mesecima.

import { distancesFromText, eventId, isoDate, safeUrl, type SourceDefinition, type SourceEvent } from "./shared";

const URL = "https://www.ocrbalkan.com";

type Month = { events?: { name?: string; address?: string; startsAt?: string; lengthsFormatted?: string; url?: string }[] };

function parse([json]: string[]): SourceEvent[] {
  return (JSON.parse(json) as Month[])
    .flatMap((month) => month.events ?? [])
    .flatMap((event) => {
      const day = event.startsAt ?? "";
      const start = isoDate(day.slice(0, 4), day.slice(5, 7), day.slice(8, 10));
      if (!event.name || !start) return [];
      return [
        {
          id: eventId("ocr", event.name, start),
          name: event.name.trim(),
          start,
          end: start,
          location: (event.address ?? "").trim(),
          url: safeUrl(event.url ?? "", URL),
          races: distancesFromText((event.lengthsFormatted ?? "").replace(/(\d)\s+i\s+(?=\d)/g, "$1 km, ")),
        },
      ];
    });
}

export const ocrbalkan: SourceDefinition = {
  key: "ocr",
  name: "ocrbalkan.com",
  url: URL,
  pages: [`${URL}/assets/events.json`],
  parse,
};
