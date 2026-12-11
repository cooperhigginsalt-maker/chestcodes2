import { Check, Copy, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  CodeGroupCopyFormat,
  EncoderCodeEntry,
  EncoderSuffixGroup,
  TWO_BIT_SUFFIXES,
  TwoBitSuffix,
  buildAllEncoderCodesByLast2Bits,
  formatAllCodeGroupsForCopy,
  formatCodeGroupForCopy,
} from '../utils/codeLookup';
import { ENCODING_MODE_INFO, EncodedCatalogRow, EncodingMode } from '../utils/encoder';

interface CodesBySuffixViewProps {
  rows: EncodedCatalogRow[];
  mode: EncodingMode;
}

type ScopeFilter = 'all' | 'assigned' | 'spare';

export function CodesBySuffixView({ rows, mode }: CodesBySuffixViewProps) {
  const [scope, setScope] = useState<ScopeFilter>('all');
  const [suffixFilter, setSuffixFilter] = useState<'all' | TwoBitSuffix>('all');
  const [copyFormat, setCopyFormat] = useState<CodeGroupCopyFormat>('table');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedTarget, setCopiedTarget] = useState<string | null>(null);

  const groups = useMemo(() => buildAllEncoderCodesByLast2Bits(rows, mode), [rows, mode]);
  const normalizedQuery = searchQuery.trim().toLowerCase();

  const visibleGroups = useMemo(() => {
    const result: Array<{ group: EncoderSuffixGroup; entries: EncoderCodeEntry[] }> = [];

    for (const group of groups) {
      if (suffixFilter !== 'all' && group.suffix2 !== suffixFilter) {
        continue;
      }

      const entries = group.entries.filter((entry) => {
        if (scope === 'assigned' && !entry.assignedRow) return false;
        if (scope === 'spare' && entry.assignedRow) return false;

        if (!normalizedQuery) return true;
        const itemMatch =
          entry.assignedRow &&
          (entry.assignedRow.itemName.toLowerCase().includes(normalizedQuery) ||
            entry.assignedRow.hallName.toLowerCase().includes(normalizedQuery));
        return (
          entry.code8.includes(normalizedQuery) ||
          entry.placementSummary.toLowerCase().includes(normalizedQuery) ||
          Boolean(itemMatch)
        );
      });

      if (entries.length > 0) {
        result.push({ group, entries });
      }
    }

    return result;
  }, [groups, suffixFilter, scope, normalizedQuery]);

  const totalVisibleCodes = useMemo(
    () => visibleGroups.reduce((sum, g) => sum + g.entries.length, 0),
    [visibleGroups]
  );
  const totalAssignedCount = useMemo(
    () => groups.reduce((sum, g) => sum + g.assignedCount, 0),
    [groups]
  );
  const totalSpareCount = 255 - totalAssignedCount;

  const copyText = async (text: string, target: string) => {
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
    setCopiedTarget(target);
    setTimeout(() => setCopiedTarget((prev) => (prev === target ? null : prev)), 1800);
  };

  const handleCopyGroup = (group: EncoderSuffixGroup, entries: EncoderCodeEntry[]) => {
    void copyText(formatCodeGroupForCopy(group, entries, copyFormat), group.suffix2);
  };

  const handleCopyAll = () => {
    void copyText(formatAllCodeGroupsForCopy(visibleGroups, copyFormat), 'all');
  };

  return (
    <section aria-labelledby="codes-by-suffix-heading" className="space-y-5">
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1
            id="codes-by-suffix-heading"
            className="text-2xl font-bold tracking-tight text-slate-900"
          >
            All 8-Bit Encoder Codes (Grouped by Last 2 Bits)
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            All <span className="font-mono font-semibold text-slate-900">255</span> valid 8-bit
            codes (<span className="font-mono text-xs text-slate-800">00000001–11111111</span>;{' '}
            <span className="font-mono text-xs text-slate-800">00000000</span> uses 0 chests) under{' '}
            <span className="font-medium text-slate-800">{ENCODING_MODE_INFO[mode].shortFormula}</span>
            , grouped by bits 7–8 (<span className="font-mono text-xs text-teal-700">00 / 01 / 10 / 11</span>).
          </p>
        </div>

        <button
          type="button"
          onClick={handleCopyAll}
          disabled={visibleGroups.length === 0}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
        >
          {copiedTarget === 'all' ? (
            <>
              <Check className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
              <span>Copied {totalVisibleCodes} Codes</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Copy All Visible ({totalVisibleCodes})</span>
            </>
          )}
        </button>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {groups.map((group) => {
          const isSelected = suffixFilter === group.suffix2;
          return (
            <button
              key={group.suffix2}
              type="button"
              onClick={() =>
                setSuffixFilter((prev) => (prev === group.suffix2 ? 'all' : group.suffix2))
              }
              data-testid={`suffix-summary-${group.suffix2}`}
              className={`rounded-xl border px-4 py-3 text-left transition-colors cursor-pointer ${
                isSelected
                  ? 'border-teal-700 bg-teal-50/60'
                  : 'border-slate-200 bg-white hover:border-slate-300'
              }`}
            >
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-mono text-base font-bold text-slate-900">
                  ······<span className="text-teal-700">{group.suffix2}</span>
                </span>
                <span className="font-mono text-xs font-semibold text-slate-700">
                  {group.totalPossible} codes
                </span>
              </div>
              <div className="mt-1 text-[11px] text-slate-600">{group.originDescription}</div>
              <div className="mt-0.5 font-mono text-[11px] text-slate-500">
                {group.assignedCount} assigned · {group.totalPossible - group.assignedCount} spare
              </div>
            </button>
          );
        })}
      </div>

      {/* Filter & Copy Toolbar */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-3.5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <div
            role="tablist"
            aria-label="Filter code assignment status"
            className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5"
          >
            {(
              [
                { id: 'all', label: 'All 255 Codes' },
                { id: 'assigned', label: `Assigned Items (${totalAssignedCount})` },
                { id: 'spare', label: `Spare (${totalSpareCount})` },
              ] as const
            ).map((tab) => {
              const active = scope === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setScope(tab.id)}
                  className={`rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    active ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div
            role="tablist"
            aria-label="Filter by last 2 bits"
            className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5"
          >
            <button
              type="button"
              role="tab"
              aria-selected={suffixFilter === 'all'}
              onClick={() => setSuffixFilter('all')}
              className={`rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                suffixFilter === 'all'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All 4
            </button>
            {TWO_BIT_SUFFIXES.map((sfx) => {
              const active = suffixFilter === sfx;
              return (
                <button
                  key={sfx}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSuffixFilter(sfx)}
                  className={`rounded-md px-2.5 py-1.5 font-mono text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    active ? 'bg-white text-teal-800 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {sfx}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative w-full sm:w-56">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <label htmlFor="codes-suffix-search" className="sr-only">
              Search 8-bit codes, chests, or items
            </label>
            <input
              id="codes-suffix-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search code, chest, or item..."
              className="w-full rounded-lg border border-slate-300 bg-white py-1.5 pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-teal-700 focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-between gap-2 sm:justify-start shrink-0">
            <label
              htmlFor="codes-copy-format"
              className="text-xs font-medium text-slate-600 whitespace-nowrap"
            >
              Copy format
            </label>
            <select
              id="codes-copy-format"
              value={copyFormat}
              onChange={(e) => setCopyFormat(e.target.value as CodeGroupCopyFormat)}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:border-teal-700 focus:outline-none"
            >
              <option value="table">Code + Chests + Item</option>
              <option value="codes-lines">8-bit codes (one per line)</option>
              <option value="codes-space">8-bit codes (space-separated)</option>
            </select>
          </div>
        </div>
      </div>

      {/* 4 Grouped Panels */}
      {visibleGroups.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white px-6 py-14 text-center">
          <p className="text-sm font-medium text-slate-900">No codes match your filters</p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setScope('all');
              setSuffixFilter('all');
            }}
            className="mt-4 rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {visibleGroups.map(({ group, entries }) => {
            const isCopied = copiedTarget === group.suffix2;
            return (
              <article
                key={group.suffix2}
                data-testid={`suffix-group-${group.suffix2}`}
                className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white"
              >
                <div className="flex items-start justify-between gap-3 border-b border-slate-200 bg-slate-50 px-4 py-3.5">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                      <span className="font-mono font-semibold text-teal-700">
                        {entries.length} {entries.length === 1 ? 'code' : 'codes'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{group.originDescription}</span>
                    </div>
                    <h2 className="mt-0.5 text-base font-bold text-slate-900">
                      Last 2 Bits:{' '}
                      <span className="font-mono text-teal-700">{group.suffix2}</span>
                    </h2>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleCopyGroup(group, entries)}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isCopied
                        ? 'border-teal-700 bg-teal-700 text-white'
                        : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {isCopied ? (
                      <>
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Copied {entries.length}</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Copy {group.suffix2}</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="max-h-96 overflow-y-auto">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead className="sticky top-0 border-b border-slate-200 bg-slate-50/95 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                      <tr>
                        <th className="px-3 py-2">#</th>
                        <th className="px-3 py-2">8-Bit Code</th>
                        <th className="px-3 py-2">Chest Placement</th>
                        <th className="px-3 py-2">Assigned Item</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {entries.map((entry, idx) => (
                        <tr key={entry.code8} className="hover:bg-slate-50/80">
                          <td className="px-3 py-1.5 font-mono text-[11px] text-slate-400">
                            {idx + 1}
                          </td>
                          <td className="px-3 py-1.5 font-mono font-medium whitespace-nowrap">
                            <span className="text-slate-900">{entry.prefix6}</span>
                            <span className="font-bold text-teal-700">{entry.suffix2}</span>
                          </td>
                          <td className="px-3 py-1.5 font-mono text-[11px] text-slate-600">
                            {entry.placementSummary}
                          </td>
                          <td className="px-3 py-1.5 text-[11px]">
                            {entry.assignedRow ? (
                              <span className="font-medium text-slate-800">
                                {entry.assignedRow.hallName} · {entry.assignedRow.itemName}
                              </span>
                            ) : (
                              <span className="text-slate-400">Spare</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
