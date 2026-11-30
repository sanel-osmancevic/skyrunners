// Podaci o klubu za javnu stranu (src/app/page.tsx). Prazna polja i prazni spiskovi se ne prikazuju.

import northstorm from "@/assets/trke/northstorm-logo.png";
import ranchstorm from "@/assets/trke/ranchstorm-logo.png";
import sandstorm from "@/assets/trke/sandstorm-logo.png";
import substorm from "@/assets/trke/substorm-logo.png";

const NORTHSTORM = "https://www.instagram.com/northstorm_ocr";

export const KLUB = {
  naziv: "SPARTAK SKYRUNNERS",
  vrsta: "Sportsko udruženje",
  /** Godina sa klupskog grba. */
  osnovan: 2022,
  mesto: "Subotica",
  slogan: "Više od sporta",
  /** Rečenica ispod slogana, na vrhu strane. */
  uvod: "Sportisti, rekreativci i ljubitelji aktivnog načina života iz Subotice.",
  /** Tekst „O klubu”, po jedan pasus. */
  opis: [
    "Spartak Skyrunners je sportsko udruženje iz Subotice koje okuplja više od 120 sportista, rekreativaca i ljubitelja aktivnog načina života.",
  ],
  /** Velike brojke ispod teksta „O klubu”. */
  brojke: [
    { vrednost: "120+", opis: "sportista i rekreativaca" },
    { vrednost: "4", opis: "trke koje organizujemo" },
    { vrednost: "2022.", opis: "godina osnivanja" },
  ],
  takmicenja: {
    uvod: "Naši članovi učestvuju na OCR trkama, trail i uličnim trkama, maratonima, triatlonima i drugim sportskim takmičenjima širom Srbije i sveta.",
    vrste: ["OCR trke", "Trail", "Ulične trke", "Maratoni", "Triatlon", "Druga takmičenja"],
  },
  /** Projekti kluba; `dugme` je natpis na linku, a `boja` boja sa logotipa projekta. */
  projekti: [
    {
      naziv: "Northstorm, Substorm, Ranchstorm i Sandstorm",
      opis: "Pored brojnih sportskih uspeha, ponosni smo i na organizaciju ovih trka, kroz koje promovišemo sport, zajedništvo, boravak u prirodi i pomeranje sopstvenih granica.",
      link: NORTHSTORM,
      dugme: "Northstorm na Instagramu",
      boja: "#0f7261",
    },
    {
      naziv: "Dogovori se",
      opis: "Trke iz cele regije, klubovi i prevoz na jednom mestu, za lakši dogovor sa ekipom.",
      link: "https://dogovori.se/",
      dugme: "Otvori dogovori.se",
      boja: "#ff5a1f",
    },
  ],
  misija:
    "Naša misija je da uz druženje i pozitivnu energiju podstaknemo ljude svih uzrasta da budu aktivni, prihvate izazove i postanu najbolja verzija sebe. Spajaju nas treninzi, putovanja i bodrenje na stazi, a ekipa ostaje zajedno i posle cilja.",
  /**
   * Trke koje klub organizuje, po datumu (termini sa profila northstorm_ocr). Logotipi su izdvojeni sa
   * postera tih trka, a `boja` je boja tačke na posteru.
   */
  trke: [
    {
      naziv: "Ranchstorm",
      datum: "2027-03-06",
      mesto: "Ergela Kelebija",
      opis: "OCR trka kroz ergelu Kelebija. Premium event, mesta ograničena na 250 takmičara.",
      logo: ranchstorm,
      boja: "#fed102",
      link: NORTHSTORM,
    },
    {
      naziv: "Sandstorm",
      datum: "2027-04-03",
      mesto: "Subotička peščara",
      opis: "Trail trka kroz Subotičku peščaru: 5, 10 i 20 km.",
      logo: sandstorm,
      boja: "#e6b98f",
      link: NORTHSTORM,
    },
    {
      naziv: "Substorm",
      datum: "2027-05-22",
      mesto: "Subotica",
      opis: "Noćna OCR trka kroz centar Subotice.",
      logo: substorm,
      boja: "#f61c1b",
      link: NORTHSTORM,
    },
    {
      naziv: "North5torm",
      datum: "2027-09-25",
      mesto: "Palićko jezero",
      opis: "5 godina sa vama. OCR trka oko Palićkog jezera.",
      logo: northstorm,
      boja: "#01eccd",
      link: NORTHSTORM,
    },
  ],
  poruka: { naslov: "Nismo samo klub.", tekst: "Mi smo zajednica koja zajedno pomera granice." },
  /** Npr. { dan: "Utorak", vreme: "18:00", mesto: "Palić, kod Velikog parka" }. */
  treninzi: [] as { dan: string; vreme: string; mesto: string }[],
  kontakt: {
    email: "skyrunnerssu@gmail.com",
    telefon: "",
    /** Cele adrese profila, npr. "https://www.instagram.com/..." */
    instagram: "https://www.instagram.com/skyrunners_subotica",
    facebook: "",
  },
};
