// Zajedničke pomoćne funkcije za čitanje kalendara sa drugih sajtova.

import { clean, decode, safeUrl, type TrkaEvent, type TrkaRace } from "../trka-rs-parse";

export { clean, decode, safeUrl };

/** Trka sa nekog sajta; `races` postoji kad su distance poznate već iz spiska. */
export type SourceEvent = TrkaEvent & { races?: TrkaRace[] };

export type SourceDefinition = {
  /** Početak ID-ja trke ovog izvora; ne menjati, jer se ID pamti uz upisan rezultat. */
  key: string;
  name: string;
  url: string;
  /** Stranice (ili fajlovi) koje se preuzimaju. */
  pages: string[];
  /** Dobija sadržaj stranica istim redom kao u `pages`. */
  parse: (contents: string[]) => SourceEvent[];
};

/** "2026-03-07" ako datum postoji, inače "". */
export function isoDate(year: number | string, month: number | string, day: number | string) {
  const iso = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  const date = new Date(`${iso}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(iso) ? iso : "";
}

/** Bez kvačica i velikih slova. */
export const plain = (text: string) =>
  text.toLocaleLowerCase("sr").replace(/đ/g, "dj").normalize("NFD").replace(/\p{Diacritic}/gu, "");

/** Kratak otisak teksta, za predugačke ili nelatinične oznake. */
function hash(text: string) {
  let value = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) value = Math.imul(value ^ text.charCodeAt(i), 0x01000193);
  return (value >>> 0).toString(36);
}

/** ID trke: ključ izvora i čitljiv deo koji sme u adresu. */
export function eventId(key: string, ...parts: string[]) {
  const raw = parts.join(" ");
  const slug = plain(raw)
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug && slug.length <= 70 ? `${key}-${slug}` : `${key}-${slug.slice(0, 60)}-${hash(raw)}`;
}

const MAX_LISTED = 15;

/** Distance iz brojeva u kilometrima: bez ponavljanja, od najduže. */
export function toRaces(lengths: number[]): TrkaRace[] | undefined {
  const unique = [...new Set(lengths.filter((km) => Number.isFinite(km) && km >= 0.5 && km <= 1000))]
    .sort((a, b) => b - a)
    .slice(0, MAX_LISTED);
  return unique.length > 0 ? unique.map((km) => ({ id: `km${km}`, name: "", distanceKm: km })) : undefined;
}

/** Distance zapisane u tekstu: "5 km i 11 km", "0,75-2-5-10 km", "3K, 21,1K". Metri se preskaču. */
export function distancesFromText(text: string) {
  const groups = text.matchAll(/((?:\d+(?:[.,]\d+)?\s*[-–/+]\s*)*\d+(?:[.,]\d+)?)\s*(?:km|k)(?![a-z])/gi);
  const lengths = [...groups].flatMap((group) => group[1].split(/\s*[-–/+]\s*/).map((n) => Number(n.replace(",", "."))));
  return toRaces(lengths);
}
