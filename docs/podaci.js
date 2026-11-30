// Probni podaci za demo. Menjaj slobodno; posle izmene povećaj `verzija`, da pregledač učita nove podatke.
// Rezultate i datume trka pravi app.js iz ovih spiskova, u odnosu na današnji dan.
const PODACI = {
  verzija: 1,
  /** Oznaka člana koji je prijavljen u demou. */
  prijavljen: "me",
  // [oznaka, ime, prezime, pol ("M" ili "Z"), koliko često trči (0–1), brzina i izgledi za postolje (0–1)]
  clanovi: [
    ["me", "Marko", "Primer", "M", 0.62, 0.5],
    ["m2", "Jelena", "Marić", "Z", 0.7, 0.8],
    ["m3", "Nikola", "Ilić", "M", 0.8, 0.9],
    ["m4", "Ana", "Kovač", "Z", 0.45, 0.4],
    ["m5", "Stefan", "Lazić", "M", 0.55, 0.65],
    ["m6", "Milica", "Rudić", "Z", 0.35, 0.3],
    ["m7", "Dragan", "Savić", "M", 0.5, 0.2],
    ["m8", "Teodora", "Vuk", "Z", 0.25, 0.55],
  ],
  // Sajtovi sa kojih prava aplikacija preuzima trke; u demou se izmišljenim trkama dodeljuju redom.
  sajtovi: ["trka.rs", "runtrace.net", "trkesrbija.rs", "mountain-race.rs", "ocrbalkan.com", "trcanjecrnagora.com", "prijave.run", "utrka.com"],
  // [naziv trke, mesto, distance u kilometrima]
  trke: [
    ["Trka oko jezera", "Palić", [5, 10]],
    ["Jesenji kros", "Subotica", [8]],
    ["Noćna desetka", "Subotica", [10]],
    ["Planinski izazov", "Fruška gora", [12, 25]],
    ["Salašarski polumaraton", "Čantavir", [21.1, 10]],
    ["Zimski trail", "Vršac", [15, 30]],
    ["Prolećna trka", "Sombor", [5, 10, 21.1]],
    ["Letnji uspon", "Tara", [18]],
    ["Gradska petica", "Kikinda", [5]],
    ["Šumska staza", "Deliblato", [11, 23]],
    ["Maraton ravnice", "Zrenjanin", [42.2, 21.1]],
    ["Vinogradarski trail", "Hajdukovo", [9, 17]],
    ["Trka kraj reke", "Senta", [7, 14]],
    ["Brdska trka", "Rudnik", [22]],
    ["Trka pet salaša", "Bačka Topola", [5, 15]],
  ],
};
