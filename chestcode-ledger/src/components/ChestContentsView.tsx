import { Check, ChevronDown, Copy, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { StorageItemInput } from '../data/items';
import {
  AddressLayout,
  ChestCopyFormat,
  DEFAULT_ADDRESS_LAYOUT,
  EncodedCatalogRow,
  EncodingMode,
  buildChestManifests,
  buildPreviousBaselineManifests,
  computeChestDiffs,
  formatAllChestsForCopy,
  formatChestContentsForCopy,
  getChestOutputContribution,
  toMinecraftItemId,
} from '../utils/encoder';

interface ChestContentsViewProps {
  rows: EncodedCatalogRow[];
  items: StorageItemInput[];
  mode: EncodingMode;
  layout?: AddressLayout;
}

export function ChestContentsView({
  rows,
  items,
  mode,
  layout = DEFAULT_ADDRESS_LAYOUT,
}: ChestContentsViewProps) {
  const [bankFilter, setBankFilter] = useState<'all' | 1 | 2 | 3>('all');
  const [changeFilter, setChangeFilter] = useState<'all' | 'changed' | 'unchanged'>('all');
  const [copyFormat, setCopyFormat] = useState<ChestCopyFormat>('stx-command');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedChest, setCopiedChest] = useState<number | 'all' | 'changed' | null>(null);
  const [expandedRemoved, setExpandedRemoved] = useState<Record<number, boolean>>({});

  const manifests = useMemo(() => buildChestManifests(rows), [rows]);
  const previousManifests = useMemo(
    () => buildPreviousBaselineManifests(items, mode),
    [items, mode]
  );
  const chestDiffs = useMemo(
    () => computeChestDiffs(manifests, previousManifests),
    [manifests, previousManifests]
  );

  const changedManifests = useMemo(
    () => manifests.filter((m) => chestDiffs.get(m.chestNumber)?.isChanged),
    [manifests, chestDiffs]
  );
  const changedCount = changedManifests.length;
  const unchangedCount = manifests.length - changedCount;

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const visibleManifests = useMemo(() => {
    return manifests
      .filter((chest) => bankFilter === 'all' || chest.bank === bankFilter)
      .filter((chest) => {
        const isChanged = chestDiffs.get(chest.chestNumber)?.isChanged ?? false;
        if (changeFilter === 'changed') return isChanged;
        if (changeFilter === 'unchanged') return !isChanged;
        return true;
      })
      .map((chest) => {
        if (!normalizedQuery) {
          return chest;
        }
        const filteredItems = chest.items.filter(
          (item) =>
            item.itemName.toLowerCase().includes(normalizedQuery) ||
            toMinecraftItemId(item.itemName).includes(normalizedQuery) ||
            item.code8.includes(normalizedQuery) ||
            item.hallName.toLowerCase().includes(normalizedQuery)
        );
        return { ...chest, items: filteredItems };
      })
      .filter((chest) => !normalizedQuery || chest.items.length > 0);
  }, [manifests, bankFilter, changeFilter, chestDiffs, normalizedQuery]);

  const copyText = async (text: string, target: number | 'all' | 'changed') => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopiedChest(target);
    setTimeout(() => setCopiedChest((prev) => (prev === target ? null : prev)), 1800);
  };

  const handleCopyChest = (chestNumber: number) => {
    const manifest = manifests.find((m) => m.chestNumber === chestNumber);
    if (!manifest) return;
    const text = formatChestContentsForCopy(manifest, copyFormat);
    void copyText(text, chestNumber);
  };

  const handleCopyAllChests = () => {
    const text = formatAllChestsForCopy(manifests, copyFormat);
    void copyText(text, 'all');
  };

  const handleCopyChangedChests = () => {
    const text = formatAllChestsForCopy(changedManifests, copyFormat);
    void copyText(text, 'changed');
  };

  const isStxMode = copyFormat === 'stx-command' || copyFormat === 'stx-command-minecraft';

  return (
    <section aria-labelledby="chest-contents-heading" className="space-y-5">
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 id="chest-contents-heading" className="text-2xl font-bold tracking-tight text-slate-900">
            Chest Contents (Chests 1–20)
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Copy ready-to-paste{' '}
            <code className="font-mono text-xs text-slate-800">
              /stx item_list create encode1..20 items ...
            </code>{' '}
            commands with updated opposite-pair codes and change markers.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {changedCount > 0 && changedCount < manifests.length && (
            <button
              type="button"
              onClick={handleCopyChangedChests}
              className="inline-flex items-center gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-900 transition-colors hover:bg-amber-100 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copiedChest === 'changed' ? (
                <>
                  <Check className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
                  <span>Copied {changedCount} Changed</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Copy Changed ({changedCount})</span>
                </>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={handleCopyAllChests}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copiedChest === 'all' ? (
              <>
                <Check className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
                <span>Copied All 20 Chests</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Copy All 20 Chests</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Change Summary Strip vs Prior Encoding */}
      <div
        data-testid="chest-change-summary"
        className="flex flex-col gap-1.5 rounded-xl border border-amber-300 bg-amber-50/70 px-4 py-3 text-xs text-amber-950 sm:flex-row sm:items-center sm:justify-between"
      >
        <div>
          <span className="font-semibold">
            {changedCount} of 20 chests changed
          </span>
          {unchangedCount > 0 && (
            <span> · {unchangedCount} unchanged</span>
          )}
          <span className="mx-1.5 text-amber-700">·</span>
          <span>
            {layout === 'section-suffix'
              ? 'Hall 1 (··00), Hall 2 (··01), Hall 3 (··10), and Hall 4 (··11) align directly with Chests 1–20 (Stone = 10000000, Sand = 10000001, Oak Log = 10000010, Redstone = 10000011).'
              : 'Far-right bit (1st bit sent) encodes Left (0) vs Right (1) with Corridor on bit 1 and 64 slices on bits 2–7.'}
          </span>
        </div>
        <div className="font-mono font-semibold text-amber-900 whitespace-nowrap shrink-0">
          Changed: {changedManifests.map((c) => c.chestNumber).join(', ')}
        </div>
      </div>

      {/* Filter, Format & Search Toolbar */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-3.5 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <div
            role="tablist"
            aria-label="Filter chests by bank"
            className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={bankFilter === 'all'}
              onClick={() => setBankFilter('all')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                bankFilter === 'all'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All 20 Chests
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={bankFilter === 1}
              onClick={() => setBankFilter(1)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                bankFilter === 1
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Bank 1 · 1–7
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={bankFilter === 2}
              onClick={() => setBankFilter(2)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                bankFilter === 2
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Bank 2 · 8–14
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={bankFilter === 3}
              onClick={() => setBankFilter(3)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                bankFilter === 3
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Bank 3 · 15–20
            </button>
          </div>

          <div
            role="tablist"
            aria-label="Filter chests by update status"
            className="flex items-center gap-1 rounded-lg bg-slate-100 p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={changeFilter === 'all'}
              onClick={() => setChangeFilter('all')}
              className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                changeFilter === 'all'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All ({manifests.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={changeFilter === 'changed'}
              onClick={() => setChangeFilter('changed')}
              className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                changeFilter === 'changed'
                  ? 'bg-white text-amber-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Changed ({changedCount})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={changeFilter === 'unchanged'}
              onClick={() => setChangeFilter('unchanged')}
              className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                changeFilter === 'unchanged'
                  ? 'bg-white text-teal-800 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Unchanged ({unchangedCount})
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
          <div className="relative w-full sm:w-56">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <label htmlFor="chest-contents-search" className="sr-only">
              Find which chests hold an item
            </label>
            <input
              id="chest-contents-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Find item or ID across chests..."
              className="w-full rounded-lg border border-slate-300 bg-white py-1.5 pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-teal-700 focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-between gap-2 sm:justify-start shrink-0">
            <label htmlFor="copy-format-select" className="text-xs font-medium text-slate-600 whitespace-nowrap">
              Copy format
            </label>
            <select
              id="copy-format-select"
              value={copyFormat}
              onChange={(e) => setCopyFormat(e.target.value as ChestCopyFormat)}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:border-teal-700 focus:outline-none"
            >
              <option value="stx-command">/stx command (item id)</option>
              <option value="stx-command-minecraft">/stx command (minecraft:id)</option>
              <option value="lines">One item per line</option>
              <option value="csv">Comma-separated</option>
              <option value="with-codes">Item + 8-bit code</option>
            </select>
          </div>
        </div>
      </div>

      {/* 20-Chest Grid */}
      {visibleManifests.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white px-6 py-14 text-center">
          <p className="text-sm font-medium text-slate-900">
            {changeFilter === 'unchanged' && unchangedCount === 0
              ? 'All 20 chests were updated for the far-right side bit encoding'
              : 'No chests match your current filter'}
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setBankFilter('all');
              setChangeFilter('all');
            }}
            className="mt-4 rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {visibleManifests.map((chest) => {
            const isCopied = copiedChest === chest.chestNumber;
            const fullChestManifest =
              manifests.find((m) => m.chestNumber === chest.chestNumber) ?? chest;
            const commandPreview = isStxMode
              ? formatChestContentsForCopy(fullChestManifest, copyFormat)
              : null;
            const diff = chestDiffs.get(chest.chestNumber);
            const isChanged = diff?.isChanged ?? false;
            const addedSet = new Set(diff?.addedItemIds ?? []);
            const showRemoved = Boolean(expandedRemoved[chest.chestNumber]);
            const contribution = getChestOutputContribution(chest, mode);

            return (
              <article
                key={chest.chestNumber}
                data-testid={`chest-card-${chest.chestNumber}`}
                data-changed={isChanged ? 'true' : 'false'}
                className={`flex flex-col overflow-hidden rounded-xl border bg-white ${
                  isChanged ? 'border-amber-300' : 'border-slate-200'
                }`}
              >
                <div
                  className={`flex items-start justify-between gap-3 border-b px-4 py-3 ${
                    isChanged
                      ? 'border-amber-200 bg-amber-50/45'
                      : 'border-slate-200 bg-slate-50'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
                      <span>{chest.bankLabel}</span>
                      {chest.partLabel && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{chest.partLabel}</span>
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      <span className="font-mono font-semibold text-slate-700">
                        {chest.items.length} {chest.items.length === 1 ? 'item' : 'items'}
                      </span>
                      <span aria-hidden="true">·</span>
                      {isChanged && diff ? (
                        <span className="font-semibold text-amber-800">
                          Changed (+{diff.addedCount} / -{diff.removedCount})
                        </span>
                      ) : (
                        <span className="font-medium text-teal-700">Unchanged</span>
                      )}
                    </div>
                    <h2 className="mt-0.5 flex flex-wrap items-baseline gap-2 text-base font-bold text-slate-900">
                      <span>Chest {chest.chestNumber}</span>
                      <span className="font-mono text-sm font-semibold text-teal-700">
                        {chest.chestLabel}
                      </span>
                      <span className="font-mono text-[11px] font-medium text-slate-600">
                        ({contribution.targetBitsLabel}: {contribution.outputBits})
                      </span>
                      <span className="font-mono text-xs font-medium text-slate-400">
                        encode{chest.chestNumber}
                      </span>
                    </h2>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleCopyChest(chest.chestNumber)}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isCopied
                        ? 'border-teal-700 bg-teal-700 text-white'
                        : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {isCopied ? (
                      <>
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Copied encode{chest.chestNumber}</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Copy Chest {chest.chestNumber}</span>
                      </>
                    )}
                  </button>
                </div>

                {commandPreview && (
                  <div
                    title={commandPreview}
                    className="border-b border-slate-100 bg-slate-50/60 px-4 py-2 font-mono text-[11px] text-slate-600 truncate"
                  >
                    {commandPreview}
                  </div>
                )}

                <ol className="max-h-64 divide-y divide-slate-100 overflow-y-auto px-4 py-1 text-xs">
                  {chest.items.map((item, idx) => {
                    const itemId = toMinecraftItemId(item.itemName, {
                      namespace: copyFormat === 'stx-command-minecraft',
                    });
                    const isNewInChest = addedSet.has(item.id);
                    return (
                      <li
                        key={`${chest.chestNumber}-${item.id}`}
                        className="flex items-center justify-between gap-3 py-1.5"
                      >
                        <div className="flex min-w-0 items-baseline gap-2">
                          <span className="w-5 shrink-0 text-right font-mono text-[11px] text-slate-400">
                            {idx + 1}
                          </span>
                          <span className="truncate font-medium text-slate-900">
                            {isStxMode ? itemId : item.itemName}
                          </span>
                          {isNewInChest && (
                            <span className="shrink-0 text-[10px] font-semibold text-amber-700">
                              Added
                            </span>
                          )}
                        </div>
                        <div className="flex shrink-0 items-center gap-2 font-mono text-[11px] text-slate-500">
                          <span>{item.hallName}</span>
                          <span className="text-slate-800">{item.code8}</span>
                        </div>
                      </li>
                    );
                  })}
                </ol>

                {isChanged && diff && diff.removedCount > 0 && (
                  <div className="border-t border-slate-100 bg-slate-50/60 px-4 py-2 text-[11px] text-slate-600">
                    <button
                      type="button"
                      aria-expanded={showRemoved}
                      onClick={() =>
                        setExpandedRemoved((prev) => ({
                          ...prev,
                          [chest.chestNumber]: !prev[chest.chestNumber],
                        }))
                      }
                      className="flex w-full items-center justify-between text-left font-medium text-slate-700 hover:text-slate-900 cursor-pointer"
                    >
                      <span>Removed from prior Chest {chest.chestNumber} ({diff.removedCount})</span>
                      <ChevronDown
                        className={`h-3.5 w-3.5 transition-transform ${
                          showRemoved ? 'rotate-180' : ''
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                    {showRemoved && (
                      <div className="mt-1.5 font-mono text-[11px] leading-relaxed text-slate-500 break-words">
                        {diff.removedItems.map((r) => toMinecraftItemId(r.itemName)).join(' ')}
                      </div>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
