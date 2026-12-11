import { Check, Copy, RotateCcw, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  AddressLayout,
  CorridorSideConfig,
  EncodedCatalogRow,
  EncodingMode,
  buildChestManifests,
  verifyHallMatchesChests,
} from '../utils/encoder';
import {
  buildHallSlices,
  computeHallChecklistCounts,
  isSliceFullyChecked,
} from '../utils/slices';

interface HallSlicesViewProps {
  rows: EncodedCatalogRow[];
  layout: AddressLayout;
  corridorConfig: CorridorSideConfig;
  mode: EncodingMode;
  checkedIds: Record<string, boolean>;
  onToggleItem: (itemId: string) => void;
  onSetItemsChecked: (itemIds: string[], checked: boolean) => void;
  onClearChecklist: () => void;
  onSwitchToCorridorSide: () => void;
}

export function HallSlicesView({
  rows,
  layout,
  corridorConfig,
  mode,
  checkedIds,
  onToggleItem,
  onSetItemsChecked,
  onClearChecklist,
  onSwitchToCorridorSide,
}: HallSlicesViewProps) {
  const [corridorFilter, setCorridorFilter] = useState<'all' | 1 | 2>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'remaining' | 'done'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const leftBit = corridorConfig.leftBit;
  const rightBit = leftBit === '0' ? '1' : '0';

  const slices = useMemo(
    () => buildHallSlices(rows, corridorConfig),
    [rows, corridorConfig]
  );
  const chestVerification = useMemo(() => {
    const manifests = buildChestManifests(rows);
    return verifyHallMatchesChests(rows, manifests, mode);
  }, [rows, mode]);
  const hallCounts = useMemo(
    () => computeHallChecklistCounts(rows, checkedIds),
    [rows, checkedIds]
  );

  const totalChecked = useMemo(
    () => rows.filter((r) => Boolean(checkedIds[r.id])).length,
    [rows, checkedIds]
  );
  const completedSlicesCount = useMemo(
    () => slices.filter((s) => isSliceFullyChecked(s, checkedIds)).length,
    [slices, checkedIds]
  );

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const visibleSlices = useMemo(() => {
    return slices
      .filter((slice) => corridorFilter === 'all' || slice.corridorNumber === corridorFilter)
      .filter((slice) => {
        const done = isSliceFullyChecked(slice, checkedIds);
        if (statusFilter === 'remaining') return !done;
        if (statusFilter === 'done') return done;
        return true;
      })
      .filter((slice) => {
        if (!normalizedQuery) return true;
        return (
          slice.sharedPrefix7.includes(normalizedQuery) ||
          String(slice.sliceNumber) === normalizedQuery ||
          (slice.leftItem?.itemName.toLowerCase().includes(normalizedQuery) ?? false) ||
          (slice.rightItem?.itemName.toLowerCase().includes(normalizedQuery) ?? false) ||
          (slice.leftItem?.code8.includes(normalizedQuery) ?? false) ||
          (slice.rightItem?.code8.includes(normalizedQuery) ?? false)
        );
      });
  }, [slices, corridorFilter, statusFilter, checkedIds, normalizedQuery]);

  const handleCopyPrefix = async (sliceKey: string, code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedKey(sliceKey);
      setTimeout(() => setCopiedKey((prev) => (prev === sliceKey ? null : prev)), 1500);
    } catch {
      // Clipboard API unavailable
    }
  };

  const corridor1Count = slices.filter((s) => s.corridorNumber === 1).length;
  const corridor2Count = slices.filter((s) => s.corridorNumber === 2).length;
  const progressPct = rows.length > 0 ? Math.round((totalChecked / rows.length) * 100) : 0;

  return (
    <section aria-labelledby="hall-slices-heading" className="space-y-5">
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 id="hall-slices-heading" className="text-2xl font-bold tracking-tight text-slate-900">
            Hall Slices &amp; Item Checklist
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Each opposite pair (such as Stone &amp; Sand or Oak Log &amp; Redstone) appears once with its 7 left bits and the far-right bit (<span className="font-mono font-semibold text-teal-700">{leftBit}</span> Left / <span className="font-mono font-semibold text-teal-700">{rightBit}</span> Right). Cross off every hall item as you build it.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {totalChecked > 0 && !confirmReset && (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Clear Checklist</span>
            </button>
          )}
          {confirmReset && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onClearChecklist();
                  setConfirmReset(false);
                }}
                className="rounded-lg bg-red-700 px-3 py-2 text-xs font-semibold text-white hover:bg-red-800 whitespace-nowrap cursor-pointer"
              >
                Confirm Clear ({totalChecked})
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>

      {layout === 'section-prefix' && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-950 sm:flex-row sm:items-center sm:justify-between"
        >
          <span>
            You are currently in Legacy 2-Bit Prefix mode, where opposite wall items do not share the same 7 left bits. Switch back to 4-Section Suffix mode to align every slice.
          </span>
          <button
            type="button"
            onClick={onSwitchToCorridorSide}
            className="rounded-lg border border-amber-400 bg-white px-3 py-1.5 font-semibold text-amber-950 hover:bg-amber-100 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Switch to 4-Section Suffix
          </button>
        </div>
      )}

      {/* Checklist Progress Summary */}
      <div
        data-testid="checklist-progress-card"
        className="rounded-xl border border-slate-200 bg-white px-4 py-3.5 sm:px-5"
      >
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-xs">
            <span className="text-sm font-bold font-mono text-slate-900">
              {totalChecked} / {rows.length} items done
            </span>
            <span className="text-slate-300" aria-hidden="true">·</span>
            <span className="font-mono text-slate-600">
              {completedSlicesCount} / {slices.length} slices complete
            </span>
            <span className="text-slate-300" aria-hidden="true">·</span>
            <span
              data-testid="chest-hall-sync-status"
              className={`font-mono font-semibold ${
                chestVerification.isSynced ? 'text-teal-700' : 'text-red-700'
              }`}
            >
              Chest sync: {chestVerification.matched}/{chestVerification.total} matched
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
            {hallCounts.map((hc) => (
              <span key={hc.hallId} className="whitespace-nowrap">
                <span className="font-medium text-slate-800">{hc.hallName}:</span>{' '}
                <span className="font-mono font-semibold text-teal-700">
                  {hc.checked}/{hc.total}
                </span>
              </span>
            ))}
          </div>
        </div>

        <div className="mt-2.5 h-2 w-full overflow-hidden rounded bg-slate-100">
          <div
            className="h-full bg-teal-700 transition-all"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-3.5 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <div
            role="tablist"
            aria-label="Filter slices by corridor"
            className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={corridorFilter === 'all'}
              onClick={() => setCorridorFilter('all')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                corridorFilter === 'all'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All Slices ({slices.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={corridorFilter === 1}
              onClick={() => setCorridorFilter(1)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                corridorFilter === 1
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Corridor 1 · Halls 1 &amp; 2 ({corridor1Count})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={corridorFilter === 2}
              onClick={() => setCorridorFilter(2)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                corridorFilter === 2
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Corridor 2 · Halls 3 &amp; 4 ({corridor2Count})
            </button>
          </div>

          <div
            role="tablist"
            aria-label="Filter slices by completion status"
            className="flex items-center gap-1 rounded-lg bg-slate-100 p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={statusFilter === 'all'}
              onClick={() => setStatusFilter('all')}
              className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                statusFilter === 'all'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={statusFilter === 'remaining'}
              onClick={() => setStatusFilter('remaining')}
              className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                statusFilter === 'remaining'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Remaining
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={statusFilter === 'done'}
              onClick={() => setStatusFilter('done')}
              className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                statusFilter === 'done'
                  ? 'bg-white text-teal-800 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Crossed Off
            </button>
          </div>
        </div>

        <div className="relative w-full xl:w-64">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <label htmlFor="hall-slices-search" className="sr-only">
            Search slices, items, or codes
          </label>
          <input
            id="hall-slices-search"
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search item, slice #, or code..."
            className="w-full rounded-lg border border-slate-300 bg-white py-1.5 pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-teal-700 focus:outline-none"
          />
        </div>
      </div>

      {/* Deduplicated Hall Slices + Per-Item Checklist Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        {visibleSlices.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
            <p className="text-sm font-medium text-slate-900">
              {statusFilter === 'remaining' && totalChecked === rows.length
                ? 'All hall items have been crossed off'
                : 'No hall slices match your current filter'}
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setCorridorFilter('all');
                setStatusFilter('all');
              }}
              className="mt-4 rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-600">
                  <th scope="col" className="px-3.5 py-2.5 font-mono whitespace-nowrap">
                    Corridor &amp; Slice
                  </th>
                  <th scope="col" className="px-3.5 py-2.5 whitespace-nowrap">
                    Slice Code (Left → Right · Flip Bit Far Right)
                  </th>
                  <th scope="col" className="px-3.5 py-2.5 whitespace-nowrap">
                    Left Wall (Far-Right Bit {leftBit})
                  </th>
                  <th scope="col" className="px-3.5 py-2.5 whitespace-nowrap">
                    Right Wall (Far-Right Bit {rightBit})
                  </th>
                  <th scope="col" className="px-3.5 py-2.5 text-right whitespace-nowrap">
                    Slice Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visibleSlices.map((slice) => {
                  const sliceDone = isSliceFullyChecked(slice, checkedIds);
                  const leftChecked = Boolean(slice.leftItem && checkedIds[slice.leftItem.id]);
                  const rightChecked = Boolean(slice.rightItem && checkedIds[slice.rightItem.id]);
                  const sliceItemIds = [
                    ...(slice.leftItem ? [slice.leftItem.id] : []),
                    ...(slice.rightItem ? [slice.rightItem.id] : []),
                  ];
                  const isCopied = copiedKey === slice.sliceKey;

                  return (
                    <tr
                      key={slice.sliceKey}
                      data-testid={`slice-row-${slice.sliceKey}`}
                      className={`transition-colors ${
                        sliceDone ? 'bg-slate-50/80' : 'hover:bg-slate-50/60'
                      }`}
                    >
                      <td className="px-3.5 py-3 align-top whitespace-nowrap font-mono">
                        <div className="font-semibold text-slate-900">
                          C{slice.corridorNumber} · Slot #{slice.hallSlot}
                        </div>
                        <div className="mt-0.5 text-[11px] font-sans text-slate-500">
                          {slice.corridorNumber === 1 ? 'Halls 1 & 2' : 'Halls 3 & 4'}
                        </div>
                      </td>

                      <td className="px-3.5 py-3 align-top whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          {slice.isOverflowFallback ? (
                            <span className="font-mono text-sm font-bold tracking-wide">
                              <span className={sliceDone ? 'line-through text-slate-400' : 'text-slate-900'}>
                                {slice.sharedPrefix7}
                              </span>
                              <span className="text-amber-700">
                                {slice.leftItem?.sideBit ?? slice.rightBit}
                              </span>
                            </span>
                          ) : (
                            <span className="font-mono text-sm font-bold tracking-wide">
                              <span className={sliceDone ? 'line-through text-slate-400' : 'text-slate-900'}>
                                {slice.sharedPrefix7}
                              </span>
                              <span className="ml-0.5 text-teal-700">
                                [{slice.leftBit}/{slice.rightBit}]
                              </span>
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              handleCopyPrefix(
                                slice.sliceKey,
                                slice.isOverflowFallback && slice.leftItem
                                  ? slice.leftItem.code8
                                  : slice.sharedPrefix7
                              )
                            }
                            aria-label={`Copy slice code ${slice.isOverflowFallback && slice.leftItem ? slice.leftItem.code8 : slice.sharedPrefix7}`}
                            className="rounded p-1 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 cursor-pointer"
                          >
                            {isCopied ? (
                              <Check className="h-3 w-3 text-teal-700" aria-hidden="true" />
                            ) : (
                              <Copy className="h-3 w-3" aria-hidden="true" />
                            )}
                          </button>
                        </div>
                        <div className="mt-0.5 font-mono text-[11px] text-slate-500">
                          {slice.isOverflowFallback
                            ? 'Uses spare 00000001 (00000000 uses 0 chests)'
                            : layout === 'section-suffix'
                              ? `${slice.sliceBits} (6b Slice) · ${slice.corridorBit} (C${slice.corridorNumber}) · ${slice.leftBit}/${slice.rightBit} (Side)`
                              : `${slice.corridorBit} (C${slice.corridorNumber}) + ${slice.sliceBits} (#${slice.sliceNumber}) + ${slice.leftBit}/${slice.rightBit}`}
                        </div>
                      </td>

                      <td className="px-3.5 py-3 align-top min-w-[220px]">
                        {slice.leftItem ? (
                          <label className="flex items-start gap-2.5 cursor-pointer select-none">
                            <input
                              type="checkbox"
                              checked={leftChecked}
                              onChange={() => onToggleItem(slice.leftItem!.id)}
                              aria-label={`Cross off ${slice.leftItem.itemName} (${slice.leftItem.hallName})`}
                              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-teal-700 accent-teal-700 cursor-pointer shrink-0"
                            />
                            <div className="min-w-0">
                              <div
                                className={`font-semibold ${
                                  leftChecked
                                    ? 'line-through text-slate-400'
                                    : 'text-slate-900'
                                }`}
                              >
                                {slice.leftItem.itemName}
                              </div>
                              <div className="mt-0.5 font-mono text-[11px] text-slate-500">
                                {slice.leftItem.hallName} · {slice.leftItem.code8}
                              </div>
                              <div className="mt-0.5 font-mono text-[11px] text-slate-400">
                                {slice.leftItem.placementSummary}
                              </div>
                            </div>
                          </label>
                        ) : (
                          <div className="text-slate-400 font-mono text-[11px]">
                            Spare Left slot ({slice.sharedPrefix7}{slice.leftBit})
                          </div>
                        )}
                      </td>

                      <td className="px-3.5 py-3 align-top min-w-[220px]">
                        {slice.rightItem ? (
                          <label className="flex items-start gap-2.5 cursor-pointer select-none">
                            <input
                              type="checkbox"
                              checked={rightChecked}
                              onChange={() => onToggleItem(slice.rightItem!.id)}
                              aria-label={`Cross off ${slice.rightItem.itemName} (${slice.rightItem.hallName})`}
                              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-teal-700 accent-teal-700 cursor-pointer shrink-0"
                            />
                            <div className="min-w-0">
                              <div
                                className={`font-semibold ${
                                  rightChecked
                                    ? 'line-through text-slate-400'
                                    : 'text-slate-900'
                                }`}
                              >
                                {slice.rightItem.itemName}
                              </div>
                              <div className="mt-0.5 font-mono text-[11px] text-slate-500">
                                {slice.rightItem.hallName} · {slice.rightItem.code8}
                              </div>
                              <div className="mt-0.5 font-mono text-[11px] text-slate-400">
                                {slice.rightItem.placementSummary}
                              </div>
                            </div>
                          </label>
                        ) : (
                          <div className="text-slate-400 font-mono text-[11px]">
                            {slice.isOverflowFallback
                              ? 'Spare slot (00000001 used by Brown Wool)'
                              : `Spare Right slot (${slice.sharedPrefix7}${slice.rightBit})`}
                          </div>
                        )}
                      </td>

                      <td className="px-3.5 py-3 align-top text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onSetItemsChecked(sliceItemIds, !sliceDone)}
                          className={`rounded-md border px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                            sliceDone
                              ? 'border-teal-200 bg-teal-50 text-teal-800 hover:bg-teal-100'
                              : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          {sliceDone ? 'Undo Slice' : 'Check Slice'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
