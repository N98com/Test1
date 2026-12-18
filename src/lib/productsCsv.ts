import type { Company, Product } from '../types';

// CSV met puntkomma's, omdat Nederlandse Excel dat als scheidingsteken
// verwacht, en met een BOM zodat Excel de tekst als UTF-8 leest (é, ë, €).
const SEPARATOR = ';';

function csvField(value: string): string {
  return /[";\n\r]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

// EAN's als ="..." zodat Excel ze als tekst toont i.p.v. als getal (anders
// wordt 6151229672678 iets als 6,15123E+12 en kan het laatste cijfer wegvallen).
const asExcelText = (value: string) => `="${value.replace(/"/g, '')}"`;

export function productsToCsv(products: Product[], companies: Company[]): string {
  const header = ['Artikelnummer', 'Omschrijving', 'EAN', 'Bedrijf', 'Stuks per doos', 'Variabel aantal', 'Aangemaakt op'];
  const rows = [...products]
    .sort((a, b) => a.articleNumber.localeCompare(b.articleNumber))
    .map((p) => [
      csvField(p.articleNumber),
      csvField(p.description),
      // Niet nog eens in aanhalingstekens: dan toont Excel letterlijk ="...".
      asExcelText(p.ean),
      csvField(companies.find((c) => c.id === p.companyId)?.name ?? p.companyId),
      p.variableUnits ? '' : String(p.unitsPerBox),
      p.variableUnits ? 'Ja' : 'Nee',
      p.createdAt ? new Date(p.createdAt).toLocaleDateString('nl-NL') : '',
    ]);
  return '\uFEFF' + [header, ...rows].map((r) => r.join(SEPARATOR)).join('\r\n');
}

export function downloadProductsCsv(products: Product[], companies: Company[]) {
  const blob = new Blob([productsToCsv(products, companies)], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `producten-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
