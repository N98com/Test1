import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabaseClient';

// Alleen voor het eigenaarsaccount (zie App): de database laat ook alleen de
// eigenaar deleted_products lezen en restore_deleted_product uitvoeren.

interface DeletedProductRow {
  id: string;
  data: {
    article_number?: string;
    description?: string;
    ean?: string;
    company_id?: string;
    units_per_box?: number;
    variable_units?: boolean;
  };
  deleted_at: string;
  deleted_by_email: string | null;
}

type Feedback = { text: string; type: 'error' | 'success' };

function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString('nl-NL', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function DeletedProductsView() {
  const [rows, setRows] = useState<DeletedProductRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [restoringId, setRestoringId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  const fetchRows = useCallback(async () => {
    const { data, error } = await supabase
      .from('deleted_products')
      .select('id, data, deleted_at, deleted_by_email')
      .order('deleted_at', { ascending: false });
    if (error) {
      setFeedback({ text: error.message, type: 'error' });
    } else {
      setRows((data ?? []) as DeletedProductRow[]);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchRows();
  }, [fetchRows]);

  async function restore(row: DeletedProductRow) {
    const articleNumber = row.data.article_number ?? 'dit artikel';
    if (!confirm(`${articleNumber} terugzetten bij de producten?`)) return;
    setFeedback(null);
    setRestoringId(row.id);
    const { error } = await supabase.rpc('restore_deleted_product', { p_id: row.id });
    setRestoringId(null);
    if (error) {
      setFeedback({ text: error.message, type: 'error' });
      return;
    }
    setRows((prev) => prev.filter((r) => r.id !== row.id));
    setFeedback({ text: `${articleNumber} is teruggezet bij de producten.`, type: 'success' });
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-500 dark:text-slate-400">
        Verwijderde producten, nieuwste bovenaan. Alleen jij kunt deze zien en terugzetten.
      </p>

      {feedback && (
        <p
          className={`rounded-md px-3 py-2 text-sm ${feedback.type === 'error' ? 'bg-red-50 text-red-700 dark:bg-red-400/10 dark:text-red-300' : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300'}`}
        >
          {feedback.text}
        </p>
      )}

      {loading ? (
        <p className="text-sm text-slate-500 dark:text-slate-400">Laden...</p>
      ) : rows.length === 0 ? (
        <p className="rounded-lg border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
          Geen verwijderde producten.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
          <table className="w-full min-w-[720px] divide-y divide-slate-200 text-sm dark:divide-slate-800">
            <thead className="bg-slate-50 dark:bg-slate-800">
              <tr>
                <th className="px-3 py-2 text-left font-semibold text-slate-600 dark:text-slate-300">Artikelnr.</th>
                <th className="px-3 py-2 text-left font-semibold text-slate-600 dark:text-slate-300">Omschrijving</th>
                <th className="px-3 py-2 text-left font-semibold text-slate-600 dark:text-slate-300">EAN</th>
                <th className="px-3 py-2 text-left font-semibold text-slate-600 dark:text-slate-300">Verwijderd op</th>
                <th className="px-3 py-2 text-left font-semibold text-slate-600 dark:text-slate-300">Door</th>
                <th className="px-3 py-2"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white dark:divide-slate-800 dark:bg-slate-900">
              {rows.map((row) => (
                <tr key={row.id} className="hover:bg-slate-50 dark:hover:bg-slate-800">
                  <td className="px-3 py-2 font-medium text-slate-900 dark:text-slate-100">{row.data.article_number}</td>
                  <td className="px-3 py-2 text-slate-700 dark:text-slate-300">{row.data.description}</td>
                  <td className="px-3 py-2 font-mono text-xs text-slate-500 dark:text-slate-400">{row.data.ean}</td>
                  <td className="px-3 py-2 whitespace-nowrap text-slate-700 dark:text-slate-300">{formatDateTime(row.deleted_at)}</td>
                  <td className="px-3 py-2 text-slate-700 dark:text-slate-300">{row.deleted_by_email ?? 'Systeem / Supabase'}</td>
                  <td className="px-3 py-2 text-right">
                    <button
                      type="button"
                      onClick={() => restore(row)}
                      disabled={restoringId === row.id}
                      className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      {restoringId === row.id ? 'Bezig...' : 'Terugzetten'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
