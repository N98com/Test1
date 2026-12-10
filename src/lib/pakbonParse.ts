export interface PakbonLineMatch {
  ean: string;
  aantal: number;
}

export interface PakbonArticleProduct {
  id: string;
  articleNumber: string;
  unitsPerBox: number;
}

export interface PakbonArticleMatch<T extends PakbonArticleProduct> {
  product: T;
  aantal: number;
}

// Haalt per regel van de OCR-tekst een EAN-nummer (13 of 8 losse cijfers) en een
// bijbehorend aantal uit een pakbon. Pakbon-layouts verschillen sterk per leverancier,
// dus dit is een heuristiek: prijzen (getallen met een komma/punt, bv. "12,50") worden
// eerst weggehaald zodat die niet per ongeluk als aantal gezien worden, en van de
// overgebleven korte losse getallen op de regel wordt de LAATSTE als aantal genomen -
// artikelcodes/omschrijvingen met cijfers erin (bv. "WD-6W-Zwart") staan vrijwel altijd
// vóór de EAN/aantal-kolommen, terwijl "aantal" in de meeste pakbon-layouts vlak vóór of
// na de prijs aan het eind van de regel staat. De grens rond elk getal is bewust op
// \w (niet \d): anders telt bv. de "44" in "IP44" of de "6" in "6W" ook mee als los
// getal, terwijl die vastzitten aan een letter en dus duidelijk geen aparte aantal-kolom
// zijn. Bij twijfel valt het aantal terug op 1 - de gebruiker controleert en corrigeert
// de gevonden regels altijd nog voordat ze toegepast worden.
export function parsePakbonText(text: string): PakbonLineMatch[] {
  const byEan = new Map<string, number>();

  for (const rawLine of text.split(/\r?\n/)) {
    const eanMatch = rawLine.match(/(?<!\w)(\d{13}|\d{8})(?!\w)/);
    if (!eanMatch) continue;
    const ean = eanMatch[0];

    const withoutPrices = rawLine.replace(/\d+[.,]\d+/g, ' ');
    const withoutEan = withoutPrices.replace(ean, ' ');
    const qtyMatches = withoutEan.match(/(?<!\w)\d{1,5}(?!\w)/g);
    const aantal = qtyMatches && qtyMatches.length > 0 ? parseInt(qtyMatches[qtyMatches.length - 1], 10) : 1;

    byEan.set(ean, aantal > 0 ? aantal : 1);
  }

  return Array.from(byEan, ([ean, aantal]) => ({ ean, aantal }));
}

function normalizeArticleCode(s: string): string {
  return s.toUpperCase().replace(/[\s./]/g, '');
}

// Niet elke pakbon heeft EAN's - veel (buitenlandse) leveranciers gebruiken alleen hun
// eigen model-/artikelnummer (bv. "WD-6W-ZW/DT"). Zoekt daarom voor elk nog niet gematcht
// artikel of het artikelnummer letterlijk voorkomt in een regel van de OCR-tekst
// (spaties/punten/schuine strepen genegeerd, voor wat OCR-ruis in die tekens). Voor het
// aantal wordt het bekende "stuks per doos" van dat artikel als anker gebruikt: op een
// pakbonregel staan meestal meerdere getallen (stuks/doos, aantal dozen, totaal stuks,
// gewichten, ...), maar het getal vlak ná de al bekende stuks/doos-waarde is vrijwel
// altijd het aantal dozen. Komt die waarde niet voor op de regel (andere layout, of
// stuks/doos in het systeem klopt niet), dan valt dit terug op het tweede losse getal op
// de regel - net als bij de EAN-heuristiek controleert de gebruiker dit nog na.
export function matchProductsByArticleNumber<T extends PakbonArticleProduct>(text: string, products: T[]): PakbonArticleMatch<T>[] {
  const results: PakbonArticleMatch<T>[] = [];
  const matchedIds = new Set<string>();

  for (const rawLine of text.split(/\r?\n/)) {
    const normalizedLine = normalizeArticleCode(rawLine);
    if (normalizedLine.length < 3) continue;

    for (const product of products) {
      if (matchedIds.has(product.id)) continue;
      const normalizedArticle = normalizeArticleCode(product.articleNumber);
      if (normalizedArticle.length < 3 || !normalizedLine.includes(normalizedArticle)) continue;

      results.push({ product, aantal: extractBoxCount(rawLine, product.unitsPerBox) });
      matchedIds.add(product.id);
      break;
    }
  }

  return results;
}

function extractBoxCount(line: string, unitsPerBox: number): number {
  const withoutPrices = line.replace(/\d+[.,]\d+/g, ' ');
  const numbers: string[] = withoutPrices.match(/(?<!\w)\d{1,6}(?!\w)/g) ?? [];

  const anchorIndex = numbers.indexOf(String(unitsPerBox));
  if (anchorIndex !== -1 && anchorIndex + 1 < numbers.length) {
    return parseInt(numbers[anchorIndex + 1], 10) || 1;
  }

  const shortNumbers = numbers.filter((n) => n.length <= 4);
  if (shortNumbers.length >= 2) return parseInt(shortNumbers[1], 10) || 1;
  if (shortNumbers.length === 1) return parseInt(shortNumbers[0], 10) || 1;
  return 1;
}

export interface InvoiceProduct {
  id: string;
  articleNumber: string;
}

export interface InvoiceLine<T extends InvoiceProduct> {
  product: T;
  // Totaal aantal stuks; null als het aantal niet (betrouwbaar) gelezen kon worden.
  pieces: number | null;
  // Artikelnummer niet letterlijk gevonden maar afgeleid (bv. "6-100019" -> 06-100019).
  fuzzy: boolean;
  // Aantal gevonden zonder eenheid erachter (bv. "REW1.000 Este"): wel bruikbaar,
  // maar onzeker, dus laten controleren.
  piecesUncertain: boolean;
}

