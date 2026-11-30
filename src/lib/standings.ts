// Podaci za tabelu uspeha – koriste ih pojedinačni i grupni pregled.

import { prisma } from "@/lib/prisma";
import type { Filters } from "@/lib/race-filters";

/**
 * Takmičari koji prolaze filtere, sa trkama iz izabranog perioda.
 * Lični podaci (telefon, adresa, datum rođenja…) se ne učitavaju.
 */
export function getCompetitors({ gender, dated, period }: Filters) {
  return prisma.memberProfile.findMany({
    where: {
      gender: gender || undefined,
      // Uz izabran datum prikazuju se samo oni koji su tada trčali.
      user: dated ? { races: { some: { date: period } } } : undefined,
    },
    select: {
      userId: true,
      firstName: true,
      lastName: true,
      gender: true,
      user: {
        select: {
          image: true,
          races: { where: { date: period }, select: { distanceKm: true, place: true, agePlace: true, teamPlace: true } },
        },
      },
    },
  });
}
