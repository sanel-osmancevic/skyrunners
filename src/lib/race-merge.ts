// Ista trka se često nalazi na više sajtova: prepoznaje se po terminu i nazivu i prikazuje jednom.

import { sameLength } from "./club-races";
import { plain } from "./sources/shared";

type Listed = { id: string; distanceKm: number | null };

type Mergeable<T> = {
  name: string;
  start: string;
  end: string;
  location: string;
  source: string;
  also?: string[];
  races?: Listed[];
  /** Spojene trke sa drugih sajtova, po prednosti izvora. */
  parts?: T[];
};

/** Reči koje se javljaju u nazivima mnogih trka i same ne kažu o kojoj je reč. */
const COMMON = new Set(
  ("trka trke utrka utrke race run running trail trejl maraton marathon polumaraton polumaratona poluma half ultra kros cross " +
    "cup kup memorijal memorial humanitarna rekreativna ulicna street road novogodisnja bozicna zimska zimski winter " +
    "spring proljetna prolecna summer ljetna letnja jesenja night nocna nocni open grand prix challenge fest festival " +
    "festivalska kolo liga sky skyrace mini the and for na za od sa kroz oko km futas futoverseny verseny felmaraton ocr " +
    "stafeta staza mala velika vtl round htl liga lige hrvatske").split(" "),
);

const CYRILLIC: Record<string, string> = {
  а: "a", б: "b", в: "v", г: "g", д: "d", ђ: "dj", е: "e", ж: "z", з: "z", и: "i", ј: "j", к: "k", л: "l", љ: "lj",
  м: "m", н: "n", њ: "nj", о: "o", п: "p", р: "r", с: "s", т: "t", ћ: "c", у: "u", ф: "f", х: "h", ц: "c", ч: "c",
  џ: "dz", ш: "s",
};

function words(text: string) {
  return plain(text.toLocaleLowerCase("sr").replace(/[а-шђјљњћџ]/g, (c) => CYRILLIC[c] ?? c))
    .split(/[^a-z0-9]+/)
    .filter((word) => word.length > 1 && !/^\d+[a-z]{0,2}$/.test(word) && !/^[ivxl]+$/.test(word));
}

/** Padeži i rodovi ("fruške", "fruškoj") ne smeju da razdvoje istu reč. */
const stem = (word: string) => (word.length > 4 ? word.slice(0, Math.max(4, word.length - 2)) : word);

function profile(event: { name: string; location: string; races?: Listed[] }) {
  // Dodaci u zagradi (liga, kup, sponzor) nisu deo naziva trke.
  const all = words(event.name.replace(/\([^)]*\)/g, " "));
  return {
    key: all.join(" "),
    edition: event.name.match(/\b(\d{1,3})\./)?.[1] ?? "",
    name: new Set(all.map(stem)),
    distinct: new Set(all.filter((word) => !COMMON.has(word)).map(stem)),
    place: new Set(words(event.location).map(stem)),
    lengths: (event.races ?? []).flatMap((race) => race.distanceKm ?? []),
  };
}

type Profile = ReturnType<typeof profile>;

const shared = (a: Set<string>, b: Set<string>) => [...a].filter((word) => b.has(word)).length;

/** Uobičajene dužine se poklapaju i kod različitih trka, pa same ne znače ništa. */
const USUAL = [10.5, 21.1, 42.2];

/** Iste, bar dve, staze od kojih je neka neobične dužine (npr. 20,6 i 10,9 km). */
const sameCourses = (a: number[], b: number[]) =>
  a.length >= 2 &&
  a.length === b.length &&
  a.every((km) => b.includes(km)) &&
  a.some((km) => !Number.isInteger(km) && !USUAL.includes(km));

/** Mesto jedne trke pominje se u mestu ili nazivu druge ("Zemun" – "Zemunski polumaraton"). */
function placeAppears(a: Profile, b: Profile) {
  const target = [...b.place, ...b.name];
  // Reči se slažu cele, ili po početku kada su obe duže (kratka imena su npr. Niš i Bor).
  return [...a.place].some((p) =>
    target.some((t) => t === p || (p.length >= 4 && t.length >= 4 && (t.startsWith(p) || p.startsWith(t)))),
  );
}

