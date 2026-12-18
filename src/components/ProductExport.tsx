import { useMemo, useState } from 'react';
import type { Company, Product } from '../types';
import { CompanyBadge } from './CompanyBadge';
import { Pagination } from './Pagination';
import { PAGE_SIZE } from '../lib/pagination';
import { downloadProductsCsv } from '../lib/productsCsv';

interface Props {
  products: Product[];
  companies: Company[];
}

// Alleen voor het eigenaarsaccount (zie App): producten kiezen en als CSV exporteren.
export function ProductExport({ products, companies }: Props) {
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...products]
      .filter((p) => {
        if (!q) return true;
        return p.articleNumber.toLowerCase().includes(q) || p.ean.toLowerCase().includes(q) || p.description.toLowerCase().includes(q);
      })
      .sort((a, b) => a.articleNumber.localeCompare(b.articleNumber));
  }, [products, query]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paginated = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  // "Alles selecteren" werkt op de huidige zoekresultaten (zonder zoekterm: alle producten).
  const allFilteredSelected = filtered.length > 0 && filtered.every((p) => selected.has(p.id));

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleAllFiltered() {
    setSelected((prev) => {
      const next = new Set(prev);
      for (const p of filtered) {
        if (allFilteredSelected) next.delete(p.id);
        else next.add(p.id);
      }
      return next;
    });
  }

  function handleExport() {
    downloadProductsCsv(
      products.filter((p) => selected.has(p.id)),
      companies,
    );
  }

  const buttonClass =
    'rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800';

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-700 dark:bg-slate-800">
        <p className="text-sm text-slate-600 dark:text-slate-300">
          {selected.size} van {products.length} product{products.length === 1 ? '' : 'en'} geselecteerd
        </p>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setSelected(new Set())} disabled={selected.size === 0} className={buttonClass}>
            Selectie wissen
          </button>
          <button
            type="button"
            onClick={handleExport}
            disabled={selected.size === 0}
            className="rounded-lg bg-slate-900 px-5 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-slate-300"
          >
            Exporteren als CSV ({selected.size})
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <input
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setPage(1);
          }}
          placeholder="Zoek op artikelnummer, EAN of omschrijving..."
          className="input min-w-0 flex-1"
        />
        <button type="button" onClick={toggleAllFiltered} disabled={filtered.length === 0} className={buttonClass}>
          {allFilteredSelected
            ? query.trim()
              ? `Zoekresultaten deselecteren (${filtered.length})`
              : 'Alles deselecteren'
            : query.trim()
              ? `Zoekresultaten selecteren (${filtered.length})`
              : `Alles selecteren (${filtered.length})`}
        </button>
      </div>

      <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
        <table className="w-full min-w-[640px] divide-y divide-slate-200 text-sm dark:divide-slate-800">
          <thead className="bg-slate-50 dark:bg-slate-800">
            <tr>
              <th className="px-3 py-2"></th>
              <th className="px-3 py-2 text-left font-semibold text-slate-600 dark:text-slate-300">Artikelnr.</th>
              <th className="px-3 py-2 text-left font-semibold text-slate-600 dark:text-slate-300">Omschrijving</th>
              <th className="px-3 py-2 text-left font-semibold text-slate-600 dark:text-slate-300">EAN</th>
              <th className="px-3 py-2 text-left font-semibold text-slate-600 dark:text-slate-300">Bedrijf</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white dark:divide-slate-800 dark:bg-slate-900">
            {paginated.map((product) => {
              const isSelected = selected.has(product.id);
              return (
                <tr
                  key={product.id}
                  className={`cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800 ${isSelected ? 'bg-slate-50 dark:bg-slate-800' : ''}`}
                  onClick={() => toggle(product.id)}
                >
                  <td className="px-3 py-2" onClick={(e) => e.stopPropagation()}>
                    <input type="checkbox" checked={isSelected} onChange={() => toggle(product.id)} className="h-4 w-4" />
                  </td>
                  <td className="px-3 py-2 font-medium text-slate-900 dark:text-slate-100">{product.articleNumber}</td>
                  <td className="px-3 py-2 text-slate-700 dark:text-slate-300">{product.description}</td>
                  <td className="px-3 py-2 font-mono text-xs text-slate-500 dark:text-slate-400">{product.ean}</td>
                  <td className="px-3 py-2">
                    <CompanyBadge companyId={product.companyId} name={companies.find((c) => c.id === product.companyId)?.name ?? '—'} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {filtered.length === 0 && (
        <p className="rounded-lg border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
          Geen producten gevonden.
        </p>
      )}

      {filtered.length > 0 && (
        <Pagination page={currentPage} totalPages={totalPages} totalCount={filtered.length} itemLabel="producten" onPageChange={setPage} />
      )}
    </div>
  );
}
