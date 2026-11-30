// Dodatni izvori kalendara (uz trka.rs i runtrace.net), po prednosti kod iste trke na više sajtova.
//
// NAPOMENA: kod izvora osim trcanjecrnagora.com nismo našli izričitu dozvolu za preuzimanje.
// Pre javnog objavljivanja sajta treba je pribaviti od vlasnika.

import { mountainRace } from "./mountain-race";
import { ocrbalkan } from "./ocrbalkan";
import { prijave } from "./prijave";
import type { SourceDefinition } from "./shared";
import { trcanjeCg } from "./trcanje-cg";
import { trkesrbija } from "./trkesrbija";
import { utrka } from "./utrka";

export const EXTRA_SOURCES = {
  trkesrbija,
  mountainRace,
  ocrbalkan,
  trcanjeCg,
  prijave,
  utrka,
} satisfies Record<string, SourceDefinition>;

export type ExtraSourceKey = keyof typeof EXTRA_SOURCES;

/**
 * Sajtovi sa kojih se trke ne preuzimaju: uslovi korišćenja ili robots.txt to ne dozvoljavaju.
 * U kalendaru stoje kao linkovi.
 */
export const LINKED_CALENDARS = [
  { name: "trcanje.rs", url: "https://www.trcanje.rs/kalendar/" },
  { name: "finishers.com", url: "https://www.finishers.com/courses" },
  { name: "de.spartan.com", url: "https://de.spartan.com/en/race/find-race" },
  { name: "hyroxdach.com", url: "https://hyroxdach.com/find-your-race/" },
  { name: "utmb.world", url: "https://utmb.world/utmb-world-series-events" },
  { name: "my.raceresult.com", url: "https://my.raceresult.com/events/" },
  { name: "futonaptar.hu", url: "https://futonaptar.hu/" },
  { name: "futanet.hu", url: "https://www.futanet.hu/esemenynaptar" },
  { name: "ontime-timing.com", url: "https://ontime-timing.com/kalendar/" },
  { name: "traceysport.com", url: "https://www.traceysport.com/eventCalendar" },
];
