import { useEffect, useRef, useState } from 'react';
import { useAuth } from './useAuth';
import { useIdleLogout } from './useIdleLogout';
import { useInventory } from './useInventory';
import { useStickerPrints } from './useStickerPrints';
import { useTheme } from './useTheme';
import { LoginPage } from './components/LoginPage';
import { SetPasswordPage } from './components/SetPasswordPage';
import { SearchView } from './components/SearchView';
import { IntakeForm } from './components/IntakeForm';
import { OutakeForm } from './components/OutakeForm';
import { WarehouseView } from './components/WarehouseView';
import { ProductsAdmin } from './components/ProductsAdmin';
import { Stickers } from './components/Stickers';
import { AddressLabel } from './components/AddressLabel';
import { Barcodes } from './components/Barcodes';
import { AccountsAdmin } from './components/AccountsAdmin';
import { AccountSettingsDialog } from './components/AccountSettingsDialog';
import { LogsView } from './components/LogsView';
import { DeletedProductsView } from './components/DeletedProductsView';
import { ProductExport } from './components/ProductExport';
import type { Profile } from './types';

type Tab = 'overview' | 'intake' | 'outtake' | 'warehouses' | 'products' | 'stickers' | 'addressLabel' | 'barcodes' | 'accounts' | 'logs' | 'deleted' | 'export';

// De tool wordt nu alleen gebruikt voor productbeheer en stickers, niet meer voor
// voorraadbeheer. Deze tabs zijn tijdelijk uit de navigatie gehaald op verzoek, zonder de
// onderliggende schermen te verwijderen. Zet op true om ze weer te tonen.
const SHOW_OVERVIEW_TAB = false;
const SHOW_INTAKE_TAB = false;
const SHOW_OUTTAKE_TAB = false;
const SHOW_WAREHOUSES_TAB = false;
// Accounts staat bewust nooit in de tabbalk: dat scherm is alleen bereikbaar via
// "Accounts beheren" in het instellingenmenu (zie SettingsMenu), niet als eigen tab.
const SHOW_ACCOUNTS_TAB = false;

function SettingsMenu({
  theme,
  onToggleTheme,
  isAdmin,
  isOwner,
  onOpenAccounts,
  onOpenLogs,
  onOpenDeleted,
  onExportProducts,
  onOpenBarcodes,
  onOpenAccountSettings,
}: {
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  isAdmin: boolean;
  // Eigenaar van de tool: alleen die ziet "Verwijderde producten" en de export.
  isOwner: boolean;
  onOpenAccounts: () => void;
  onOpenLogs: () => void;
  onOpenDeleted: () => void;
  onExportProducts: () => void;
  onOpenBarcodes: () => void;
  onOpenAccountSettings: () => void;
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    function handlePointerDown(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) setOpen(false);
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false);
    }

    document.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Instellingen"
        aria-expanded={open}
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
      >
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
        </svg>
      </button>

      {open && (
        <div className="absolute right-0 z-20 mt-2 w-56 rounded-lg border border-slate-200 bg-white p-3 shadow-lg dark:border-slate-700 dark:bg-slate-800">
          <button
            type="button"
            onClick={() => {
              onOpenAccountSettings();
              setOpen(false);
            }}
            className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
              <circle cx="12" cy="7" r="4" />
            </svg>
            Mijn account
          </button>
          {isAdmin && (
            <button
              type="button"
              onClick={() => {
                onOpenAccounts();
                setOpen(false);
              }}
              className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                <path d="M16 3.13a4 4 0 0 1 0 7.75" />
              </svg>
              Accounts beheren
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              onOpenBarcodes();
              setOpen(false);
            }}
            className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 5v14M7 5v14M11 5v14M14 5v14M18 5v14M21 5v14" />
            </svg>
            Barcode generator
          </button>
          {isAdmin && (
            <button
              type="button"
              onClick={() => {
                onOpenLogs();
                setOpen(false);
              }}
              className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <path d="M14 2v6h6" />
                <path d="M8 13h8M8 17h8M8 9h2" />
              </svg>
              Logs
            </button>
          )}
          {isOwner && (
            <button
              type="button"
              onClick={() => {
                onOpenDeleted();
                setOpen(false);
              }}
              className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14" />
                <path d="M10 11v5M14 11v5" />
              </svg>
              Verwijderde producten
            </button>
          )}
          {isOwner && (
            <button
              type="button"
              onClick={() => {
                onExportProducts();
                setOpen(false);
              }}
              className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 3v12M12 15l-4-4M12 15l4-4" />
                <path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
              </svg>
              Producten exporteren (CSV)
            </button>
          )}

          <hr className="my-3 border-slate-200 dark:border-slate-700" />
          <button
            type="button"
            onClick={onToggleTheme}
            aria-pressed={theme === 'dark'}
            className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
            </svg>
            <span className="flex-1">Donkere modus</span>
            <span className="text-xs font-normal text-slate-500 dark:text-slate-400">{theme === 'dark' ? 'Aan' : 'Uit'}</span>
          </button>
        </div>
      )}
    </div>
  );
}

