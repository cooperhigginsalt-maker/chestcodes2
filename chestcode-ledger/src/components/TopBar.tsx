import { Download } from 'lucide-react';

export type WorkspaceView =
  | 'spreadsheet'
  | 'slices'
  | 'contents'
  | 'codes'
  | 'categories'
  | 'colors'
  | 'extra-bulk'
  | 'simulator'
  | 'mapping'
  | 'guide';

interface TopBarProps {
  activeView: WorkspaceView;
  onSelectView: (view: WorkspaceView) => void;
  onDownloadExcel: () => void;
}

const NAV_ITEMS: { id: WorkspaceView; label: string }[] = [
  { id: 'spreadsheet', label: 'Spreadsheet' },
  { id: 'slices', label: 'Hall Slices' },
  { id: 'contents', label: 'Chest Contents' },
  { id: 'codes', label: '8-Bit Codes' },
  { id: 'categories', label: 'Chest Categories' },
  { id: 'colors', label: 'Colors & Whitelists' },
  { id: 'extra-bulk', label: 'Extra Bulk (81)' },
  { id: 'simulator', label: 'Simulator' },
  { id: 'mapping', label: 'Hall Mapping' },
  { id: 'guide', label: 'Wiring Guide' },
];

export function TopBar({ activeView, onSelectView, onDownloadExcel }: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-3 px-4 py-3 sm:gap-4 sm:px-6 sm:py-3.5">
        <a
          href="#spreadsheet"
          onClick={(e) => {
            e.preventDefault();
            onSelectView('spreadsheet');
          }}
          className="text-base sm:text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
        >
          ChestCode Ledger
        </a>

        <nav
          aria-label="Primary sections"
          className="hidden lg:flex items-center gap-2.5 xl:gap-3.5 overflow-x-auto"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectView(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`border-b-2 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'border-teal-700 text-slate-900'
                    : 'border-transparent text-slate-600 hover:border-slate-300 hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onDownloadExcel}
            className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-teal-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 whitespace-nowrap shrink-0 cursor-pointer sm:gap-2 sm:px-4"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Download Excel (.xlsx)</span>
          </button>
        </div>
      </div>

      {/* Mobile & tablet section switcher */}
      <nav
        aria-label="Mobile sections"
        className="flex lg:hidden items-center gap-4 overflow-x-auto border-t border-slate-100 px-4 py-2"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectView(item.id)}
              className={`border-b-2 py-1 text-xs font-medium whitespace-nowrap shrink-0 ${
                isActive ? 'border-teal-700 text-slate-900' : 'border-transparent text-slate-600'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
