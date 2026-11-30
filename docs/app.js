// Demo članske zone: radi u pregledaču, bez servera i baze. Probni podaci su u podaci.js,
// a ono što se upiše ostaje samo u ovom pregledaču (localStorage).
(() => {
  "use strict";

  const KEY = "skyrunners-demo-v1";
  const LOGO = "assets/logo.png";
  const GENDERS = { M: "Muški", Z: "Ženski" };
  const MEDALS = { 1: "🥇", 2: "🥈", 3: "🥉" };
  const WEEKDAYS = ["Pon", "Uto", "Sre", "Čet", "Pet", "Sub", "Ned"];
  const MAX_DISTANCES = 15;
  const STANDINGS = [["tabela", "Pojedinačni"], ["tabela-grupno", "Grupni"]];

  /* ---------- pomoćne funkcije ---------- */
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const two = (n) => String(n).padStart(2, "0");
  const localISO = (d) => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
  const utc = (iso) => new Date(`${iso}T00:00:00Z`);
  const isoUTC = (d) => d.toISOString().slice(0, 10);
  const today = () => localISO(new Date());
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const fmtDay = (iso) => utc(iso).toLocaleDateString("sr-Latn-RS", { timeZone: "UTC" });
  const dayTitle = (iso) => cap(utc(iso).toLocaleDateString("sr-Latn-RS", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }));
  const monthTitle = (m) => cap(utc(`${m}-01`).toLocaleDateString("sr-Latn-RS", { month: "long", year: "numeric", timeZone: "UTC" }));
  const shiftMonth = (m, d) => { const [y, n] = m.split("-").map(Number); return isoUTC(new Date(Date.UTC(y, n - 1 + d, 1))).slice(0, 7); };
  function monthDays(m) {
    const [y, n] = m.split("-").map(Number);
    const before = (new Date(Date.UTC(y, n - 1, 1)).getUTCDay() + 6) % 7;
    const inMonth = new Date(Date.UTC(y, n, 0)).getUTCDate();
    const total = Math.ceil((before + inMonth) / 7) * 7;
    return Array.from({ length: total }, (_, i) => isoUTC(new Date(Date.UTC(y, n - 1, 1 - before + i))));
  }
  const km = (v) => v.toLocaleString("sr-Latn-RS", { maximumFractionDigits: 1 });
  function time(s) {
    const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, sec = two(s % 60);
    return h > 0 ? `${h}:${two(m)}:${sec}` : `${m}:${sec}`;
  }
  const normalize = (n) => n.toLocaleLowerCase("sr").replace(/đ/g, "dj").normalize("NFD").replace(/[^\p{Letter}\p{Number}]/gu, "");
  const searchable = (t) => t.toLocaleLowerCase("sr").replace(/đ/g, "dj").normalize("NFD").replace(/\p{Diacritic}/gu, "");
  const sameLength = (a, b) => Math.abs(a - b) <= 0.02 * Math.max(a, b);
  function parseKm(text) {
    const v = String(text).trim();
    if (!/^\d+([.,]\d{1,3})?$/.test(v)) return { error: "Upiši dužinu u kilometrima (npr. 21,1)." };
    const n = Number(v.replace(",", "."));
    return n > 0 && n <= 1000 ? { value: n } : { error: "Dužina mora biti veća od 0 i najviše 1000 km." };
  }
  function summarize(list) {
    const empty = () => ({ gold: 0, silver: 0, bronze: 0, total: 0 });
    const out = { races: list.length, km: 0, individual: empty(), age: empty(), team: empty(), podiums: empty() };
    const names = ["gold", "silver", "bronze"];
    for (const r of list) {
      out.km += r.km;
      for (const [field, group] of [["place", "individual"], ["agePlace", "age"], ["teamPlace", "team"]]) {
        const p = r[field];
        if (p >= 1 && p <= 3) for (const bucket of [out[group], out.podiums]) { bucket[names[p - 1]]++; bucket.total++; }
      }
    }
    out.km = Math.round(out.km * 1000) / 1000;
    return out;
  }

  /* ---------- probni podaci, datumi se računaju od današnjeg ---------- */
  function seed() {
    let s = 20261126;
    const rnd = () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; };
    const base = utc(today());
    const weekend = (offset) => {
      const d = new Date(base); d.setUTCDate(d.getUTCDate() + offset);
      const back = d.getUTCDay() === 6 || d.getUTCDay() === 0 ? 0 : d.getUTCDay();
      d.setUTCDate(d.getUTCDate() - (offset <= 0 ? back : -(6 - d.getUTCDay())));
      return isoUTC(d);
    };
    const people = PODACI.clanovi;
    const members = people.map(([id, firstName, lastName, gender]) => ({
      id, firstName, lastName, gender, dob: "1990-01-01", phone: "+381 60 000 0000", city: "Subotica", address: "",
    }));
    const names = PODACI.trke;
    const events = [];
    const add = (i, offset, club) => {
      const [name, location, distances] = names[i % names.length];
      events.push({ id: `e${events.length + 1}`, name, location, date: weekend(offset), source: club ? "club" : "web", distances: [...distances].sort((a, b) => b - a) });
    };
    for (let i = 0; i < 58; i++) {
      add(i, -(3 + i * 7), i % 6 === 1);
      if (i % 3 === 0) add(i + 7, -(4 + i * 7), i % 2 === 0);
    }
    [2, 6, 9, 13, 20, 27, 34, 48, 62].forEach((offset, i) => add(i + 4, offset, i % 3 === 1));

    const results = [];
    const past = events.filter((e) => e.date <= today());
    past.forEach((event, i) => {
      for (const [id, , , , activity, strength] of people) {
        const forced = id === PODACI.prijavljen && i < 4;
        if (!forced && rnd() > activity * 0.34) continue;
        const distance = event.distances[Math.floor(rnd() * event.distances.length)];
        const pace = 250 + (1 - strength) * 150 + rnd() * 30;
        const podium = (chance) => (rnd() < chance * strength ? 1 + Math.floor(rnd() * 3) : null);
        results.push({
          id: `r${results.length + 1}`, memberId: id, eventId: event.id, name: event.name, date: event.date, km: distance,
          time: Math.round(distance * pace), place: podium(0.22), agePlace: podium(0.3), teamPlace: podium(0.14),
        });
      }
    });
    return { v: PODACI.verzija, userId: PODACI.prijavljen, seq: 1000, members, events, results };
  }

  let canStore = true;
  function load() {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY));
      if (saved && saved.v === PODACI.verzija) return saved;
    } catch (e) { canStore = false; }
    return seed();
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); canStore = true; } catch (e) { canStore = false; }
  }
  const newId = (prefix) => `${prefix}${++state.seq}`;
  let state = load();

  /* ---------- stanje prikaza ---------- */
  const ui = {};
  function resetUI() {
    Object.assign(ui, {
      menu: false, standingsMenu: false, resetAsk: false, podium: false, confirm: null, form: null, open: new Set(), day: null, filtersOpen: false,
      year: null, source: "", eventId: null, resultId: null, query: "", month: null, sort: { key: "km", dir: "desc" },
    });
  }
  resetUI();
  const filters = { gender: "", from: "", to: "" };

  const me = () => state.members.find((m) => m.id === state.userId);
  const hasProfile = (m) => !!(m && m.firstName && m.gender);
  const eventById = (id) => state.events.find((e) => e.id === id);

  let expected = null;
  function go(route, patch = {}) {
    resetUI();
    Object.assign(ui, patch);
    if (location.hash.slice(1) === route) { render(); window.scrollTo(0, 0); return; }
    expected = route;
    location.hash = route;
  }
  window.addEventListener("hashchange", () => {
    if (location.hash.slice(1) !== expected) resetUI();
    expected = null;
    render();
    window.scrollTo(0, 0);
  });

  /* ---------- zajednički delovi ---------- */
  const inputCls = "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-base outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/20 aria-[invalid=true]:border-red-500 sm:text-sm";
  const submitCls = "cursor-pointer rounded-lg bg-accent px-6 py-3 font-semibold text-white shadow transition hover:brightness-110 max-sm:w-full";
  const rowBtn = "inline-flex cursor-pointer items-center justify-center rounded-lg text-sm font-semibold text-white shadow-sm transition hover:brightness-110";
  const choiceCls = "flex cursor-pointer items-center gap-3 rounded-lg border border-slate-300 px-3 py-2 text-sm transition has-[:checked]:border-brand has-[:checked]:bg-brand/5";
  const segmentCls = "max-sm:flex-col max-sm:justify-center max-sm:gap-0.5 max-sm:px-1 max-sm:text-xs max-sm:whitespace-nowrap max-sm:has-[:checked]:bg-brand max-sm:has-[:checked]:text-white";
  const cardCls = "rounded-xl border border-slate-200 bg-white p-4 shadow-sm";
  const listCls = "divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white shadow-sm";
  const accentBtn = "rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-white shadow hover:brightness-110";

  const section = (title, body) => `<fieldset class="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6"><legend class="px-2 text-sm font-semibold uppercase tracking-wide text-brand">${title}</legend><div class="grid gap-4 sm:grid-cols-2">${body}</div></fieldset>`;
  const errorText = (m) => (m ? `<p class="mt-1 text-xs text-red-600">${esc(m)}</p>` : "");
  const field = (label, name, control, error, required, wide) =>
    `<div class="${wide ? "sm:col-span-2" : ""}"><label for="${name}" class="mb-1 block text-sm font-medium text-slate-700">${label}${required ? ' <span class="text-red-600">*</span>' : ""}</label>${control}${errorText(error)}</div>`;
  const formMessage = (m) => (m ? `<p class="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">${esc(m)}</p>` : "");
  const page = (body) => `<main class="mx-auto w-full max-w-3xl flex-1 px-4 py-8">${body}</main>`;
  const back = (route, label) => `<a href="#${route}" class="text-sm text-brand hover:underline">← ${label}</a>`;

  function podiumTable(s) {
    const rows = [["Individualna", s.individual], ["AGE kategorija", s.age], ["Timska", s.team]];
    return `<table class="w-full text-sm"><thead class="text-slate-500"><tr><th class="pb-2 text-left font-medium">Kategorija</th><th class="w-9 pb-2 font-medium">🥇</th><th class="w-9 pb-2 font-medium">🥈</th><th class="w-9 pb-2 font-medium">🥉</th><th class="pb-2 text-right font-medium">Ukupno</th></tr></thead>
      <tbody class="divide-y divide-slate-100 border-t border-slate-100 text-center tabular-nums">${rows.map(([l, p]) => `<tr><th class="py-1.5 pr-2 text-left font-normal">${l}</th><td>${p.gold}</td><td>${p.silver}</td><td>${p.bronze}</td><td class="text-right font-semibold text-brand">${p.total}</td></tr>`).join("")}</tbody></table>`;
  }

  const PLACES = [["gold", "🥇", "1. mesto", "bg-amber-50"], ["silver", "🥈", "2. mesto", "bg-slate-100"], ["bronze", "🥉", "3. mesto", "bg-orange-50"]];

  /** Postolja: ukupno po mestima i kartica za svaku kategoriju; uz `collapsible` kategorije otvara dugme. */
  function podiumSection(s, collapsible = false) {
    const tiles = PLACES.map(([key, medal, label, tint]) => `<div class="flex flex-col items-center rounded-xl border border-slate-200 py-4 shadow-sm ${tint}"><dt class="order-3 text-sm text-slate-600">${label}</dt><dd class="order-2 text-4xl font-bold text-brand">${s.podiums[key]}</dd><span aria-hidden="true" class="order-1 mb-1 text-3xl">${medal}</span></div>`).join("");
    const cards = [["Individualna", s.individual], ["AGE kategorija", s.age], ["Timska", s.team]].map(([name, p]) => `<li class="${cardCls}">
      <div class="flex items-baseline justify-between gap-3"><h3 class="font-semibold text-slate-700">${name}</h3><p class="text-2xl font-bold text-brand">${p.total}</p></div>
      <dl class="mt-3 grid grid-cols-3 border-t border-slate-100 pt-3">${PLACES.map(([key, medal, label]) => `<div class="flex items-center justify-center gap-2"><dt title="${label}"><span aria-hidden="true" class="text-xl">${medal}</span><span class="sr-only">${label}</span></dt><dd class="text-xl font-semibold text-slate-800">${p[key]}</dd></div>`).join("")}</dl></li>`).join("");
    const list = `<ul class="grid gap-3 sm:grid-cols-3">${cards}</ul>`;
    const more = collapsible
      ? `<button type="button" data-act="podium" aria-expanded="${ui.podium}" class="mt-3 flex w-full cursor-pointer items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-brand shadow-sm hover:bg-slate-50">${ui.podium ? "Sakrij kategorije ▴" : "Detaljnije po kategorijama ▾"}</button>${ui.podium ? `<div class="mt-3">${list}</div>` : ""}`
      : `<div class="mt-6">${list}</div>`;
    return `<section class="mt-8"><div class="mb-3 flex items-baseline justify-between gap-3"><h2 class="text-lg font-semibold text-brand">Postolja</h2><p class="text-sm text-slate-500">ukupno <span class="ml-1 text-3xl font-bold text-brand">${s.podiums.total}</span></p></div>
      <dl class="grid grid-cols-3 gap-3">${tiles}</dl>${more}</section>`;
  }

  function header(active) {
    const user = me();
    const first = user && user.firstName ? user.firstName : "Novi";
    const last = user && user.lastName ? ` ${user.lastName}` : "";
    const tabs = [
      ["pocetna", "Početna", "M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"],
      ["kalendar", "Kalendar", "M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM16 3v4M8 3v4M3 10h18"],
      ["tabela", "Tabela uspeha", "M8 4h8v6a4 4 0 0 1-8 0zM8 6H4v1a4 4 0 0 0 4 4M16 6h4v1a4 4 0 0 1-4 4M12 14v4M8 21h8l-1-3H9z"],
    ];
    const item = "block w-full cursor-pointer px-4 py-2 text-left hover:bg-slate-100 max-sm:py-3";
    const resetItem = ui.resetAsk
      ? `<div class="flex items-center justify-between gap-2 px-4 py-2"><span class="text-xs">Obrisati upisano?</span><span class="flex gap-1"><button type="button" data-act="reset-no" aria-label="Ne" class="h-8 w-8 cursor-pointer rounded bg-slate-500 text-white">✕</button><button type="button" data-act="reset-yes" aria-label="Da" class="h-8 w-8 cursor-pointer rounded bg-red-600 text-white">✓</button></span></div>`
      : `<button type="button" data-act="reset-ask" class="${item}">Vrati početne podatke</button>`;
    return `<header class="linije-plave bg-[length:max(100%,700px)_auto] text-white">
      <div class="mx-auto flex max-w-3xl gap-2 px-3 sm:gap-3 sm:px-4">
        <a href="#pocetna" tabindex="-1" aria-hidden="true" class="flex shrink-0 items-center py-1.5"><img src="${LOGO}" alt="" width="81" height="104" class="h-22 w-auto sm:h-26"></a>
        <div class="flex min-w-0 flex-1 flex-col">
          <div class="flex flex-1 items-center justify-between gap-2 py-2 sm:gap-3 sm:py-3">
            <div class="shrink-0"><a href="#pocetna" class="block text-xs font-bold leading-tight sm:text-lg">SPARTAK <br class="sm:hidden">SKYRUNNERS</a><span class="mt-0.5 inline-block rounded bg-accent px-1.5 text-[10px] font-semibold tracking-wide">DEMO</span></div>
            <div class="relative min-w-0 text-sm" data-keep="menu">
              <button type="button" data-act="menu" aria-expanded="${ui.menu}" class="group flex max-w-full cursor-pointer items-center gap-2 rounded-full py-0.5 pl-0.5 pr-3 hover:bg-white/10 ${ui.menu ? "bg-white/15" : ""}">
                <span class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/20 font-semibold">${esc(first[0])}</span>
                <span class="truncate">${esc(first)}<span class="hidden sm:inline">${esc(last)}</span></span><span aria-hidden="true" class="text-xs text-white/70">▾</span>
              </button>
              <div ${ui.menu ? "" : "hidden"} class="absolute right-0 top-full z-20 mt-2 w-52 overflow-hidden rounded-lg border border-slate-200 bg-white py-1 text-slate-700 shadow-lg">
                ${active ? `<a href="#izmeni-podatke" class="${item}">Izmeni podatke</a>` : ""}${resetItem}<button type="button" data-act="logout" class="${item}">Odjavi se</button>
              </div>
            </div>
          </div>
          ${active ? `<div class="relative mb-2 w-fit max-w-full sm:mb-3"><nav aria-label="Glavni meni" class="flex w-fit max-w-full gap-0.5 overflow-x-auto rounded-full bg-white/10 p-1 text-xs ring-1 ring-inset ring-white/15 min-[375px]:text-sm sm:gap-1">
            ${tabs.map(([id, label, icon]) => {
              const current = id === active ? 'aria-current="page"' : "", content = `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="hidden h-4 w-4 sm:block"><path d="${icon}"/></svg>${label}`;
              const cls = "group flex items-center gap-2 whitespace-nowrap rounded-full px-1 py-1.5 font-medium text-white/75 transition-colors hover:bg-white/10 hover:text-white aria-[current=page]:bg-white aria-[current=page]:font-semibold aria-[current=page]:text-brand min-[360px]:px-1.5 min-[400px]:px-2 sm:px-4";
              return id === "tabela"
                ? `<button type="button" data-act="standings-menu" data-keep="standings" aria-expanded="${ui.standingsMenu}" ${current} class="${cls} cursor-pointer aria-expanded:bg-white/15 aria-[current=page]:aria-expanded:bg-white">${content}<span aria-hidden="true" class="-ml-1 text-[10px] max-[359px]:hidden sm:-ml-1">▾</span></button>`
                : `<a href="#${id}" ${current} class="${cls}">${content}</a>`;
            }).join("")}
          </nav>${ui.standingsMenu ? `<div data-keep="standings" class="absolute right-0 top-full z-20 mt-1 w-44 overflow-hidden rounded-lg border border-slate-200 bg-white py-1 text-sm text-slate-700 shadow-lg">${STANDINGS.map(([route, label]) => `<button type="button" data-act="standings-go" data-route="${route}" ${location.hash.slice(1) === route ? 'aria-current="page"' : ""} class="block w-full cursor-pointer px-4 py-2 text-left hover:bg-slate-100 aria-[current=page]:bg-brand/10 aria-[current=page]:font-semibold aria-[current=page]:text-brand max-sm:py-3">${label}</button>`).join("")}</div>` : ""}</div>` : ""}
        </div>
      </div>
    </header>`;
  }

  /* ---------- prijava i podaci člana ---------- */
  function viewLogin() {
    return `<main class="linije-plave flex min-h-screen items-center justify-center bg-cover p-4 sm:p-6">
      <div class="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl sm:p-8">
        <div class="mb-8 text-center"><img src="${LOGO}" alt="" width="112" height="144" class="mx-auto mb-4"><h1 class="text-2xl font-bold text-brand">SPARTAK SKYRUNNERS</h1><p class="mt-1 text-sm text-slate-500">Članska zona kluba · demo</p></div>
        <div class="space-y-3">
          <button type="button" data-act="login" class="w-full cursor-pointer rounded-lg bg-brand px-4 py-3 font-semibold text-white hover:bg-brand-dark">Uđi u demo</button>
          <button type="button" data-act="login-new" class="w-full cursor-pointer rounded-lg border border-slate-300 bg-white px-4 py-3 font-medium text-slate-700 hover:bg-slate-50">Probaj prvu prijavu novog člana</button>
        </div>
        <p class="mt-6 text-center text-xs text-slate-400">Na pravom sajtu prijava ide preko Google naloga. Ovde su probni podaci i sve ostaje u ovom pregledaču.</p>
      </div>
    </main>`;
  }

  function memberForm(initial, label) {
    const v = ui.form?.values ?? initial, e = ui.form?.errors ?? {};
    const input = (name, type, extra = "") => `<input id="${name}" name="${name}" type="${type}" value="${esc(v[name])}" ${extra} aria-invalid="${!!e[name]}" class="${inputCls}">`;
    const select = `<select id="gender" name="gender" aria-invalid="${!!e.gender}" class="${inputCls}"><option value="">Izaberi…</option>${Object.entries(GENDERS).map(([k, l]) => `<option value="${k}" ${v.gender === k ? "selected" : ""}>${l}</option>`).join("")}</select>`;
    return `<form data-form="member" novalidate class="space-y-8">${formMessage(ui.form?.message)}
      ${section("Lični podaci",
        field("Ime", "firstName", input("firstName", "text", 'maxlength="50"'), e.firstName, true) +
        field("Prezime", "lastName", input("lastName", "text", 'maxlength="50"'), e.lastName, true) +
        field("Datum rođenja", "dob", input("dob", "date"), e.dob, true) +
        field("Pol", "gender", select, e.gender, true) +
        field("Telefon", "phone", input("phone", "tel", 'placeholder="+381 64 123 4567"'), e.phone, true) +
        field("Grad", "city", input("city", "text", 'maxlength="60"'), e.city, true) +
        field("Adresa", "address", input("address", "text", 'maxlength="120"'), e.address, false, true))}
      <p class="text-xs text-slate-500">Ovo je demo: nemoj upisivati stvarne lične podatke.</p>
      <div class="flex justify-end"><button type="submit" class="${submitCls}">${label}</button></div></form>`;
  }

  function viewOnboarding() {
    return header(null) + page(`<h1 class="text-2xl font-bold text-brand">Dobrodošao/la u Spartak SkyRunners!</h1>
      <p class="mb-8 mt-2 text-slate-600">Pre nego što nastaviš, popuni osnovne podatke o sebi. Polja označena sa <span class="text-red-600">*</span> su obavezna.</p>
      ${memberForm({}, "Sačuvaj i nastavi")}`);
  }

  function viewProfile() {
    return header("profil") + page(`${back("pocetna", "Nazad na početnu")}<h1 class="mb-8 mt-2 text-2xl font-bold text-brand">Izmena podataka</h1>${memberForm(me(), "Sačuvaj izmene")}`);
  }

  /* ---------- početna ---------- */
  function viewHome() {
    const user = me(), current = today().slice(0, 4);
    const mine = state.results.filter((r) => r.memberId === user.id);
    const years = [...new Set([current, ...mine.map((r) => r.date.slice(0, 4))])].sort().reverse();
    const year = years.includes(ui.year) ? ui.year : current;
    const races = mine.filter((r) => r.date.startsWith(year)).sort((a, b) => b.date.localeCompare(a.date));
    const s = summarize(races);
    const stat = (label, value) => `<div class="${cardCls} flex flex-col"><p class="text-sm text-slate-500">${label}</p><p class="mt-auto pt-1 text-3xl font-bold text-brand">${value}</p></div>`;
    const badge = (label, place) => (place ? `<span class="rounded-full bg-orange-50 px-2 py-0.5 text-brand">${MEDALS[place]} ${label}: ${place}. mesto</span>` : "");
    const item = (r) => `<li class="flex flex-col gap-3 p-4 max-sm:rounded-xl max-sm:border max-sm:border-slate-200 max-sm:bg-white max-sm:shadow-sm sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-x-4 sm:gap-y-2 sm:px-5">
      <div class="min-w-0"><p class="break-words font-medium">${esc(r.name)}</p>
        <p class="text-sm text-slate-500">${fmtDay(r.date)} · ${km(r.km)} km · <span class="font-semibold text-brand">⏱ ${time(r.time)}</span></p>
        ${r.place || r.agePlace || r.teamPlace ? `<p class="mt-1 flex flex-wrap gap-2 text-xs">${badge("Individualno", r.place)}${badge("AGE kategorija", r.agePlace)}${badge("Timski", r.teamPlace)}</p>` : ""}</div>
      <div class="grid w-full grid-cols-2 gap-2 *:h-11 sm:flex sm:w-auto sm:*:h-8 sm:*:w-20">
        <button type="button" data-act="edit-result" data-id="${r.id}" class="${rowBtn} bg-blue-600">Izmeni</button>
        ${ui.confirm === r.id
          ? `<span class="inline-flex gap-px overflow-hidden rounded-lg text-white shadow-sm"><button type="button" data-act="delete-no" aria-label="Ne briši" class="flex flex-1 cursor-pointer items-center justify-center bg-slate-500 font-bold">✕</button><button type="button" data-act="delete-yes" data-id="${r.id}" aria-label="Potvrdi brisanje" class="flex flex-1 cursor-pointer items-center justify-center bg-red-600 font-bold">✓</button></span>`
          : `<button type="button" data-act="delete-ask" data-id="${r.id}" class="${rowBtn} bg-red-600">Obriši</button>`}
      </div></li>`;
    return header("pocetna") + page(`<h1 class="text-2xl font-bold text-brand">Zdravo, ${esc(user.firstName)}!</h1>
      <p class="mb-4 mt-1 text-sm text-slate-500">Tvoji rezultati u ${year}. godini.</p>
      ${years.length > 1 ? `<nav aria-label="Godina" class="mb-4 flex flex-wrap gap-2">${years.map((y) => `<button type="button" data-act="year" data-year="${y}" ${y === year ? 'aria-current="page"' : ""} class="cursor-pointer rounded-full border border-slate-300 bg-white px-4 py-1.5 text-sm font-medium text-brand aria-[current=page]:border-brand aria-[current=page]:bg-brand aria-[current=page]:text-white">${y}.</button>`).join("")}</nav>` : ""}
      <div class="grid grid-cols-2 gap-3">${stat("Istrčane trke", s.races)}${stat("Kilometri", km(s.km))}</div>${podiumSection(s, true)}
      <div class="mb-4 mt-10 flex items-center justify-between"><h2 class="text-lg font-semibold text-brand">Moje trke</h2><button type="button" data-act="add-result" class="cursor-pointer ${accentBtn}">+ Dodaj trku</button></div>
      ${races.length === 0
        ? `<p class="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-10 text-center text-sm text-slate-500">Još nemaš unetih trka u ${year}. godini. Dodaj prvu i prati svoje kilometre i postolja.</p>`
        : `<ul class="max-sm:space-y-3 sm:divide-y sm:divide-slate-100 sm:rounded-xl sm:border sm:border-slate-200 sm:bg-white sm:shadow-sm">${races.map(item).join("")}</ul>`}`);
  }

  /* ---------- upis i izmena rezultata ---------- */
  function pickerList() {
    const needle = searchable(ui.query.trim());
    const list = state.events.filter((e) => e.date <= today() && searchable(`${e.name} ${e.location}`).includes(needle)).sort((a, b) => b.date.localeCompare(a.date));
    if (list.length === 0) return `<p class="mt-6 text-center text-sm text-slate-500">Nema trka za ovu pretragu. Ako je trka nema, dodaj je dugmetom iznad.</p>`;
    const months = new Map();
    for (const e of list) { const m = e.date.slice(0, 7); months.set(m, [...(months.get(m) ?? []), e]); }
    return [...months].map(([m, evs]) => `<section class="mt-6"><h2 class="mb-2 text-sm font-semibold uppercase tracking-wide text-brand">${monthTitle(m)}</h2><ul class="${listCls} overflow-hidden">${evs.map((e) => `<li><button type="button" data-act="pick" data-id="${e.id}" class="block w-full cursor-pointer px-5 py-3 text-left hover:bg-orange-50"><p class="break-words font-medium">${esc(e.name)}</p><p class="text-sm text-slate-500">${fmtDay(e.date)}${e.location ? ` · ${esc(e.location)}` : ""}</p></button></li>`).join("")}</ul></section>`).join("");
  }

  function resultFields(v, e) {
    const parts = [["hours", "sati", 999], ["minutes", "minuti", 59], ["seconds", "sekunde", 59]];
    const times = `<div class="sm:col-span-2"><p class="mb-1 text-sm font-medium text-slate-700">Vreme <span class="text-red-600">*</span></p><div class="flex gap-3">${parts.map(([n, l, max]) => `<label class="min-w-0 max-w-24 flex-1 text-xs text-slate-500"><input id="${n}" name="${n}" inputmode="numeric" data-max="${max}" maxlength="${String(max).length}" value="${esc(v[n])}" placeholder="0" aria-invalid="${!!e.time}" class="${inputCls} text-center text-slate-900 max-sm:py-3 max-sm:text-xl"><span class="mt-1 block text-center">${l}</span></label>`).join("")}</div>${errorText(e.time)}</div>`;
    const podiums = [["place", "Individualno postolje"], ["agePlace", "Postolje u AGE kategoriji"], ["teamPlace", "Timsko postolje"]].map(([name, label]) =>
      `<div class="sm:col-span-2"><p class="mb-1 text-sm font-medium text-slate-700">${label}</p><div class="grid grid-cols-4 gap-2" role="radiogroup" aria-label="${label}">${["", "1", "2", "3"].map((p) => `<label class="${choiceCls} ${segmentCls}"><input type="radio" name="${name}" value="${p}" ${(v[name] ?? "") === p ? "checked" : ""} class="accent-brand max-sm:sr-only">${p === ""
        ? `<span aria-hidden="true" class="text-lg leading-6 sm:hidden">—</span><span>Bez<span class="max-sm:hidden"> postolja</span></span>`
        : `<span class="max-sm:flex max-sm:flex-col max-sm:items-center"><span aria-hidden="true" class="max-sm:text-lg max-sm:leading-6">${MEDALS[p]}</span> <span>${p}. mesto</span></span>`}</label>`).join("")}</div></div>`).join("");
    return section("Rezultat", times + podiums);
  }

  function viewAddResult() {
    const event = eventById(ui.eventId);
    if (!event) {
      return header("pocetna") + page(`${back("pocetna", "Nazad na početnu")}<h1 class="mb-6 mt-2 text-2xl font-bold text-brand">Dodaj trku</h1>
        <div class="mb-4 flex flex-wrap items-center justify-between gap-3"><p class="text-sm text-slate-600">Izaberi iz kalendara trku koju želiš da upišeš.</p><a href="#nova-trka" class="rounded-lg border border-brand bg-white px-3 py-1.5 text-sm font-medium text-brand">Nema tvoje trke? Dodaj je</a></div>
        <input id="search" type="search" value="${esc(ui.query)}" placeholder="Pretraži po nazivu ili mestu…" aria-label="Pretraga trka" class="${inputCls} px-4 py-3">
        <div id="picker">${pickerList()}</div>`);
    }
    const v = ui.form?.values ?? { race: event.distances.length === 1 ? String(event.distances[0]) : "" };
    const e = ui.form?.errors ?? {};
    const club = event.source === "club";
    const radios = event.distances.map((d) => `<label class="${choiceCls} max-sm:py-3"><input type="radio" name="race" value="${d}" ${v.race === String(d) ? "checked" : ""} class="accent-brand"><span class="font-semibold text-brand">${km(d)} km</span></label>`).join("");
    const other = club ? `<label class="${choiceCls} max-sm:py-3"><input type="radio" name="race" value="other" ${v.race === "other" ? "checked" : ""} class="accent-brand"><span class="shrink-0 font-semibold text-brand">Druga distanca</span><span class="min-w-0 text-slate-600">nema je na spisku</span></label>` : "";
    const distance = section("Distanca", `<div class="space-y-2 sm:col-span-2" role="radiogroup" aria-label="Distanca">${radios}${other}</div>${e.race ? `<p class="text-xs text-red-600 sm:col-span-2">${e.race}</p>` : ""}
      <div id="other-km" class="sm:col-span-2" ${v.race === "other" ? "" : "hidden"}>${field("Dužina (km)", "distanceKm", `<input id="distanceKm" name="distanceKm" inputmode="decimal" value="${esc(v.distanceKm)}" placeholder="21,1" aria-invalid="${!!e.distanceKm}" class="${inputCls}">`, e.distanceKm, true)}<p class="mt-1 text-xs text-slate-400">Distanca se dodaje trci, pa će je moći izabrati i drugi članovi.</p></div>`);
    return header("pocetna") + page(`<button type="button" data-act="add-result" class="cursor-pointer text-sm text-brand hover:underline">← Izaberi drugu trku</button><h1 class="mb-6 mt-2 text-2xl font-bold text-brand">Dodaj trku</h1>
      <div class="mb-8 rounded-xl border-l-4 border-accent bg-white px-5 py-4 shadow-sm"><p class="break-words text-lg font-semibold text-brand">${esc(event.name)}</p><p class="text-sm text-slate-500">${fmtDay(event.date)}${event.location ? ` · ${esc(event.location)}` : ""}</p></div>
      <form data-form="add" novalidate class="space-y-8">${formMessage(ui.form?.message)}${distance}${resultFields(v, e)}<div class="flex justify-end"><button type="submit" class="${submitCls}">Sačuvaj rezultat</button></div></form>`);
  }

  function viewEditResult() {
    const r = state.results.find((x) => x.id === ui.resultId && x.memberId === state.userId);
    if (!r) return viewHome();
    const v = ui.form?.values ?? { hours: String(Math.floor(r.time / 3600)), minutes: String(Math.floor(r.time / 60) % 60), seconds: String(r.time % 60), place: String(r.place ?? ""), agePlace: String(r.agePlace ?? ""), teamPlace: String(r.teamPlace ?? "") };
    return header("pocetna") + page(`${back("pocetna", "Nazad na početnu")}<h1 class="mb-6 mt-2 text-2xl font-bold text-brand">Izmena rezultata</h1>
      <div class="mb-8 rounded-xl border-l-4 border-accent bg-white px-5 py-4 shadow-sm"><p class="break-words text-lg font-semibold text-brand">${esc(r.name)}</p><p class="text-sm text-slate-500">${fmtDay(r.date)} · ${km(r.km)} km</p><p class="mt-1 text-xs text-slate-400">Za drugu trku ili distancu obriši ovaj rezultat i dodaj novi.</p></div>
      <form data-form="edit" novalidate class="space-y-8">${formMessage(ui.form?.message)}${resultFields(v, ui.form?.errors ?? {})}<div class="flex justify-end"><button type="submit" class="${submitCls}">Sačuvaj izmene</button></div></form>`);
  }

  /* ---------- kalendar ---------- */
  const SOURCE = {
    trka: { card: "border-accent bg-orange-50", dot: "bg-accent", legend: "trka.rs" },
    runtrace: { card: "border-violet-600 bg-violet-50", dot: "bg-violet-600", legend: "runtrace.net" },
    other: { card: "border-sky-600 bg-sky-50", dot: "bg-sky-600", legend: "Ostali sajtovi" },
    club: { card: "border-emerald-600 bg-emerald-50", dot: "bg-emerald-600", legend: "Dodali članovi" },
  };
  /** Kalendari sa kojih se trke ne preuzimaju; ispod kalendara stoje kao linkovi. */
  const LINKED = [["trcanje.rs", "https://www.trcanje.rs/kalendar/"], ["finishers.com", "https://www.finishers.com/courses"], ["de.spartan.com", "https://de.spartan.com/en/race/find-race"], ["hyroxdach.com", "https://hyroxdach.com/find-your-race/"], ["utmb.world", "https://utmb.world/utmb-world-series-events"], ["my.raceresult.com", "https://my.raceresult.com/events/"], ["futonaptar.hu", "https://futonaptar.hu/"], ["futanet.hu", "https://www.futanet.hu/esemenynaptar"], ["ontime-timing.com", "https://ontime-timing.com/kalendar/"], ["traceysport.com", "https://www.traceysport.com/eventCalendar"]];
  /** Sajt izmišljene trke zavisi samo od njene oznake; trke članova nemaju sajt. */
  const siteOf = (e) => (e.source === "club" ? "" : PODACI.sajtovi[Number(e.id.slice(1)) % PODACI.sajtovi.length]);
  const styleOf = (e) => SOURCE[e.source === "club" ? "club" : { "trka.rs": "trka", "runtrace.net": "runtrace" }[siteOf(e)] ?? "other"];
  const otherSite = (e) => (styleOf(e) === SOURCE.other ? siteOf(e) : "");
  const siteLinks = (label, sites) => `<p>${label}: ${sites.map(([name, url]) => `<a href="${url}" target="_blank" rel="noopener noreferrer" class="underline">${name}</a>`).join(", ")}</p>`;
  const legend = (cls) => `<ul class="flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600 ${cls}">${Object.values(SOURCE).map((s) => `<li class="flex items-center gap-1.5"><span class="h-2 w-2 rounded-full ${s.dot}"></span>${s.legend}</li>`).join("")}</ul>`;

  function viewCalendar() {
    const now = today(), month = ui.month ?? now.slice(0, 7), days = monthDays(month);
    const sorted = state.events.filter((e) => !ui.source || (ui.source === "club" ? e.source === "club" : siteOf(e) === ui.source)).sort((a, b) => a.date.localeCompare(b.date) || a.name.localeCompare(b.name, "sr"));
    const on = (d) => sorted.filter((e) => e.date === d);
    const inMonth = sorted.filter((e) => e.date.startsWith(month));
    const nav = "rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-brand cursor-pointer max-sm:flex max-sm:h-11 max-sm:w-11 max-sm:items-center max-sm:justify-center max-sm:text-xl";
    const card = (e) => {
      const body = `<span class="line-clamp-3 break-words">${esc(e.name)}</span>`;
      const cls = `block w-full rounded border-l-2 px-1 py-0.5 text-left text-brand ${styleOf(e).card}`;
      const title = esc([e.name, e.distances.map((d) => `${km(d)} km`).join(", "), otherSite(e)].filter(Boolean).join(" · "));
      return `<li class="text-xs leading-tight">${e.date <= now ? `<button type="button" data-act="pick" data-id="${e.id}" title="${title}" class="${cls} cursor-pointer">${body}</button>` : `<div title="${title}" class="${cls}">${body}</div>`}</li>`;
    };
    const row = (e) => {
      const inner = `<span class="h-2.5 w-2.5 shrink-0 rounded-full ${styleOf(e).dot}"></span><span class="min-w-0 flex-1"><span class="block break-words font-medium">${esc(e.name)}</span><span class="block text-slate-500">${esc([e.location, e.distances.map((d) => `${km(d)} km`).join(", "), otherSite(e)].filter(Boolean).join(" · "))}</span>${e.date <= now ? `<span class="mt-1 block font-medium text-accent">Upiši rezultat</span>` : ""}</span>${e.date <= now ? `<span aria-hidden="true" class="shrink-0 text-lg text-slate-400">›</span>` : ""}`;
      const cls = "flex w-full items-center gap-3 px-4 py-3 text-left text-sm";
      return `<li>${e.date <= now ? `<button type="button" data-act="pick" data-id="${e.id}" class="${cls} cursor-pointer">${inner}</button>` : `<div class="${cls}">${inner}</div>`}</li>`;
    };
    const chosen = days.includes(ui.day) ? ui.day : null;
    const groups = new Map();
    for (const e of chosen ? on(chosen) : inMonth) groups.set(e.date, [...(groups.get(e.date) ?? []), e]);
    const weekdays = WEEKDAYS.map((n) => `<div class="py-2">${n}</div>`).join("");
    const mobile = `<div class="sm:hidden"><div class="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"><div class="grid grid-cols-7 border-b border-slate-200 text-center text-xs font-medium text-slate-500">${weekdays}</div><div class="grid grid-cols-7 gap-px bg-slate-200">${days.map((d) => {
      const list = on(d), inside = d.startsWith(month);
      const circle = d === chosen ? "bg-brand font-semibold text-white" : d === now ? "bg-accent font-semibold text-white" : list.length ? "font-semibold" : "";
      return `<button type="button" data-act="day" data-day="${d}" ${list.length ? "" : "disabled"} aria-pressed="${d === chosen}" aria-label="${dayTitle(d)}, trka: ${list.length}" class="flex h-12 min-w-0 flex-col items-center gap-1 pt-1 text-sm enabled:cursor-pointer ${d === chosen ? "bg-slate-100" : inside ? "bg-white" : "bg-slate-50"} ${inside ? "" : "text-slate-400"}"><span class="flex h-6 w-6 items-center justify-center rounded-full ${circle}">${Number(d.slice(8))}</span><span class="flex h-2 items-center gap-0.5">${list.slice(0, 3).map((e) => `<span class="h-1.5 w-1.5 rounded-full ${styleOf(e).dot}"></span>`).join("")}${list.length > 3 ? `<span class="text-[10px] leading-none text-slate-500">+${list.length - 3}</span>` : ""}</span></button>`;
    }).join("")}</div></div><div class="mt-3">${legend("flex")}</div>
      ${groups.size === 0 ? `<p class="mt-4 text-center text-sm text-slate-500">U ovom mesecu nema trka.</p>` : ""}
      ${[...groups].map(([d, list]) => `<section class="mt-4"><div class="mb-2 flex items-center justify-between gap-3"><h3 class="text-sm font-semibold text-brand">${dayTitle(d)}</h3>${chosen ? `<button type="button" data-act="day" data-day="${chosen}" class="h-9 shrink-0 cursor-pointer rounded-lg border border-slate-300 bg-white px-3 text-sm font-medium text-brand">Ceo mesec</button>` : ""}</div><ul class="${listCls} overflow-hidden">${list.map(row).join("")}</ul></section>`).join("")}</div>`;
    const desktop = `<div class="hidden overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm sm:block"><div class="grid grid-cols-7 border-b border-slate-200 text-center text-xs font-medium text-slate-500">${weekdays}</div><div class="grid grid-cols-7 gap-px bg-slate-200">${days.map((d) => `<div class="min-h-28 min-w-0 p-1 text-sm ${d.startsWith(month) ? "bg-white" : "bg-slate-50 text-slate-400"}"><span class="${d === now ? "inline-flex h-6 w-6 items-center justify-center rounded-full bg-accent font-semibold text-white" : "inline-block px-1"}">${Number(d.slice(8))}</span><ul class="mt-1 space-y-1">${on(d).map(card).join("")}</ul></div>`).join("")}</div></div>${legend("mt-4 hidden sm:flex")}`;
    return header("kalendar") + page(`<div class="mb-6 flex flex-wrap items-center justify-between gap-3"><h1 class="text-2xl font-bold text-brand">Kalendar trka</h1><a href="#nova-trka" class="${accentBtn}">+ Nova trka</a></div>
      <label class="mb-4 flex items-center gap-2 text-sm font-medium text-slate-700">Izvor<select name="izvor" class="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-base font-normal outline-none focus:border-brand focus:ring-2 focus:ring-brand/20 sm:flex-none sm:text-sm">${[["", "Svi izvori"], ...PODACI.sajtovi.map((s) => [s, s]), ["club", "Dodali članovi"]].map(([v, l]) => `<option value="${v}" ${ui.source === v ? "selected" : ""}>${l}</option>`).join("")}</select></label>
      <div class="mb-3 flex items-center justify-between gap-2"><button type="button" data-act="month" data-month="${shiftMonth(month, -1)}" aria-label="Prethodni mesec" class="${nav}">‹</button><div class="flex items-center gap-3"><h2 class="text-lg font-semibold text-brand">${monthTitle(month)}</h2>${month !== now.slice(0, 7) ? `<button type="button" data-act="month" data-month="${now.slice(0, 7)}" class="cursor-pointer text-sm text-accent hover:underline">Danas</button>` : ""}</div><button type="button" data-act="month" data-month="${shiftMonth(month, 1)}" aria-label="Sledeći mesec" class="${nav}">›</button></div>
      ${mobile}${desktop}<div class="mt-4 space-y-2 text-xs text-slate-500">${siteLinks("Izvori", PODACI.sajtovi.map((s) => [s, `https://${s}`]))}${siteLinks("Još kalendara (otvaraju se na svom sajtu)", LINKED)}</div>`);
  }

  function viewNewRace() {
    const v = ui.form?.values ?? { distances: [""] }, e = ui.form?.errors ?? {};
    const input = (name, type, extra = "") => `<input id="${name}" name="${name}" type="${type}" value="${esc(v[name])}" ${extra} aria-invalid="${!!e[name]}" class="${inputCls}">`;
    const rows = v.distances.map((d, i) => `<div class="flex items-center gap-2 sm:col-span-2"><input name="distance" inputmode="decimal" value="${esc(d)}" placeholder="npr. 21,1" aria-label="Distanca ${i + 1}" class="${inputCls} max-w-40"><span class="text-sm text-slate-500">km</span></div>`).join("");
    return header("kalendar") + page(`${back("kalendar", "Nazad na kalendar")}<h1 class="mb-2 mt-2 text-2xl font-bold text-brand">Nova trka u kalendaru</h1><p class="mb-6 text-sm text-slate-600">Dodaj trku samo ako je nema u kalendaru. Videće je i moći da koriste svi članovi kluba.</p>
      <form data-form="race" novalidate class="space-y-8">${formMessage(ui.form?.message)}
        ${section("Trka", field("Naziv trke", "name", input("name", "text", 'maxlength="120"'), e.name, true, true) + field("Datum održavanja", "date", input("date", "date"), e.date, true) + field("Mesto", "location", input("location", "text", 'maxlength="80"'), e.location))}
        ${section("Distance", `${rows}${e.distance ? `<p class="text-xs text-red-600 sm:col-span-2">${e.distance}</p>` : ""}<button type="button" data-act="more-distance" class="w-fit cursor-pointer text-sm font-medium text-brand hover:underline">+ Još jedna distanca</button>`)}
        <div class="flex justify-end"><button type="submit" class="${submitCls}">Dodaj trku u kalendar</button></div></form>`);
  }

  /* ---------- tabela uspeha ---------- */
  /** Takmičari i rezultati koji prolaze filtere; bez datuma se gleda tekuća godina. */
  function filtered() {
    const { gender, from, to } = filters, dated = !!(from || to), year = today().slice(0, 4);
    const inPeriod = (r) => (dated ? (!from || r.date >= from) && (!to || r.date <= to) : r.date.startsWith(year));
    const members = state.members.filter((m) => hasProfile(m) && (!gender || m.gender === gender));
    return { members, dated, inPeriod };
  }

  /** Naslov i filteri, isti za pojedinačni i grupni pregled. */
  function standingsTop(subtitle) {
    const { gender, from, to } = filters, dated = !!(from || to), year = today().slice(0, 4);
    const range = from && to ? `${fmtDay(from)} – ${fmtDay(to)}` : from ? `od ${fmtDay(from)}` : to ? `do ${fmtDay(to)}` : `${year}.`;
    const summary = `${gender ? GENDERS[gender] : "Svi polovi"}, ${range}`;
    const label = "min-w-0 text-sm font-medium text-slate-700";
    return `<h1 class="text-2xl font-bold text-brand">Tabela uspeha</h1>
      <p class="mb-4 mt-1 text-sm text-slate-500">${subtitle}</p>
      <div class="mb-4 sm:mb-6"><button type="button" data-act="filters" aria-expanded="${ui.filtersOpen}" class="flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-left text-sm shadow-sm sm:hidden"><span class="min-w-0"><span class="font-semibold text-brand">Filteri</span><span class="text-slate-500"> · ${summary}</span></span><span aria-hidden="true" class="text-brand">${ui.filtersOpen ? "▴" : "▾"}</span></button>
      <div class="${ui.filtersOpen ? "max-sm:mt-2" : "max-sm:hidden"}"><form data-form="filters" class="grid grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-[1fr_1fr_1fr_auto]">
        <label class="${label} col-span-2 sm:col-span-1">Pol<select name="gender" class="${inputCls} mt-1 font-normal"><option value="">Svi polovi</option>${Object.entries(GENDERS).map(([k, l]) => `<option value="${k}" ${gender === k ? "selected" : ""}>${l}</option>`).join("")}</select></label>
        <label class="${label}">Trke od datuma<input type="date" name="from" value="${from}" class="${inputCls} mt-1 font-normal"></label>
        <label class="${label}">Do datuma<input type="date" name="to" value="${to}" class="${inputCls} mt-1 font-normal"></label>
        <div class="col-span-2 flex items-end gap-4 sm:col-span-1"><button type="submit" class="cursor-pointer rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white">Primeni</button>${gender || dated ? `<button type="button" data-act="clear-filters" class="cursor-pointer whitespace-nowrap py-2 text-sm text-brand hover:underline">Skini filtere</button>` : ""}</div></form></div></div>`;
  }

  function viewStandings() {
    const { members, dated, inPeriod } = filtered();
    const rows = members.map((m) => ({ m, s: summarize(state.results.filter((r) => r.memberId === m.id && inPeriod(r))) })).filter((x) => !dated || x.s.races > 0);
    const value = { races: (x) => x.s.races, km: (x) => x.s.km, total: (x) => x.s.podiums.total, gold: (x) => x.s.podiums.gold, silver: (x) => x.s.podiums.silver, bronze: (x) => x.s.podiums.bronze };
    const byName = (a, b) => `${a.m.firstName} ${a.m.lastName}`.localeCompare(`${b.m.firstName} ${b.m.lastName}`, "sr-Latn");
    const fallback = (a, b) => { for (const k of ["km", "total", "gold", "silver", "bronze"]) { const d = value[k](b) - value[k](a); if (d) return d; } return byName(a, b); };
    const { key, dir } = ui.sort;
    rows.sort((a, b) => { const asc = key === "name" ? byName(a, b) : value[key](a) - value[key](b); return (dir === "asc" ? asc : -asc) || fallback(a, b); });
    const cell = "px-1 py-3 max-[359px]:px-0.5 sm:px-3", shade = "bg-slate-900/5", num = `${cell} text-right tabular-nums`;
    const sub = "px-1 pt-1 pb-3 text-right text-[11px] max-[359px]:px-0.5 sm:px-3 sm:text-xs";
    const head = (by, label, cls, span = "") => `<th ${span} class="${cls}"><button type="button" data-act="sort" data-key="${by}" class="relative -mx-0.5 -my-2 cursor-pointer px-0.5 py-2 ${key === by ? "font-bold text-brand" : "font-medium"}">${label}${key === by ? `<span aria-hidden="true" class="absolute left-1/2 top-[calc(100%-0.5rem)] -translate-x-1/2 text-[8px] leading-tight">${dir === "asc" ? "▲" : "▼"}</span>` : ""}</button></th>`;
    const body = rows.map(({ m, s }, i) => {
      const own = m.id === state.userId, open = ui.open.has(m.id), parts = m.lastName.split(/(?<=[- ])/), last = parts.pop(), p = s.podiums;
      return `<tr class="${own ? "bg-orange-50" : ""}"><td class="${cell} text-slate-400">${i + 1}</td><td class="${cell}"><div class="flex items-center gap-3"><span class="hidden h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-200 font-semibold text-brand sm:flex">${esc(m.firstName[0])}</span><div><p class="font-medium">${esc(m.firstName)} ${esc(parts.join(""))}<span class="whitespace-nowrap">${esc(last)}<span role="img" aria-label="${GENDERS[m.gender]}" title="${GENDERS[m.gender]}" class="ml-1.5 inline-block h-2.5 w-2.5 rounded-full align-middle ${m.gender === "M" ? "bg-blue-500" : "bg-pink-400"}"></span></span></p>${p.total ? `<button type="button" data-act="row" data-id="${m.id}" aria-expanded="${open}" class="cursor-pointer whitespace-nowrap py-1 text-xs font-medium text-brand underline underline-offset-2">${open ? "Sakrij ▴" : "Detaljnije ▾"}</button>` : ""}</div></div></td><td class="${num} ${shade}">${s.races}</td><td class="${num} font-semibold">${km(s.km)}</td><td class="${num} ${shade} font-semibold">${p.total}</td><td class="${num}">${p.gold}</td><td class="${num} ${shade}">${p.silver}</td><td class="${num}">${p.bronze}</td></tr>${open ? `<tr><td colspan="8" class="bg-slate-50 px-3 py-3 sm:px-4"><div class="max-w-md">${podiumTable(s)}</div></td></tr>` : ""}`;
    }).join("");
    return header("tabela") + page(`${standingsTop("Pojedinačni: rezultati po takmičaru.")}
      ${rows.length === 0 ? `<p class="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-10 text-center text-sm text-slate-500">Nema takmičara za izabrane filtere.</p>` : `<div class="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm"><table class="w-full text-xs min-[360px]:text-[13px] sm:text-sm"><thead class="border-b border-slate-200 text-left text-slate-500"><tr><th rowspan="2" class="${cell} font-medium">#</th>${head("name", "Takmičar", cell, 'rowspan="2"')}${head("races", "Trke", `${cell} ${shade} text-right`, 'rowspan="2"')}${head("km", "Km", `${cell} text-right`, 'rowspan="2"')}<th colspan="4" class="px-1 pt-3 text-center font-medium sm:px-3">Postolja</th></tr><tr>${head("total", "Ukupno", `${sub} ${shade}`)}${head("gold", "🥇", sub)}${head("silver", "🥈", `${sub} ${shade}`)}${head("bronze", "🥉", sub)}</tr></thead><tbody class="divide-y divide-slate-100">${body}</tbody></table></div>`}`);
  }

  function viewGroupStandings() {
    const { members, inPeriod } = filtered(), ids = new Set(members.map((m) => m.id));
    const list = state.results.filter((r) => ids.has(r.memberId) && inPeriod(r));
    const s = summarize(list), competitors = new Set(list.map((r) => r.memberId)).size;
    const stat = (label, value, span = "") => `<div class="${cardCls} flex flex-col ${span}"><p class="text-sm text-slate-500">${label}</p><p class="mt-auto pt-1 text-3xl font-bold tabular-nums text-brand">${value}</p></div>`;
    const body = list.length === 0
      ? `<p class="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-10 text-center text-sm text-slate-500">Nema rezultata za izabrane filtere.</p>`
      : `<div class="grid grid-cols-2 gap-3 sm:grid-cols-3">${stat("Takmičara", competitors)}${stat("Istrčane trke", s.races)}${stat("Kilometri", km(s.km), "col-span-2 sm:col-span-1")}</div>${podiumSection(s)}`;
    return header("tabela") + page(`${standingsTop("Grupni: zbir rezultata svih takmičara koji prolaze filtere.")}
      ${body}`);
  }

  /* ---------- iscrtavanje ---------- */
  const app = document.getElementById("app");
  function render() {
    const route = location.hash.slice(1);
    const user = me();
    let view;
    if (!user) view = viewLogin();
    else if (!hasProfile(user)) view = viewOnboarding();
    else {
      const views = { kalendar: viewCalendar, tabela: viewStandings, "tabela-grupno": viewGroupStandings, "dodaj-trku": viewAddResult, rezultat: viewEditResult, "nova-trka": viewNewRace, "izmeni-podatke": viewProfile };
      view = (views[route] ?? viewHome)();
    }
    const note = canStore ? "Demo sa probnim podacima. Sve što upišeš ostaje samo u ovom pregledaču." : "Demo sa probnim podacima. Pregledač ne dozvoljava čuvanje, pa upisano traje dok je strana otvorena.";
    app.innerHTML = view + (user ? `<footer class="mx-auto max-w-3xl px-4 pb-8 text-center text-xs text-slate-600">${note}</footer>` : "");
  }

  /* ---------- radnje ---------- */
  const actions = {
    menu: () => { ui.menu = !ui.menu; ui.resetAsk = false; render(); },
    "reset-ask": () => { ui.resetAsk = true; render(); },
    "reset-no": () => { ui.resetAsk = false; render(); },
    "reset-yes": () => { state = seed(); save(); filters.gender = filters.from = filters.to = ""; go("pocetna"); },
    logout: () => { state.userId = null; save(); go("prijava"); },
    login: () => { state.userId = PODACI.prijavljen; save(); go("pocetna"); },
    "login-new": () => { const id = newId("m"); state.members.push({ id, firstName: "", lastName: "", gender: "", dob: "", phone: "", city: "", address: "" }); state.userId = id; save(); go("pocetna"); },
    podium: () => { ui.podium = !ui.podium; render(); },
    "standings-menu": () => { ui.standingsMenu = !ui.standingsMenu; render(); },
    "standings-go": (t) => go(t.dataset.route),
    year: (t) => { ui.year = t.dataset.year; ui.confirm = null; render(); },
    "add-result": () => go("dodaj-trku"),
    pick: (t) => go("dodaj-trku", { eventId: t.dataset.id }),
    "edit-result": (t) => go("rezultat", { resultId: t.dataset.id }),
    "delete-ask": (t) => { ui.confirm = t.dataset.id; render(); },
    "delete-no": () => { ui.confirm = null; render(); },
    "delete-yes": (t, e) => { if (e.detail > 1) return; state.results = state.results.filter((r) => !(r.id === t.dataset.id && r.memberId === state.userId)); ui.confirm = null; save(); render(); },
    month: (t) => { ui.month = t.dataset.month; ui.day = null; render(); },
    day: (t) => { ui.day = ui.day === t.dataset.day ? null : t.dataset.day; render(); },
    "more-distance": (t) => { const values = readRace(t.closest("form")); if (values.distances.length < MAX_DISTANCES) values.distances.push(""); ui.form = { ...(ui.form ?? {}), values }; render(); },
    sort: (t) => { const key = t.dataset.key; ui.sort = ui.sort.key === key ? { key, dir: ui.sort.dir === "asc" ? "desc" : "asc" } : { key, dir: key === "name" ? "asc" : "desc" }; render(); },
    row: (t) => { const id = t.dataset.id; ui.open.has(id) ? ui.open.delete(id) : ui.open.add(id); render(); },
    filters: () => { ui.filtersOpen = !ui.filtersOpen; render(); },
    "clear-filters": () => { filters.gender = filters.from = filters.to = ""; ui.filtersOpen = false; ui.open.clear(); render(); },
  };

  document.addEventListener("click", (event) => {
    const target = event.target.closest("[data-act]");
    // Klik sa strane zatvara podmeni i detalje postolja.
    let closed = false;
    if (ui.menu && !event.target.closest('[data-keep="menu"]')) { ui.menu = false; closed = true; }
    if (ui.standingsMenu && !event.target.closest('[data-keep="standings"]')) { ui.standingsMenu = false; closed = true; }
    if (target && actions[target.dataset.act]) actions[target.dataset.act](target, event);
    else if (closed) render();
  });

  const values = (form) => Object.fromEntries(new FormData(form).entries());
  const readRace = (form) => ({ ...values(form), distances: new FormData(form).getAll("distance").map(String) });

  function parseResult(v) {
    const errors = {};
    const part = (name, max) => { const t = (v[name] ?? "").trim(); if (t !== "" && (!/^\d{1,3}$/.test(t) || Number(t) > max)) errors.time = "Sati idu od 0 do 999, a minuti i sekunde od 0 do 59."; return Number(t) || 0; };
    const seconds = part("hours", 999) * 3600 + part("minutes", 59) * 60 + part("seconds", 59);
    if (!errors.time && seconds === 0) errors.time = "Upiši vreme za koje je trka istrčana.";
    const place = (n) => (v[n] ? Number(v[n]) : null);
    return { errors, data: { time: seconds, place: place("place"), agePlace: place("agePlace"), teamPlace: place("teamPlace") } };
  }

  function fail(v, errors, message = "Proveri označena polja.") {
    ui.form = { values: v, errors, message };
    render();
    window.scrollTo(0, 0);
  }

  const submits = {
    member: (form) => {
      const v = values(form), errors = {};
      for (const k of Object.keys(v)) v[k] = v[k].trim();
      if (!v.firstName) errors.firstName = "Unesi ime.";
      if (!v.lastName) errors.lastName = "Unesi prezime.";
      if (!v.dob || v.dob > today()) errors.dob = "Unesi datum rođenja.";
      if (!v.gender) errors.gender = "Izaberi pol.";
      if (!/^\+?[\d\s/()-]{6,20}$/.test(v.phone) || !/\d{3}/.test(v.phone.replace(/\D/g, ""))) errors.phone = "Unesi ispravan broj telefona (npr. +381 64 123 4567).";
      if (!v.city) errors.city = "Unesi grad.";
      if (Object.keys(errors).length) return fail(v, errors);
      Object.assign(me(), v);
      save();
      go("pocetna");
    },
    add: (form) => {
      const event = eventById(ui.eventId), v = values(form), { errors, data } = parseResult(v);
      let distance = null;
      if (v.race === "other" && event.source === "club") {
        const parsed = parseKm(v.distanceKm);
        if (parsed.error) errors.distanceKm = parsed.error;
        else {
          const listed = event.distances.find((d) => sameLength(d, parsed.value));
          if (listed) errors.distanceKm = `Trka već ima distancu ${km(listed)} km, izaberi je na spisku.`;
          else if (event.distances.length >= MAX_DISTANCES) errors.distanceKm = `Trka može imati najviše ${MAX_DISTANCES} distanci.`;
          else distance = parsed.value;
        }
      } else {
        distance = event.distances.find((d) => String(d) === v.race) ?? null;
        if (distance === null) errors.race = "Izaberi distancu.";
      }
      if (Object.keys(errors).length) return fail(v, errors);
      const duplicate = state.results.find((r) => r.memberId === state.userId && sameLength(r.km, distance) && (r.eventId === event.id || (r.date === event.date && normalize(r.name) === normalize(event.name))));
      if (duplicate) return fail(v, {}, `Ova trka je već među tvojim rezultatima. Možeš je izmeniti na početnoj, pod ${duplicate.date.slice(0, 4)}. godinom.`);
      if (!event.distances.includes(distance)) event.distances = [...event.distances, distance].sort((a, b) => b - a);
      state.results.push({ id: newId("r"), memberId: state.userId, eventId: event.id, name: event.name, date: event.date, km: distance, ...data });
      save();
      go("pocetna", { year: event.date.slice(0, 4) });
    },
    edit: (form) => {
      const r = state.results.find((x) => x.id === ui.resultId && x.memberId === state.userId), v = values(form), { errors, data } = parseResult(v);
      if (Object.keys(errors).length) return fail(v, errors);
      Object.assign(r, data);
      save();
      go("pocetna", { year: r.date.slice(0, 4) });
    },
    race: (form) => {
      const v = readRace(form), errors = {};
      const name = (v.name ?? "").trim(), location = (v.location ?? "").trim();
      if (name.length < 3) errors.name = "Upiši naziv trke (najmanje 3 znaka).";
      if (!v.date || v.date < "2000-01-01" || v.date > "2100-12-31") errors.date = "Izaberi datum održavanja.";
      const typed = v.distances.map((d) => d.trim()).filter(Boolean).map(parseKm);
      const distances = typed.filter((p) => p.value).map((p) => p.value);
      if (typed.length === 0) errors.distance = "Upiši bar jednu distancu.";
      else if (typed.some((p) => p.error)) errors.distance = typed.find((p) => p.error).error;
      else if (new Set(distances).size < distances.length) errors.distance = "Ista distanca je upisana dva puta.";
      if (Object.keys(errors).length) return fail(v, errors);
      let event = state.events.find((e) => e.date === v.date && normalize(e.name) === normalize(name));
      if (event && event.source !== "club") return fail(v, {}, "Ta trka je već u kalendaru.");
      if (event) event.distances = [...new Set([...event.distances, ...distances])].sort((a, b) => b - a);
      else { event = { id: newId("e"), name, location, date: v.date, source: "club", distances: distances.sort((a, b) => b - a) }; state.events.push(event); }
      save();
      if (v.date <= today()) go("dodaj-trku", { eventId: event.id });
      else go("kalendar", { month: v.date.slice(0, 7) });
    },
    filters: (form) => {
      const v = values(form);
      let { gender, from, to } = v;
      if (from && to && from > to) [from, to] = [to, from];
      Object.assign(filters, { gender, from, to });
      ui.filtersOpen = false;
      ui.open.clear();
      render();
    },
  };

  document.addEventListener("submit", (event) => {
    event.preventDefault();
    const handler = submits[event.target.dataset.form];
    if (handler) handler(event.target);
  });

  document.addEventListener("input", (event) => {
    const t = event.target;
    if (t.id === "search") { ui.query = t.value; document.getElementById("picker").innerHTML = pickerList(); }
    if (t.dataset.max) {
      if (/^\d*$/.test(t.value) && Number(t.value) <= Number(t.dataset.max)) t.dataset.last = t.value;
      else t.value = t.dataset.last ?? t.defaultValue;
    }
  });

  document.addEventListener("change", (event) => {
    if (event.target.name === "izvor") { ui.source = event.target.value; ui.day = null; render(); return; }
    if (event.target.name === "race") { const box = document.getElementById("other-km"); if (box) box.hidden = event.target.value !== "other"; }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && (ui.menu || ui.standingsMenu)) { ui.menu = ui.standingsMenu = false; render(); }
  });

  render();
})();