function LoadingScreen() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 dark:bg-slate-950">
      <p className="text-sm text-slate-500 dark:text-slate-400">Laden...</p>
    </div>
  );
}

function AuthenticatedApp({
  profile,
  onSignOut,
  theme,
  toggleTheme,
}: {
  profile: Profile;
  onSignOut: () => void;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
}) {
  const isAdmin = profile.role === 'admin';
  const [tab, setTab] = useState<Tab>('stickers');
  const [accountSettingsOpen, setAccountSettingsOpen] = useState(false);
  const {
    companies,
    warehouses,
    products,
    stock,
    loading,
    addProduct,
    updateProduct,
    deleteProduct,
    addStock,
    deleteStock,
    removeStockQuantity,
  } = useInventory(isAdmin);
  const { prints: stickerPrints, loading: stickerPrintsLoading, recordPrint } = useStickerPrints(isAdmin);

  const tabs: { id: Tab; label: string }[] = [
    ...(SHOW_OVERVIEW_TAB ? [{ id: 'overview' as Tab, label: 'Overzicht & zoeken' }] : []),
    ...(SHOW_INTAKE_TAB ? [{ id: 'intake' as Tab, label: 'Inboeken' }] : []),
    ...(SHOW_OUTTAKE_TAB ? [{ id: 'outtake' as Tab, label: 'Uitboeken' }] : []),
    ...(SHOW_WAREHOUSES_TAB ? [{ id: 'warehouses' as Tab, label: 'Voorraad' }] : []),
    { id: 'stickers', label: 'Stickers' },
    { id: 'addressLabel', label: 'Brief label' },
    { id: 'products', label: 'Producten' },
    ...(isAdmin && SHOW_ACCOUNTS_TAB ? [{ id: 'accounts' as Tab, label: 'Accounts' }] : []),
  ];

  async function handleAddStock(productId: string, warehouseId: string, batchNumber: string, quantity: number) {
    const { error } = await addStock({ productId, warehouseId, batchNumber, quantity });
    return error;
  }

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-slate-950">
      <header className="border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto flex max-w-6xl items-start justify-between gap-3 px-4 py-4 sm:px-6 sm:py-5">
          <div className="min-w-0">
            <h1 className="truncate text-lg font-bold text-slate-900 sm:text-xl dark:text-slate-100">Label Generator</h1>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <div className="hidden text-right text-xs text-slate-500 sm:block dark:text-slate-400">
              <p className="max-w-[9rem] truncate font-medium text-slate-700 sm:max-w-none dark:text-slate-300">{profile.email}</p>
              <p>{isAdmin ? 'Admin' : 'Gebruiker'}</p>
            </div>
            <SettingsMenu
              theme={theme}
              onToggleTheme={toggleTheme}
              isAdmin={isAdmin}
              isOwner={profile.isOwner}
              onOpenAccounts={() => setTab('accounts')}
              onOpenLogs={() => setTab('logs')}
              onOpenDeleted={() => setTab('deleted')}
              onExportProducts={() => setTab('export')}
              onOpenBarcodes={() => setTab('barcodes')}
              onOpenAccountSettings={() => setAccountSettingsOpen(true)}
            />
            <button
              type="button"
              onClick={onSignOut}
              aria-label="Uitloggen"
              className="flex h-9 w-9 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 sm:h-auto sm:w-auto sm:px-3 sm:py-2 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
            >
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                <path d="M16 17l5-5-5-5" />
                <path d="M21 12H9" />
              </svg>
              <span className="hidden text-xs font-medium sm:inline">Uitloggen</span>
            </button>
          </div>
        </div>
        <nav className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-4 sm:px-6 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`shrink-0 whitespace-nowrap border-b-2 px-3 py-2 text-sm font-medium ${
                tab === t.id
                  ? 'border-slate-900 text-slate-900 dark:border-slate-100 dark:text-slate-100'
                  : 'border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              {t.label}
            </button>
          ))}
        </nav>
      </header>

      <main className="mx-auto max-w-6xl px-3 py-4 sm:px-6 sm:py-6">
        <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm sm:p-6 dark:border-slate-800 dark:bg-slate-900">
          {loading ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">Voorraadgegevens laden...</p>
          ) : (
            <>
              {tab === 'overview' && (
                <SearchView products={products} stock={stock} companies={companies} warehouses={warehouses} />
              )}
              {tab === 'intake' && (
                <IntakeForm products={products} warehouses={warehouses} onAddStock={handleAddStock} />
              )}
              {tab === 'outtake' && (
                <OutakeForm products={products} stock={stock} warehouses={warehouses} onRemoveStock={removeStockQuantity} />
              )}
              {tab === 'warehouses' && (
                <WarehouseView
                  products={products}
                  stock={stock}
                  companies={companies}
                  warehouses={warehouses}
                  onDeleteStock={deleteStock}
                />
              )}
              {tab === 'products' && (
                <ProductsAdmin
                  products={products}
                  companies={companies}
                  isAdmin={isAdmin}
                  onAddProduct={addProduct}
                  onUpdateProduct={updateProduct}
                  onDeleteProduct={deleteProduct}
                />
              )}
              {/* Blijft altijd gemount (alleen verborgen) zodat de selectie, batch en
                  zoekopdracht bewaard blijven bij het wisselen van tabblad. */}
              <div hidden={tab !== 'stickers'}>
                <Stickers
                  products={products}
                  companies={companies}
                  isAdmin={isAdmin}
                  onRecordPrint={recordPrint}
                  prints={stickerPrints}
                  printsLoading={stickerPrintsLoading}
                />
              </div>
              {tab === 'addressLabel' && <AddressLabel />}
              {/* Net als Stickers altijd gemount (alleen verborgen), zodat de selectie
                  bewaard blijft bij het wisselen van tabblad. */}
              <div hidden={tab !== 'barcodes'}>
                <h2 className="mb-4 text-base font-semibold text-slate-900 dark:text-slate-100">Barcode generator</h2>
                <Barcodes products={products} companies={companies} />
              </div>
              {tab === 'accounts' && isAdmin && (
                <>
                  <h2 className="mb-4 text-base font-semibold text-slate-900 dark:text-slate-100">Accounts beheren</h2>
                  <AccountsAdmin currentUserId={profile.id} />
                </>
              )}
              {tab === 'logs' && isAdmin && (
                <>
                  <h2 className="mb-4 text-base font-semibold text-slate-900 dark:text-slate-100">Logs</h2>
                  <LogsView />
                </>
              )}
              {tab === 'deleted' && profile.isOwner && (
                <>
                  <h2 className="mb-4 text-base font-semibold text-slate-900 dark:text-slate-100">Verwijderde producten</h2>
                  <DeletedProductsView />
                </>
              )}
              {tab === 'export' && profile.isOwner && (
                <>
                  <h2 className="mb-4 text-base font-semibold text-slate-900 dark:text-slate-100">Producten exporteren</h2>
                  <ProductExport products={products} companies={companies} />
                </>
              )}
            </>
          )}
        </div>
      </main>

      {accountSettingsOpen && (
        <AccountSettingsDialog email={profile.email} onClose={() => setAccountSettingsOpen(false)} />
      )}
    </div>
  );
}

function App() {
  const {
    user,
    profile,
    loading,
    error,
    signIn,
    signOut,
    needsPasswordSetup,
    passwordSetupError,
    completePasswordSetup,
  } = useAuth();
  const { theme, toggleTheme } = useTheme();
  useIdleLogout(signOut, !!user);

  if (loading) return <LoadingScreen />;
  if (!user) return <LoginPage onSignIn={signIn} error={error} />;
  if (needsPasswordSetup) {
    return <SetPasswordPage email={user.email ?? ''} error={passwordSetupError} onSetPassword={completePasswordSetup} />;
  }
  if (!profile) return <LoginPage onSignIn={signIn} error={error} />;

  return <AuthenticatedApp profile={profile} onSignOut={signOut} theme={theme} toggleTheme={toggleTheme} />;
}

export default App;
