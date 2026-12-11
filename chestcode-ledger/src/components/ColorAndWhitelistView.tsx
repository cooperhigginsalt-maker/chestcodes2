import { Check, Copy, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { StorageItemInput } from '../data/items';
import {
  StxTagFormat,
  buildColorCategories,
  buildWhitelistGroups,
  formatAllStxLists,
  formatStxListCommand,
} from '../utils/colorAndWhitelist';

interface ColorAndWhitelistViewProps {
  items: StorageItemInput[];
}

type SectionFilter = 'all' | 'colors' | 'whitelists';

export function ColorAndWhitelistView({ items }: ColorAndWhitelistViewProps) {
  const [sectionFilter, setSectionFilter] = useState<SectionFilter>('all');
  const [copyFormat, setCopyFormat] = useState<StxTagFormat>('stx-command');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedTarget, setCopiedTarget] = useState<string | null>(null);

  const colorCategories = useMemo(() => buildColorCategories(items), [items]);
  const whitelistGroups = useMemo(() => buildWhitelistGroups(items), [items]);
  const normalizedQuery = searchQuery.trim().toLowerCase();

  const visibleColors = useMemo(() => {
    if (!normalizedQuery) return colorCategories;
    return colorCategories
      .map((bucket) => {
        const headerMatches =
          bucket.label.toLowerCase().includes(normalizedQuery) ||
          bucket.listName.includes(normalizedQuery);
        if (headerMatches) return bucket;
        return {
          ...bucket,
          items: bucket.items.filter(
            (item) =>
              item.itemId.includes(normalizedQuery) ||
              item.itemName.toLowerCase().includes(normalizedQuery)
          ),
        };
      })
      .filter((bucket) => bucket.items.length > 0);
  }, [colorCategories, normalizedQuery]);

  const visibleWhitelists = useMemo(() => {
    if (!normalizedQuery) return whitelistGroups;
    return whitelistGroups
      .map((group) => {
        const headerMatches =
          group.label.toLowerCase().includes(normalizedQuery) ||
          group.listName.includes(normalizedQuery);
        if (headerMatches) return group;
        return {
          ...group,
          items: group.items.filter(
            (item) =>
              item.itemId.includes(normalizedQuery) ||
              item.itemName.toLowerCase().includes(normalizedQuery) ||
              item.color.includes(normalizedQuery)
          ),
        };
      })
      .filter((group) => group.items.length > 0);
  }, [whitelistGroups, normalizedQuery]);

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

  const handleCopyAllColors = () => {
    void copyText(formatAllStxLists(colorCategories, copyFormat), 'all-colors');
  };

  const handleCopyAllWhitelists = () => {
    void copyText(formatAllStxLists(whitelistGroups, copyFormat), 'all-whitelists');
  };

  const showColorsSection = sectionFilter === 'all' || sectionFilter === 'colors';
  const showWhitelistsSection = sectionFilter === 'all' || sectionFilter === 'whitelists';

  const hasVisibleResults =
    (showColorsSection && visibleColors.length > 0) ||
    (showWhitelistsSection && visibleWhitelists.length > 0);

  const tagPrefix = copyFormat === 'stx-command-minecraft' ? 'minecraft:' : '';

  return (
    <section aria-labelledby="color-whitelist-heading" className="space-y-6">
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1
            id="color-whitelist-heading"
            className="text-2xl font-bold tracking-tight text-slate-900"
          >
            16 Color Categories &amp; 5 Equal Whitelists
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            All <span className="font-mono font-semibold text-slate-900">{items.length}</span>{' '}
            remote bulk items sorted across 16 Minecraft color lists and split into 5 equal groups (
            <span className="font-mono text-xs text-slate-800">whitelist1–whitelist5</span>) in{' '}
            <code className="font-mono text-xs text-slate-800">
              /stx item_list create &lt;name&gt; items ...
            </code>{' '}
            format.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleCopyAllColors}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copiedTarget === 'all-colors' ? (
              <>
                <Check className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
                <span>Copied All 16 Colors</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Copy All 16 Colors</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleCopyAllWhitelists}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copiedTarget === 'all-whitelists' ? (
              <>
                <Check className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
                <span>Copied All 5 Whitelists</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Copy All 5 Whitelists</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Controls Toolbar */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-3.5 lg:flex-row lg:items-center lg:justify-between">
        <div
          role="tablist"
          aria-label="Filter sections"
          className="inline-flex flex-wrap rounded-lg border border-slate-200 bg-slate-50 p-0.5"
        >
          {(
            [
              { id: 'all', label: 'All (16 + 5)' },
              { id: 'colors', label: '16 Color Categories' },
              { id: 'whitelists', label: '5 Equal Whitelists' },
            ] as const
          ).map((tab) => {
            const active = sectionFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSectionFilter(tab.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  active ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative w-full sm:w-64">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <label htmlFor="color-whitelist-search" className="sr-only">
              Filter color categories and whitelist groups
            </label>
            <input
              id="color-whitelist-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Find item tag, color, or whitelist..."
              className="w-full rounded-lg border border-slate-300 bg-white py-1.5 pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-teal-700 focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-between gap-2 sm:justify-start shrink-0">
            <label
              htmlFor="stx-tag-format"
              className="text-xs font-medium text-slate-600 whitespace-nowrap"
            >
              Copy format
            </label>
            <select
              id="stx-tag-format"
              value={copyFormat}
              onChange={(e) => setCopyFormat(e.target.value as StxTagFormat)}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:border-teal-700 focus:outline-none"
            >
              <option value="stx-command">/stx command (item_id tags)</option>
              <option value="stx-command-minecraft">/stx command (minecraft:id tags)</option>
              <option value="ids-space">Space-separated tags only</option>
            </select>
          </div>
        </div>
      </div>

      {!hasVisibleResults ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white px-6 py-14 text-center">
          <p className="text-sm font-medium text-slate-900">
            No color categories or whitelist groups match &ldquo;{searchQuery}&rdquo;
          </p>
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            className="mt-4 rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            Clear Search
          </button>
        </div>
      ) : (
        <div className="space-y-8">
          {/* 16 Color Categories */}
          {showColorsSection && visibleColors.length > 0 && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <h2 className="text-lg font-bold tracking-tight text-slate-900">
                    16 Color Categories
                  </h2>
                  <p className="text-xs text-slate-600">
                    Every bulk item assigned to one of the 16 Minecraft color categories (
                    <span className="font-mono font-semibold text-slate-800">
                      {colorCategories.reduce((sum, c) => sum + c.items.length, 0)}/{items.length}
                    </span>{' '}
                    items sorted).
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                {visibleColors.map((bucket) => {
                  const fullBucket =
                    colorCategories.find((c) => c.color === bucket.color) ?? bucket;
                  const commandPreview = formatStxListCommand(
                    fullBucket.listName,
                    fullBucket.items,
                    copyFormat
                  );
                  const copyKey = `color-${bucket.color}`;
                  const isCopied = copiedTarget === copyKey;

                  return (
                    <article
                      key={bucket.color}
                      data-testid={`color-card-${bucket.color}`}
                      className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white"
                    >
                      <div className="flex items-start justify-between gap-3 border-b border-slate-200 bg-slate-50 px-4 py-3">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 text-[11px] text-slate-500">
                            <span
                              className="inline-block h-3 w-3 shrink-0 rounded-xs border border-slate-300"
                              style={{ backgroundColor: bucket.swatchHex }}
                              aria-hidden="true"
                            />
                            <span className="font-mono font-semibold text-teal-700">
                              {fullBucket.items.length}{' '}
                              {fullBucket.items.length === 1 ? 'item' : 'items'}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono text-slate-600">{bucket.listName}</span>
                          </div>
                          <h3 className="mt-0.5 text-base font-bold text-slate-900">
                            {bucket.label}
                          </h3>
                        </div>

                        <button
                          type="button"
                          onClick={() => void copyText(commandPreview, copyKey)}
                          className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            isCopied
                              ? 'border-teal-700 bg-teal-700 text-white'
                              : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          {isCopied ? (
                            <>
                              <Check className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Copied {bucket.listName}</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Copy {bucket.listName}</span>
                            </>
                          )}
                        </button>
                      </div>

                      <div className="border-b border-slate-200 bg-slate-50/70 px-4 py-2.5">
                        <div className="font-mono text-[11px] leading-relaxed text-slate-700 break-words line-clamp-3 select-all">
                          {commandPreview}
                        </div>
                      </div>

                      <ol className="max-h-56 divide-y divide-slate-100 overflow-y-auto px-4 py-1 text-xs">
                        {bucket.items.map((item, idx) => (
                          <li
                            key={`${bucket.color}-${item.id}`}
                            className="flex items-center justify-between gap-3 py-1.5"
                          >
                            <div className="flex min-w-0 items-baseline gap-2">
                              <span className="w-5 shrink-0 text-right font-mono text-[11px] text-slate-400">
                                {idx + 1}
                              </span>
                              <span className="truncate font-mono font-medium text-slate-900">
                                {tagPrefix}
                                {item.itemId}
                              </span>
                            </div>
                            <span className="shrink-0 text-[11px] text-slate-500">
                              {item.itemName}
                            </span>
                          </li>
                        ))}
                      </ol>
                    </article>
                  );
                })}
              </div>
            </div>
          )}

          {/* 5 Equal Whitelist Groups */}
          {showWhitelistsSection && visibleWhitelists.length > 0 && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <h2 className="text-lg font-bold tracking-tight text-slate-900">
                    5 Equal Whitelist Groups
                  </h2>
                  <p className="text-xs text-slate-600">
                    All {items.length} bulk items split evenly into{' '}
                    <span className="font-mono font-semibold text-slate-800">
                      whitelist1–whitelist5
                    </span>{' '}
                    (
                    {whitelistGroups
                      .map((g) => g.items.length)
                      .join(' / ')}{' '}
                    items per group).
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                {visibleWhitelists.map((group) => {
                  const fullGroup =
                    whitelistGroups.find((g) => g.listName === group.listName) ?? group;
                  const commandPreview = formatStxListCommand(
                    fullGroup.listName,
                    fullGroup.items,
                    copyFormat
                  );
                  const copyKey = group.listName;
                  const isCopied = copiedTarget === copyKey;

                  return (
                    <article
                      key={group.listName}
                      data-testid={`whitelist-card-${group.listName}`}
                      className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white"
                    >
                      <div className="flex items-start justify-between gap-3 border-b border-slate-200 bg-slate-50 px-4 py-3">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 text-[11px] text-slate-500">
                            <span className="font-mono font-semibold text-teal-700">
                              {fullGroup.items.length} items
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{fullGroup.rangeLabel}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono text-slate-600">{group.listName}</span>
                          </div>
                          <h3 className="mt-0.5 text-base font-bold text-slate-900">
                            {group.label}
                          </h3>
                        </div>

                        <button
                          type="button"
                          onClick={() => void copyText(commandPreview, copyKey)}
                          className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            isCopied
                              ? 'border-teal-700 bg-teal-700 text-white'
                              : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          {isCopied ? (
                            <>
                              <Check className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Copied {group.listName}</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Copy {group.listName}</span>
                            </>
                          )}
                        </button>
                      </div>

                      <div className="border-b border-slate-200 bg-slate-50/70 px-4 py-2.5">
                        <div className="font-mono text-[11px] leading-relaxed text-slate-700 break-words line-clamp-3 select-all">
                          {commandPreview}
                        </div>
                      </div>

                      <ol className="max-h-56 divide-y divide-slate-100 overflow-y-auto px-4 py-1 text-xs">
                        {group.items.map((item, idx) => (
                          <li
                            key={`${group.listName}-${item.id}`}
                            className="flex items-center justify-between gap-3 py-1.5"
                          >
                            <div className="flex min-w-0 items-baseline gap-2">
                              <span className="w-5 shrink-0 text-right font-mono text-[11px] text-slate-400">
                                {idx + 1}
                              </span>
                              <span className="truncate font-mono font-medium text-slate-900">
                                {tagPrefix}
                                {item.itemId}
                              </span>
                            </div>
                            <span className="shrink-0 text-[11px] text-slate-500">
                              {item.itemName}
                            </span>
                          </li>
                        ))}
                      </ol>
                    </article>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
