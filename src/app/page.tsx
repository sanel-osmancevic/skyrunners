import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense, type CSSProperties, type ReactNode } from "react";
import { connection } from "next/server";
import logo from "@/assets/logo.png";
import { KLUB } from "@/lib/klub";
import { HOME, todayISO } from "@/lib/race-stats";

// Javna strana kluba. Nema prijave; samo oznaka „Održano” kod trka zavisi od današnjeg datuma.

export const metadata: Metadata = {
  title: `${KLUB.naziv} – ${KLUB.slogan}`,
  description: `${KLUB.slogan}. ${KLUB.uvod}`,
};

const STEPS = [
  { title: "Prijavi se", text: "Uđi preko Google naloga; tvoj članski nalog se pravi sam." },
  { title: "Popuni podatke", text: "Nekoliko osnovnih podataka, samo prvi put." },
  { title: "Upisuj trke", text: "Beleži vreme i postolja i prati sebe na tabeli uspeha." },
];

/** Nijansa boje projekta: `part` procenata boje, ostatak je `other`. */
const shade = (color: string, part: number, other: "white" | "black") => `color-mix(in srgb, ${color} ${part}%, ${other})`;

const primaryBtn = "rounded-lg bg-accent px-6 py-3 text-center font-semibold text-white shadow transition hover:brightness-110";
const cardCls = "rounded-xl border border-slate-200 bg-white p-5 shadow-sm";

