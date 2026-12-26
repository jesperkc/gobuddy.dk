import cyclistsImg from "@/assets/landing/hero-cyclists.webp";
import hikersImg from "@/assets/landing/hikers.webp";
import festivalImg from "@/assets/landing/concert-hands.webp";
import stadiumImg from "@/assets/landing/stadium.webp";

/** A piece of text, or a link inside a paragraph. `to: "signup"` is the site's own sign-up flow. */
export type Inline = string | { text: string; href: string } | { text: string; to: "signup" };

export type Block =
  | { type: "p"; text: Inline[] }
  | { type: "h2"; text: string }
  /** Rows linking to official events. `slug` is the event's address under /activities. */
  | { type: "events"; items: { slug: string; title: string; when: string }[] }
  | { type: "ul" | "ol"; items: { lead?: string; text: Inline[] }[] };

export interface Article {
  slug: string;
  title: string;
  /** Shown in the list and used as the page's meta description. */
  summary: string;
  /** ISO date */
  published: string;
  image: { src: string; alt: string };
  body: Block[];
}

const p = (...text: Inline[]): Block => ({ type: "p", text });
const h2 = (text: string): Block => ({ type: "h2", text });
const gobuddy: Inline = { text: "GoBuddy", to: "signup" };

/** Newest first. Add new slugs to public/sitemap.xml too. */
const ALL_ARTICLES: Article[] = [
  {
    slug: "nytaarsforsaet-faa-en-ny-ven",
    title: "Nytårsforsæt 2027: Få en ny ven",
    summary: "Venskaber kræver anledninger. Her er tre ting, du kan gøre i januar.",
    published: "2026-12-25",
    image: { src: cyclistsImg, alt: "To mænd på cykeltur, der griner sammen" },
    body: [
      p("De fleste nytårsforsætter handler om at løbe mere, drikke mindre eller tabe fem kilo. Her er et andet: Få en ny ven i 2027."),
      p(
        "Det lyder måske lidt mærkeligt at skrive ned. Men mange mænd kender situationen. Arbejdet fylder, børnene har fyldt, nogen er flyttet, og pludselig er det længe siden, du sidst lavede noget med en kammerat. Der er ikke noget galt med dig. Venskaber kræver bare anledninger, og dem bliver der færre af med årene.",
      ),
      h2("Vælg en aktivitet, ikke en samtale"),
      p(
        "Du behøver ikke møde en fremmed over en kop kaffe og lede efter noget at sige. Start med noget, I kan gøre sammen: en løbetur, en time på padelbanen, en cykeltur, en kamp eller en koncert. Så har I altid noget at tale om, og stilheden gør ikke noget.",
      ),
      h2("Gør det til en fast aftale"),
      p(
        "Én god aften er en god start. Et venskab kommer af gentagelser. Aftal hver anden tirsdag, eller køb billet til den næste hjemmekamp, inden I siger farvel.",
      ),
      h2("Tre ting, du kan gøre i januar"),
      {
        type: "ol",
        items: [
          { text: ["Skriv til én, du har mistet kontakten med. En linje er nok: “Skal vi ikke ses?”"] },
          { text: ["Meld dig til noget, der mødes hver uge."] },
          { text: ["Find en på ", gobuddy, ", der har samme interesser som dig og bor i nærheden."] },
        ],
      },
      p("Det er gratis at oprette en profil. Fortæl, hvad du kan lide, og hvor du holder til. Du bestemmer selv, hvem du skriver til."),
      p("Godt nytår."),
    ],
  },
  {
    slug: "hvor-lang-tid-tager-et-venskab",
    title: "Hvor lang tid tager det at få en ny ven?",
    summary: "Længere end en enkelt aften. Sådan får I timerne sammen.",
    published: "2026-12-18",
    image: { src: hikersImg, alt: "To venner på vandretur op ad en sti" },
    body: [
      p(
        "Længere end en enkelt aften. Forskeren Jeffrey Hall fra University of Kansas har ",
        { text: "undersøgt det", href: "https://news.ku.edu/news/article/2018/03/06/study-reveals-number-hours-it-takes-make-friend" },
        " blandt voksne, der lige var flyttet, og nye studerende. Hans bud er cirka 50 timer sammen, før en bekendt bliver til en løs ven, omkring 90 timer til en ven og over 200 timer til en nær ven.",
      ),
      p("Tallene er amerikanske og skal ikke tages på minuttet. Men pointen holder: Venskab er noget, man bruger tid på."),
      h2("Derfor går det ofte i stå"),
      p(
        "Hvis I drikker en øl sammen to gange om året, går der mange år, før I når langt. Og timerne på arbejdet tæller ifølge undersøgelsen ikke nær så meget som tiden, man selv vælger at bruge sammen.",
      ),
      h2("Sådan får du timerne"),
      {
        type: "ul",
        items: [
          { lead: "Vælg noget, der tager tid.", text: ["En cykeltur eller en vandretur giver flere timer end en hurtig kaffe."] },
          { lead: "Gør det fast.", text: ["En padeltime hver uge bliver til omkring 50 timer på et år."] },
          { lead: "Tag turen med.", text: ["Køreturen til udekampen og øllen bagefter tæller også."] },
          { lead: "Sig ja til det næste.", text: ["Når en foreslår noget nyt, er det en god anledning."] },
        ],
      },
      p("Du skal ikke sidde og tælle. Find noget, du alligevel har lyst til, og find en at gøre det med. Så kommer timerne af sig selv."),
      p("På ", gobuddy, " kan du finde folk i nærheden med de samme interesser."),
    ],
  },
  {
    slug: "ingen-at-gaa-til-kamp-med",
    title: "Ingen at gå til kamp med?",
    summary: "En kamp er et af de letteste steder at lære nogen at kende.",
    published: "2026-12-11",
    image: { src: stadiumImg, alt: "Tilskuere på en tribune med røde sæder under store lysmaster" },
    body: [
      p(
        "Så er du ikke den eneste. Du har lyst til at tage på stadion eller i hallen, men kammeraten har ikke tid, eller han gider ikke håndbold. Så bliver du hjemme og ser den på skærm.",
      ),
      p(
        "Det er synd, for en kamp er en af de letteste steder at lære nogen at kende. I har to timer sammen, I ser det samme, og der er aldrig mangel på noget at snakke om. Ingen forventer lange, dybe samtaler. En kommentar til dommeren rækker langt.",
      ),
      h2("Sådan finder du en at følges med"),
      {
        type: "ol",
        items: [
          { text: ["Vælg kampen først. Fodbold, håndbold eller ishockey, stort eller lille."] },
          { text: ["Find nogen, der også vil derhen. På ", gobuddy, " kan du finde følgeskab til kampe og koncerter."] },
          { text: ["Aftal et mødested uden for, for eksempel en halv time før."] },
          { text: ["Hold det enkelt. I skal bare se en kamp."] },
        ],
      },
      h2("Bagefter"),
      p(
        "Har I haft en god aften, så sig det, og foreslå den næste kamp med det samme. Det er nemmere end at skrive tre uger senere. To eller tre kampe senere er I ikke længere fremmede.",
      ),
      h2("Er det ikke lidt akavet?"),
      p("De første fem minutter måske. Men den anden har meldt sig af samme grund som dig: Han vil gerne afsted og have nogen at dele det med."),
    ],
  },
  {
    slug: "ingen-at-tage-paa-festival-med",
    title: "Sådan møder du nye venner på festival",
    summary: "I hører den samme musik og har god tid. Sådan får du snakken i gang og holder fast bagefter.",
    published: "2026-10-01",
    image: { src: festivalImg, alt: "Publikum med armene i vejret foran en oplyst scene" },
    body: [
      p(
        "En festival er et af de letteste steder at møde nye mennesker. I er der af samme grund, der er masser af ventetid, og ingen synes, det er mærkeligt, at man siger noget til sidemanden.",
      ),
      h2("Brug ventetiden"),
      p(
        "Køen til fadøl, pausen mellem to koncerter og bordet ved madboden er gode steder at starte. Spørg, hvem de glæder sig til at høre, eller om koncerten før var noget værd. Mere skal der ikke til.",
      ),
      h2("Tag et sted med faste ansigter"),
      p(
        "Mange festivaler søger frivillige. En vagt i en bod eller ved indgangen giver nogle timer sammen med de samme mennesker og noget at være fælles om. Bor du i lejren, så hils på naboerne den første dag.",
      ),
      h2("Find en, før du tager afsted"),
      p(
        "Skal vennerne noget andet, behøver du ikke blive hjemme. På ",
        gobuddy,
        " kan du finde folk i nærheden, der går op i det samme som dig. Mød hinanden til en kop kaffe inden, og aftal et fast mødested på pladsen.",
      ),
      h2("Hold fast bagefter"),
      p(
        "Byt numre, mens I står der. Skriv et par dage efter, mens I stadig husker det, og foreslå en koncert til efteråret. Så bliver en god dag til starten på noget fast.",
      ),
      h2("Find følgeskab til sommerens festivaler"),
      {
        type: "events",
        items: [
          { slug: "jelling-musikfestival-2027-83db69", title: "Jelling Musikfestival", when: "Fra 27. maj 2027" },
          { slug: "heartland-2027-abcaf8", title: "Heartland, Egeskov Slot", when: "Fra 10. juni 2027" },
          { slug: "northside-2027-453876", title: "NorthSide, Aarhus", when: "Fra 10. juni 2027" },
          { slug: "copenhell-2027-ea38d5", title: "Copenhell, København", when: "Fra 23. juni 2027" },
          { slug: "tinderbox-2027-c72a87", title: "Tinderbox, Odense", when: "Fra 24. juni 2027" },
          { slug: "roskilde-festival-2027-f4cbb7", title: "Roskilde Festival", when: "Fra 26. juni 2027" },
          { slug: "nibe-festival-2027-f89a6b", title: "Nibe Festival", when: "Fra 30. juni 2027" },
          { slug: "smukfest-2027-e7ef70", title: "Smukfest, Skanderborg", when: "Fra 1. august 2027" },
          { slug: "toender-festival-2027-16d5cb", title: "Tønder Festival", when: "Fra 25. august 2027" },
        ],
      },
    ],
  },
];

/** An article appears on its publication date, Danish time. Until then it is in the code but not on the site. */
const today = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Copenhagen" });
export const ARTICLES = ALL_ARTICLES.filter((article) => article.published <= today);

export const formatArticleDate = (iso: string) =>
  new Date(`${iso}T12:00:00`).toLocaleDateString("da-DK", { day: "numeric", month: "long", year: "numeric" });
