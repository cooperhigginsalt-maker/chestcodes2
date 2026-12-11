import { Check, Copy, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { StorageItemInput } from '../data/items';
import {
  CategoryCopyFormat,
  buildCategorizedChests,
  formatAllCategoryChestsForCopy,
  formatCategoryChestForCopy,
} from '../utils/categories';

interface CategoryChestsViewProps {
  items: StorageItemInput[];
}

export function CategoryChestsView({ items }: CategoryChestsViewProps) {
  const [copyFormat, setCopyFormat] = useState<CategoryCopyFormat>('ids-space');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedTarget, setCopiedTarget] = useState<number | 'all' | null>(null);

  const summary = useMemo(() => buildCategorizedChests(items), [items]);
  const normalizedQuery = searchQuery.trim().toLowerCase();

  const visibleBuckets = useMemo(() => {
    if (!normalizedQuery) {
      return summary.buckets;
    }
    return summary.buckets
      .map((bucket) => ({
        ...bucket,
        items: bucket.items.filter(
          (item) =>
            item.itemId.includes(normalizedQuery) ||
            item.itemName.toLowerCase().includes(normalizedQuery)
        ),
      }))
      .filter((bucket) => bucket.items.length > 0);
  }, [summary.buckets, normalizedQuery]);

  const copyText = async (text: string, target: number | 'all') => {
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

  const handleCopyChest = (chestNumber: number) => {
    const bucket = summary.buckets.find((b) => b.chestNumber === chestNumber);
    if (!bucket) return;
    void copyText(formatCategoryChestForCopy(bucket, copyFormat), chestNumber);
  };

  const handleCopyAll = () => {
    void copyText(formatAllCategoryChestsForCopy(summary.buckets, copyFormat), 'all');
  };

  return (
    <section aria-labelledby="category-chests-heading" className="space-y-5">
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 id="category-chests-heading" className="text-2xl font-bold tracking-tight text-slate-900">
            4-Chest Categories (54 Slots Each)
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Item IDs grouped by Minecraft category with no binary codes. Four 54-slot chests hold{' '}
            <span className="font-mono font-semibold text-slate-900">
              {summary.fittedInFourChests}
            </span>{' '}
            of{' '}
            <span className="font-mono font-semibold text-slate-900">{summary.totalItems}</span>{' '}
            items
            {summary.overflowCount > 0
              ? ` (${summary.overflowCount} remaining items placed in Overflow Chest 5).`
              : '.'}
          </p>
        </div>

        <button
          type="button"
          onClick={handleCopyAll}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
        >
          {copiedTarget === 'all' ? (
            <>
              <Check className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
              <span>Copied All Chests</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Copy All Chests</span>
            </>
          )}
        </button>
      </div>

      {/* Format & Search Toolbar */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:w-64">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <label htmlFor="category-search" className="sr-only">
            Filter items across category chests
          </label>
          <input
            id="category-search"
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Find item or ID..."
            className="w-full rounded-lg border border-slate-300 bg-white py-1.5 pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-teal-700 focus:outline-none"
          />
        </div>

        <div className="flex items-center justify-between gap-2 sm:justify-start shrink-0">
          <label htmlFor="category-copy-format" className="text-xs font-medium text-slate-600 whitespace-nowrap">
            Copy format
          </label>
          <select
            id="category-copy-format"
            value={copyFormat}
            onChange={(e) => setCopyFormat(e.target.value as CategoryCopyFormat)}
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:border-teal-700 focus:outline-none"
          >
            <option value="ids-space">Space-separated item IDs</option>
            <option value="stx-command">/stx command (item id)</option>
            <option value="stx-command-minecraft">/stx command (minecraft:id)</option>
            <option value="ids-lines">One ID per line</option>
            <option value="ids-csv">Comma-separated IDs</option>
          </select>
        </div>
      </div>

      {/* Category Chest Grid */}
      {visibleBuckets.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white px-6 py-14 text-center">
          <p className="text-sm font-medium text-slate-900">No chests contain a matching item</p>
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            className="mt-4 rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            Clear Search
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {visibleBuckets.map((bucket) => {
            const fullBucket =
              summary.buckets.find((b) => b.chestNumber === bucket.chestNumber) ?? bucket;
            const copyPreview = formatCategoryChestForCopy(fullBucket, copyFormat);
            const isCopied = copiedTarget === bucket.chestNumber;

            return (
              <article
                key={bucket.chestNumber}
                data-testid={`category-chest-${bucket.chestNumber}`}
                className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white"
              >
                <div className="flex items-start justify-between gap-3 border-b border-slate-200 bg-slate-50 px-4 py-3.5">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
                      <span className="font-mono font-semibold text-teal-700">
                        {fullBucket.items.length}/{fullBucket.capacity} slots
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{bucket.isOverflow ? 'Overflow beyond 4 × 54' : '54-slot double chest'}</span>
                    </div>
                    <h2 className="mt-0.5 text-base font-bold text-slate-900">{bucket.title}</h2>
                    <p className="mt-0.5 text-xs text-slate-600">{bucket.subtitle}</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleCopyChest(bucket.chestNumber)}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isCopied
                        ? 'border-teal-700 bg-teal-700 text-white'
                        : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {isCopied ? (
                      <>
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Copied {fullBucket.items.length}</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Copy Chest {bucket.chestNumber}</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Copyable text block preview */}
                <div className="border-b border-slate-200 bg-slate-50/70 px-4 py-2.5">
                  <div className="font-mono text-[11px] leading-relaxed text-slate-700 break-words line-clamp-3">
                    {copyPreview}
                  </div>
                </div>

                {/* Item ID list */}
                <ol className="max-h-72 divide-y divide-slate-100 overflow-y-auto px-4 py-1 text-xs">
                  {bucket.items.map((item, idx) => (
                    <li
                      key={`${bucket.chestNumber}-${item.id}`}
                      className="flex items-center justify-between gap-3 py-1.5"
                    >
                      <div className="flex min-w-0 items-baseline gap-2">
                        <span className="w-5 shrink-0 text-right font-mono text-[11px] text-slate-400">
                          {idx + 1}
                        </span>
                        <span className="truncate font-mono font-medium text-slate-900">
                          {item.itemId}
                        </span>
                      </div>
                      <span className="shrink-0 text-[11px] text-slate-500">{item.itemName}</span>
                    </li>
                  ))}
                </ol>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