export default function PresentationPage() {
  // Neprelomivi razmak drži „od” uz godinu.
  const founded = [KLUB.vrsta, KLUB.mesto, `od\u00a0${KLUB.osnovan}.`].filter(Boolean).join(" · ");
  const { email, telefon, instagram, facebook } = KLUB.kontakt;
  const contacts = [
    email && { label: "Email", text: email, href: `mailto:${email}` },
    telefon && { label: "Telefon", text: telefon, href: `tel:${telefon.replace(/[^\d+]/g, "")}` },
    instagram && { label: "Instagram", text: `@${instagram.replace(/\/+$/, "").split("/").pop()}`, href: instagram },
    facebook && { label: "Facebook", text: "Prati nas na Facebooku", href: facebook },
  ].filter((contact) => !!contact);
  // „Pridruži se” vodi na kontakt, a ako ga nema, na prijavu u člansku zonu.
  const joinHref = contacts.length > 0 ? "#kontakt" : "#clanska-zona";

  return (
    <>
      <div className="linije-plave bg-cover text-white">
        <header className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3">
          <a href="#vrh" className="flex items-center gap-3 font-bold">
            <Image src={logo} alt="" width={34} height={44} loading="eager" className="h-11 w-auto" />
            <span className="max-sm:sr-only">{KLUB.naziv}</span>
          </a>
          <div className="flex items-center gap-5">
            <nav aria-label="Sadržaj strane" className="hidden gap-5 text-sm font-medium text-white/80 lg:flex">
              <a href="#o-klubu" className="hover:text-white">O klubu</a>
              {KLUB.projekti.length > 0 && <a href="#projekti" className="hover:text-white">Projekti</a>}
              <a href="#misija" className="hover:text-white">Misija</a>
              <a href="#trke" className="hover:text-white">Trke</a>
              {contacts.length > 0 && <a href="#kontakt" className="hover:text-white">Kontakt</a>}
            </nav>
            <Link href={HOME} className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-brand shadow-sm hover:bg-slate-100">
              Članska zona
            </Link>
          </div>
        </header>

        <div id="vrh" className="mx-auto max-w-3xl px-4 pt-8 pb-10 text-center sm:pt-14 sm:pb-14">
          <Image src={logo} alt={`Grb kluba ${KLUB.naziv}`} width={156} height={200} loading="eager" className="mx-auto h-40 w-auto drop-shadow-xl sm:h-52" />
          <p className="mt-6 text-sm font-semibold tracking-widest text-white/70 uppercase">{founded}</p>
          <h1 className="mt-2 text-4xl font-bold tracking-tight text-balance sm:text-6xl">{KLUB.naziv}</h1>
          <p className="mt-3 text-2xl font-bold text-accent sm:text-3xl">{KLUB.slogan}</p>
          <p className="mx-auto mt-3 max-w-xl text-lg text-balance text-white/85">{KLUB.uvod}</p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <a href={joinHref} className={primaryBtn}>Pridruži se</a>
            <a href="#o-klubu" className="rounded-lg border border-white/50 px-6 py-3 text-center font-semibold hover:bg-white/10">
              Upoznaj klub
            </a>
          </div>
        </div>
        <Ridge />
      </div>

      <main className="flex-1">
        <Block id="o-klubu" title="O klubu">
          <Paragraphs texts={KLUB.opis} />
          <dl className="mt-8 grid grid-cols-3 gap-3 sm:gap-4">
            {KLUB.brojke.map((number) => (
              <div key={number.opis} className={`${cardCls} flex flex-col-reverse justify-end text-center max-sm:px-2`}>
                <dt className="text-xs text-slate-500 sm:text-sm">{number.opis}</dt>
                <dd className="text-3xl font-bold text-brand sm:text-4xl">{number.vrednost}</dd>
              </div>
            ))}
          </dl>
        </Block>

        <Block id="takmicenja" title="Gde se takmičimo">
          <Paragraphs texts={[KLUB.takmicenja.uvod]} />
          <ul className="mt-6 flex flex-wrap gap-3">
            {KLUB.takmicenja.vrste.map((kind) => (
              <li key={kind} className="rounded-full border border-slate-200 bg-white px-5 py-2.5 font-semibold text-brand shadow-sm">
                {kind}
              </li>
            ))}
          </ul>
        </Block>

        {KLUB.projekti.length > 0 && (
          <Block id="projekti" title="Projekti">
            <ul className="grid gap-4 sm:grid-cols-2">
              {KLUB.projekti.map((project) => (
                <li
                  key={project.naziv}
                  className="flex flex-col items-start rounded-xl border-2 p-5 shadow-sm"
                  style={{ borderColor: project.boja, backgroundColor: shade(project.boja, 9, "white") }}
                >
                  <h3 className="text-xl font-bold text-balance" style={{ color: shade(project.boja, 78, "black") }}>
                    {project.naziv}
                  </h3>
                  <p className="mt-2 mb-4 text-slate-700">{project.opis}</p>
                  <a
                    href={project.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-auto rounded-lg px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:brightness-110"
                    style={{ backgroundColor: shade(project.boja, 88, "black") }}
                  >
                    {project.dugme} ↗
                  </a>
                </li>
              ))}
            </ul>
          </Block>
        )}

        <Block id="misija" title="Naša misija">
          <p className="rounded-2xl border border-slate-200 bg-white p-6 text-xl font-medium text-balance text-brand shadow-sm sm:p-10 sm:text-2xl sm:leading-relaxed">
            {KLUB.misija}
          </p>
        </Block>

        <Block id="trke" title="Predstojeće trke">
          <div className="rounded-2xl bg-[#101936] px-5 py-8 text-white shadow-lg lg:px-4 lg:py-10">
            <Suspense fallback={<Timeline />}>
              <TimelineToday />
            </Suspense>
          </div>
          <p className="mt-4 text-sm text-slate-600">
            Ostale trke su u kalendaru u <Link href="/kalendar" className="font-medium text-brand underline underline-offset-2">članskoj zoni</Link>.
          </p>
        </Block>

        {KLUB.treninzi.length > 0 && (
          <Block id="treninzi" title="Treninzi">
            <ul className="grid gap-4 sm:grid-cols-3">
              {KLUB.treninzi.map((training) => (
                <li key={`${training.dan}-${training.vreme}`} className={cardCls}>
                  <p className="text-lg font-semibold text-brand">{training.dan}</p>
                  <p className="text-2xl font-bold text-accent">{training.vreme}</p>
                  <p className="mt-1 text-slate-600">{training.mesto}</p>
                </li>
              ))}
            </ul>
          </Block>
        )}

        <Block id="clanska-zona" title="Članska zona">
          <ol className="grid gap-4 sm:grid-cols-3">
            {STEPS.map((step, index) => (
              <li key={step.title} className={cardCls}>
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand font-bold text-white">{index + 1}</span>
                <h3 className="mt-3 text-lg font-semibold text-brand">{step.title}</h3>
                <p className="mt-1 text-slate-600">{step.text}</p>
              </li>
            ))}
          </ol>
          <div className="mt-6 flex">
            <Link href="/login" className={`${primaryBtn} max-sm:w-full`}>Prijavi se preko Google naloga</Link>
          </div>
        </Block>

        <section className="linije-plave bg-cover px-4 py-14 text-center text-white sm:py-20">
          <h2 className="text-3xl font-bold text-balance sm:text-5xl">{KLUB.poruka.naslov}</h2>
          <p className="mx-auto mt-3 max-w-2xl text-xl text-balance text-white/85 sm:text-2xl">{KLUB.poruka.tekst}</p>
          {contacts.length > 0 && (
            <a href="#kontakt" className={`${primaryBtn} mt-8 inline-block max-sm:w-full`}>Javi nam se</a>
          )}
        </section>

        {contacts.length > 0 && (
          <Block id="kontakt" title="Kontakt">
            <dl className="grid gap-4 sm:grid-cols-2">
              {contacts.map((contact) => (
                <div key={contact.label} className={cardCls}>
                  <dt className="text-sm text-slate-500">{contact.label}</dt>
                  <dd>
                    <a href={contact.href} target={contact.href.startsWith("http") ? "_blank" : undefined} rel="noopener noreferrer" className="font-semibold break-words text-brand hover:underline">
                      {contact.text}
                    </a>
                  </dd>
                </div>
              ))}
            </dl>
          </Block>
        )}
      </main>

      <footer className="linije-plave bg-cover text-white">
        <div className="mx-auto flex max-w-5xl flex-col items-center gap-3 px-4 py-8 text-center text-sm sm:flex-row sm:justify-between sm:text-left">
          <p className="font-semibold">
            {KLUB.naziv} <span className="font-normal text-white/70">· {founded}</span>
          </p>
          <Link href={HOME} className="font-medium underline-offset-4 hover:underline">Članska zona</Link>
        </div>
      </footer>
    </>
  );
}

function Block({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section id={id} className="mx-auto max-w-5xl scroll-mt-4 px-4 py-10 sm:py-14">
      <h2 className="mb-5 text-2xl font-bold text-brand sm:text-3xl">{title}</h2>
      {children}
    </section>
  );
}

function Paragraphs({ texts }: { texts: string[] }) {
  return (
    <div className="max-w-2xl space-y-4 text-lg text-slate-700">
      {texts.map((text) => (
        <p key={text}>{text}</p>
      ))}
    </div>
  );
}

/** Planinski greben kojim plavi vrh prelazi u svetli deo strane. */
function Ridge() {
  return (
    <svg aria-hidden viewBox="0 0 1440 120" preserveAspectRatio="none" className="block h-14 w-full sm:h-24">
      <path fill="#f4f6f8" opacity="0.18" d="M0 120V70L150 30l130 38L430 8l170 62 130-30 180 55 150-70 170 48 210-33v80z" />
      <path fill="#f4f6f8" d="M0 120V96l180-46 130 34L480 34l170 58 120-26 170 42 160-62 190 54 150-30v50z" />
    </svg>
  );
}

/**
 * Vremenska linija trka kluba: na telefonu uspravna, na širem ekranu vodoravna.
 * Deo linije od jedne do sledeće trke prelazi iz njene boje u boju sledeće.
 */
function Timeline({ today }: { today?: string }) {
  return (
    <ol className="lg:grid lg:grid-cols-4">
      {KLUB.trke.map((race, index) => {
        const next = KLUB.trke[index + 1];
        const done = today !== undefined && race.datum < today;
        return (
          <li key={race.naziv} className="relative flex flex-col items-start pb-10 pl-10 last:pb-0 lg:items-center lg:px-3 lg:pb-0 lg:text-center">
            {next && (
              <span
                aria-hidden
                className="absolute top-[22px] left-[9px] h-full w-0.5 bg-linear-to-b from-(--od) to-(--do) lg:top-[89px] lg:left-1/2 lg:h-0.5 lg:w-full lg:bg-linear-to-r"
                style={{ "--od": race.boja, "--do": next.boja } as CSSProperties}
              />
            )}
            <a
              href={race.link}
              target="_blank"
              rel="noopener noreferrer"
              className={`flex h-11 max-w-full items-center transition hover:opacity-80 lg:h-16 ${done ? "opacity-50" : ""}`}
            >
              <Image src={race.logo} alt={race.naziv} className="h-11 w-auto max-w-full object-contain object-left lg:h-9 lg:object-center" />
            </a>
            <span
              aria-hidden
              className="absolute top-3 left-0 z-10 h-5 w-5 rounded-full lg:static lg:my-4"
              style={{ backgroundColor: race.boja, boxShadow: `0 0 14px 3px color-mix(in srgb, ${race.boja} 55%, transparent)` }}
            />
            <div className={done ? "opacity-50" : ""}>
              <p className="mt-3 text-2xl font-bold tabular-nums lg:mt-0" style={{ color: race.boja }}>
                {race.datum.split("-").reverse().join(".")}.
              </p>
              <p className="mt-1 text-sm font-semibold tracking-wide uppercase">{race.mesto}</p>
              <p className="mt-2 text-sm text-balance text-white/70">{race.opis}</p>
              {done && <span className="mt-3 inline-block rounded-full bg-white/15 px-3 py-0.5 text-xs font-semibold">Održano</span>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

async function TimelineToday() {
  await connection();
  return <Timeline today={todayISO()} />;
}