function sameRace(a: Profile, b: Profile) {
  if (sameCourses(a.lengths, b.lengths)) return true;
  const samePlace = placeAppears(a, b) || placeAppears(b, a);
  // Nazivi od samih čestih reči ("Novogodišnja trka") isti su u više mesta, pa mora i mesto da se slaže,
  // ili isti redni broj kada jedan sajt mesto ne navodi.
  if (a.distinct.size === 0 || b.distinct.size === 0) {
    const unknownPlace = a.place.size === 0 || b.place.size === 0;
    return a.key !== "" && a.key === b.key && (samePlace || (unknownPlace && a.edition !== "" && a.edition === b.edition));
  }
  const common = shared(a.distinct, b.distinct);
  const smaller = Math.min(a.distinct.size, b.distinct.size);
  const larger = Math.max(a.distinct.size, b.distinct.size);
  if (common === smaller && smaller === larger) return true;
  if (common >= 2 && common / smaller >= 0.75) return true;
  // Jedna zajednička reč je dovoljna samo ako se slaže i mesto.
  return common === smaller && samePlace;
}

/**
 * Razlika prvog dana, redom po prednosti. Kod višednevne trke jedan sajt računa od prvog, a drugi od
 * glavnog dana, pa se uz isti dan prihvata i do tri dana razlike ako se termini preklapaju.
 */
const NEARBY = [0, -1, 1, -2, 2, -3, 3];

const shiftDay = (day: string, by: number) =>
  new Date(Date.parse(`${day}T00:00:00Z`) + by * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

const overlaps = (a: { start: string; end: string }, b: { start: string; end: string }) =>
  a.start <= b.end && b.start <= a.end;

/**
 * Sajt ne spaja svoje trke međusobno (npr. dve staze koje vodi odvojeno), osim kada kao pridruženi
 * izvor svaki dan višednevne trke vodi zasebno.
 */
function canJoin<T extends Mergeable<T>>(kept: T, event: T) {
  if (kept.source === event.source) return false;
  const joined = kept.parts?.filter((part) => part.source === event.source) ?? [];
  if (joined.length === 0) return true;
  return (
    kept.start <= event.start &&
    event.end <= kept.end &&
    [...joined, event].every((e) => e.start === e.end) &&
    joined.every((e) => e.start !== event.start)
  );
}

/**
 * Spaja iste trke. `events` dolaze po prednosti izvora: ostaje prva (njen ID i naziv), ostale idu u `parts`,
 * a njihovi izvori u `also`. Termin obuhvata dane sa svih sajtova.
 */
export function mergeDuplicates<T extends Mergeable<T>>(events: T[]): T[] {
  const days = new Map<string, { event: T; profile: Profile }[]>();
  const result: T[] = [];
  for (const event of events) {
    const current = profile(event);
    let match: T | undefined;
    for (const offset of NEARBY) {
      match = days
        .get(shiftDay(event.start, offset))
        ?.find(
          (other) =>
            (offset === 0 || overlaps(other.event, event)) &&
            canJoin(other.event, event) &&
            sameRace(other.profile, current),
        )?.event;
      if (match) break;
    }
    if (match) {
      match.also = [...new Set([...(match.also ?? []), event.source])];
      match.parts = [...(match.parts ?? []), event];
      if (event.start < match.start) match.start = event.start;
      if (event.end > match.end) match.end = event.end;
      match.location ||= event.location;
    } else {
      // Kopija: spisak iz keša se ne menja.
      const copy = { ...event, also: [] as string[], parts: [] as T[] };
      days.set(event.start, [...(days.get(event.start) ?? []), { event: copy, profile: current }]);
      result.push(copy);
    }
  }
  return result;
}

/**
 * Distance iz spiskova više sajtova, po prednosti izvora: prvi spisak ostaje ceo, a iz ostalih se dodaju
 * samo dužine kojih još nema (42 i 42,195 km su ista).
 */
export function combineRaces<R extends Listed>(lists: { source: string; races: R[] }[]): R[] {
  const [first, ...rest] = lists.filter((list) => list.races.length > 0);
  if (!first) return [];
  const combined = [...first.races];
  for (const { source, races } of rest) {
    const added = races.filter(
      ({ distanceKm: km }) => km !== null && !combined.some((r) => r.distanceKm !== null && sameLength(r.distanceKm, km)),
    );
    // ID distance pamti se uz rezultat i mora da bude jedinstven u okviru trke.
    combined.push(...added.map((race) => (combined.some((r) => r.id === race.id) ? { ...race, id: `${source}-${race.id}` } : race)));
  }
  if (combined.length === first.races.length) return combined;
  return combined.sort((a, b) => (b.distanceKm ?? 0) - (a.distanceKm ?? 0));
}

/** Distance poznate već iz spiskova (bez otvaranja stranica trke). */
export function listedRaces<R extends Listed>(event: { source: string; races?: R[]; parts?: { source: string; races?: R[] }[] }) {
  return combineRaces([event, ...(event.parts ?? [])].map(({ source, races }) => ({ source, races: races ?? [] })));
}