// Een aantal in stuks, Nederlandse notatie ("1.000" = 1000; OCR leest de punt
// soms als komma: "1,000"), gevolgd door een eenheid als "Stuk(s)"/"st"/"pcs"
// (OCR maakt van "Stuks" ook "Stul", "Stu" of "5tuk"). Letters er direct vóór
// mogen ("REW1.000 Stuk"). Begint nooit met een 0: "000" is verminkt, geen aantal.
const QUANTITY = String.raw`[1-9]\d{0,2}(?:[.,]\d{3})+(?!\d)|[1-9]\d*`;
const PIECES_RE = new RegExp(String.raw`(?<![\d.,])(${QUANTITY})\s*(?:[s5]t[uv]\w*|stk|st\.?|pcs|pieces)(?!\w)`, 'i');
// Los aantal (zonder eenheid), maar geen bedrag met 2 decimalen ("1,25").
const LOOSE_QUANTITY_RE = new RegExp(String.raw`(?<![\d.,])(${QUANTITY})(?![\d]|[.,]\d)`);
// Een aantal met duizendtal-scheiding direct na de omschrijving: "...bulb) 1.000".
const QTY_AFTER_DESCRIPTION_RE = /\)\s*\S{0,4}?[1-9]\d{0,2}[.,]\d{3}(?!\d)/;

const parseQuantity = (s: string) => parseInt(s.replace(/[.,]/g, ''), 10);

// Factuur/pakbon waarop per regel het artikelnummer staat (aan het begin van de
// omschrijving) en het TOTAAL aantal stuks i.p.v. het aantal dozen. Herkend aan
// regels met een aantal gevolgd door "Stuk(s)", aan de kolomkoppen
// "Omschrijving"/"Aantal", of aan meerdere regels met een aantal als "1.000"
// direct na de omschrijving tussen haakjes. Geeft null als het document er
// niet zo uitziet. Het aantal dozen rekent de aanroeper uit met het aantal per
// doos van het artikel.
export function parseInvoiceText<T extends InvoiceProduct>(
  text: string,
  products: T[],
): { lines: InvoiceLine<T>[]; unmatched: string[] } | null {
  const lines = text.split(/\r?\n/);
  const looksLikeInvoice =
    lines.some((l) => PIECES_RE.test(l)) ||
    /\b(omschrijving|aantal)\b/i.test(text) ||
    lines.filter((l) => QTY_AFTER_DESCRIPTION_RE.test(l)).length >= 2;
  if (!looksLikeInvoice) return null;

  // Langste artikelnummers eerst, zodat bv. "15-100002" niet als "15-10000" matcht.
  const byLength = [...products].sort((a, b) => b.articleNumber.length - a.articleNumber.length);
  const result = new Map<string, InvoiceLine<T>>();
  // Regels met een aantal stuks waarvan het artikel niet (eenduidig) herkend is.
  const unmatched: string[] = [];

  for (const rawLine of lines) {
    const line = rawLine.trim();
    const normalizedLine = normalizeArticleCode(line);
    let product = byLength.find((p) => {
      const article = normalizeArticleCode(p.articleNumber);
      return article.length >= 3 && normalizedLine.startsWith(article);
    });
    let fuzzy = false;

    // OCR maakt het artikelnummer soms net anders: eerste teken weg ("6-100019"
    // voor 06-100019) of extra tekens ervoor ("1215-100019" voor 15-100019).
    // Kijk naar de eerste twee "woorden" van de regel, en accepteer zo'n
    // afwijking alleen als er precies één artikel bij past.
    if (!product) {
      const tokens = (line.match(/[A-Za-z0-9][A-Za-z0-9./-]*/g) ?? []).slice(0, 2);
      for (const token of tokens) {
        if (token.length < 6 || !/\d/.test(token) || !token.includes('-')) continue;
        const t = normalizeArticleCode(token);
        const candidates = products.filter((p) => {
          const article = normalizeArticleCode(p.articleNumber);
          return article.length >= 6 && (article === t || article.endsWith(t) || t.endsWith(article));
        });
        if (candidates.length === 1) {
          product = candidates[0];
          fuzzy = normalizeArticleCode(candidates[0].articleNumber) !== t;
          break;
        }
      }
    }
    if (!product) {
      const token = line.match(/^[A-Za-z0-9][A-Za-z0-9./-]*/)?.[0] ?? '';
      if (PIECES_RE.test(line) && /\d/.test(token) && /[-./]/.test(token)) unmatched.push(token);
      continue;
    }

    const piecesMatch = line.match(PIECES_RE);
    let pieces = piecesMatch ? parseQuantity(piecesMatch[1]) : null;
    let piecesUncertain = false;
    // Geen "Stuk" gelezen: neem dan het eerste getal ná de omschrijving (na de
    // laatste ")"), mits het geen bedrag met decimalen is ("1,25").
    if (pieces === null) {
      const afterDescription = line.slice(line.lastIndexOf(')') + 1);
      const loose = afterDescription.match(LOOSE_QUANTITY_RE);
      if (line.includes(')') && loose) {
        pieces = parseQuantity(loose[1]);
        piecesUncertain = true;
      }
    }
    const existing = result.get(product.id);
    result.set(product.id, {
      product,
      pieces: existing ? (existing.pieces === null || pieces === null ? null : existing.pieces + pieces) : pieces,
      fuzzy: (existing?.fuzzy ?? false) || fuzzy,
      piecesUncertain: (existing?.piecesUncertain ?? false) || piecesUncertain,
    });
  }

  return { lines: [...result.values()], unmatched };
}
