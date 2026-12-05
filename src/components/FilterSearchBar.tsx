import React, {useRef} from 'react';
import {Search, X} from 'lucide-react';
import {CategorySuggestion} from '../engine/filterSearchEngine';
import {FilterCategoryId, FilterScope, FilterSortOption} from '../types/studio';

export const SORT_OPTIONS: {value: FilterSortOption; label: string}[] = [
  {value: 'default', label: 'Default'},
  {value: 'az', label: 'Alphabetical A–Z'},
  {value: 'recent', label: 'Most recently used'},
  {value: 'favorites', label: 'Favorites first'},
  {value: 'category', label: 'Category'},
  {value: 'newest', label: 'Recently added'},
];

interface FilterSearchBarProps {
  value: string;
  onChange: (next: string) => void;
  placeholder?: string;
  compact?: boolean;
  autoFocus?: boolean;
  matchCount?: number;
  className?: string;
}

export const FilterSearchBar: React.FC<FilterSearchBarProps> = ({
  value,
  onChange,
  placeholder = 'Search 500+ filters...',
  compact = false,
  autoFocus = false,
  matchCount,
  className = '',
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const hasValue = value.trim().length > 0;

  return (
    <div
      className={`group relative flex items-center rounded-xl border border-[#C7D2C9] bg-[#F7F9F7] transition-all duration-200 focus-within:border-[#78947D] focus-within:ring-2 focus-within:ring-[#78947D]/25 dark:border-[#303D34] dark:bg-[#101713] dark:focus-within:border-[#78947D] ${
        compact ? 'h-9 px-2.5' : 'h-10 px-3'
      } ${className}`}
    >
      <Search
        className={`shrink-0 text-[#6B776F] transition-colors duration-200 group-focus-within:text-[#536D5C] dark:text-[#7E8C81] dark:group-focus-within:text-[#B7C5B4] ${
          compact ? 'h-3.5 w-3.5' : 'h-4 w-4'
        }`}
      />
      <input
        ref={inputRef}
        type="text"
        value={value}
        autoFocus={autoFocus}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className={`w-full bg-transparent text-[#151D18] outline-none placeholder:text-[#7E8C81] dark:text-[#F1F0E8] dark:placeholder:text-[#7E8C81] ${
          compact ? 'px-2 text-xs' : 'px-2.5 text-xs sm:text-sm'
        }`}
      />
      {hasValue && typeof matchCount === 'number' && !compact && (
        <span className="mr-1.5 shrink-0 font-mono-tabular text-[11px] text-[#5A675F] dark:text-[#A7B2A8] whitespace-nowrap">
          {matchCount}
        </span>
      )}
      {hasValue && (
        <button
          type="button"
          onClick={() => {
            onChange('');
            inputRef.current?.focus();
          }}
          aria-label="Clear search"
          className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[#6B776F] transition-colors hover:bg-[#E8EFE9] hover:text-[#151D18] dark:text-[#A7B2A8] dark:hover:bg-[#1D3027] dark:hover:text-[#F1F0E8]"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
};

interface FilterEmptyStateProps {
  query: string;
  scope: FilterScope;
  scopeLabel: string;
  favoritesOnly?: boolean;
  suggestions: CategorySuggestion[];
  compact?: boolean;
  onClearSearch: () => void;
  onSearchAllCategories: () => void;
  onSelectCategory: (categoryId: FilterCategoryId) => void;
  onResetAll: () => void;
}

export const FilterEmptyState: React.FC<FilterEmptyStateProps> = ({
  query,
  scope,
  scopeLabel,
  favoritesOnly = false,
  suggestions,
  compact = false,
  onClearSearch,
  onSearchAllCategories,
  onSelectCategory,
  onResetAll,
}) => {
  const hasQuery = query.trim().length > 0;
  const isScoped = scope !== 'all' || favoritesOnly;

  return (
    <div
      className={`rounded-xl border border-dashed border-[#C7D2C9] bg-[#F7F9F7]/60 text-center dark:border-[#303D34] dark:bg-[#101713]/60 ${
        compact ? 'p-4 space-y-2.5' : 'p-7 space-y-3.5'
      }`}
    >
      <div className="space-y-1">
        <p className="text-sm font-semibold text-[#151D18] dark:text-[#F1F0E8]">
          No filters found
        </p>
        <p className="text-xs text-[#5A675F] dark:text-[#A7B2A8]">
          {hasQuery
            ? `No matches for "${query.trim()}" in ${scopeLabel}${favoritesOnly ? ' (Favorites only)' : ''}.`
            : scope === 'favorites'
              ? 'Tap the star icon on any filter to save it to Favorites.'
              : scope === 'recent'
                ? 'Filters you preview or apply will appear here.'
                : 'Try adjusting your active filter controls.'}
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2">
        {hasQuery && (
          <button
            type="button"
            onClick={onClearSearch}
            className="rounded-lg bg-[#536D5C] px-3 py-1.5 text-xs font-medium text-[#F1F0E8] transition-colors hover:bg-[#465E4F] dark:bg-[#78947D] dark:text-[#101713] dark:hover:bg-[#8AA68F] whitespace-nowrap"
          >
            Clear search
          </button>
        )}
        {hasQuery && isScoped && (
          <button
            type="button"
            onClick={onSearchAllCategories}
            className="rounded-lg border border-[#C7D2C9] px-3 py-1.5 text-xs font-medium text-[#2C3730] transition-colors hover:bg-[#E8EFE9] dark:border-[#303D34] dark:text-[#B7C5B4] dark:hover:bg-[#1D3027] whitespace-nowrap"
          >
            Search all categories
          </button>
        )}
        {!hasQuery && isScoped && (
          <button
            type="button"
            onClick={onResetAll}
            className="rounded-lg border border-[#C7D2C9] px-3 py-1.5 text-xs font-medium text-[#2C3730] transition-colors hover:bg-[#E8EFE9] dark:border-[#303D34] dark:text-[#B7C5B4] dark:hover:bg-[#1D3027] whitespace-nowrap"
          >
            Browse all filters
          </button>
        )}
      </div>

      {suggestions.length > 0 && (
        <div className="border-t border-[#E6ECE7] pt-3 dark:border-[#24332A]">
          <p className="mb-2 text-[11px] text-[#5A675F] dark:text-[#A7B2A8]">
            {hasQuery ? 'Matching or related categories' : 'Explore categories'}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-1.5">
            {suggestions.map((s) => (
              <button
                key={s.categoryId}
                type="button"
                onClick={() => onSelectCategory(s.categoryId)}
                className="rounded-lg border border-[#D6DDD7] bg-white px-2.5 py-1 text-[11px] font-medium text-[#2C3730] transition-colors hover:border-[#78947D] hover:bg-[#E8EFE9] dark:border-[#303D34] dark:bg-[#18221C] dark:text-[#B7C5B4] dark:hover:border-[#78947D] dark:hover:bg-[#1D3027] whitespace-nowrap"
              >
                {s.shortLabel}
                <span className="ml-1 font-mono-tabular text-[10px] text-[#6B776F] dark:text-[#7E8C81]">
                  {s.matchCount}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
