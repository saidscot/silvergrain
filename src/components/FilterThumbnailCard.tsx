import React, {useEffect, useRef, useState} from 'react';
import {Check, Star} from 'lucide-react';
import {filterThumbnailCache} from '../engine/filterThumbnailCache';
import {PresetItem} from '../types/studio';
import {HighlightText} from './HighlightText';

interface FilterThumbnailCardProps {
  filter: PresetItem;
  sourceImageUrl?: string;
  selected: boolean;
  isFavorite: boolean;
  thumbSize?: number;
  compact?: boolean;
  highlightQuery?: string;
  onSelect: () => void;
  onToggleFavorite?: () => void;
}

export const FilterThumbnailCard: React.FC<FilterThumbnailCardProps> = ({
  filter,
  sourceImageUrl,
  selected,
  isFavorite,
  thumbSize = 168,
  compact = false,
  highlightQuery,
  onSelect,
  onToggleFavorite,
}) => {
  const targetUrl = sourceImageUrl || filter.previewImageUrl;
  const cacheKey = `${targetUrl}|${filter.id}|${thumbSize}`;

  const [renderedSrc, setRenderedSrc] = useState<string | null>(
    () => filterThumbnailCache.getCached(cacheKey) || null
  );
  const cardRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const cached = filterThumbnailCache.getCached(cacheKey);
    if (cached) {
      setRenderedSrc(cached);
      return;
    }

    let cancelled = false;
    const node = cardRef.current;
    if (!node) return;

    const triggerRender = () => {
      filterThumbnailCache
        .requestThumbnail(filter.id, targetUrl, filter.params, thumbSize)
        .then((dataUrl) => {
          if (!cancelled) setRenderedSrc(dataUrl);
        });
    };

    if (typeof IntersectionObserver !== 'undefined') {
      const observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((e) => e.isIntersecting)) {
            observer.disconnect();
            triggerRender();
          }
        },
        {rootMargin: '160px'}
      );
      observer.observe(node);
      return () => {
        cancelled = true;
        observer.disconnect();
        filterThumbnailCache.cancelRequest(cacheKey);
      };
    } else {
      triggerRender();
      return () => {
        cancelled = true;
        filterThumbnailCache.cancelRequest(cacheKey);
      };
    }
  }, [cacheKey, filter.id, filter.params, targetUrl, thumbSize]);

  return (
    <div
      ref={cardRef}
      onClick={onSelect}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect();
        }
      }}
      className={`group relative flex flex-col overflow-hidden rounded-xl border text-left transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#78947D] ${
        selected
          ? 'border-[#78947D] bg-[#E8EFE9] ring-1 ring-[#78947D]/60 dark:border-[#78947D] dark:bg-[#1D3027]'
          : 'border-[#D6DDD7] bg-white hover:border-[#78947D]/60 dark:border-[#303D34] dark:bg-[#18221C] dark:hover:border-[#536D5C]'
      }`}
    >
      <div className={`relative w-full overflow-hidden bg-[#101713] ${compact ? 'aspect-square' : 'aspect-[4/3]'}`}>
        {renderedSrc ? (
          <img
            src={renderedSrc}
            alt={`${filter.name} filter preview`}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="h-full w-full animate-pulse bg-[#18221C]" />
        )}

        {selected && (
          <span
            aria-label="Selected filter"
            className="absolute left-1.5 top-1.5 inline-flex h-5 w-5 items-center justify-center rounded-md bg-[#78947D] text-[#101713]"
          >
            <Check className="h-3 w-3 stroke-[2.5]" />
          </span>
        )}

        {onToggleFavorite && (
          <button
            type="button"
            aria-label={isFavorite ? `Remove ${filter.name} from favorites` : `Favorite ${filter.name}`}
            onClick={(e) => {
              e.stopPropagation();
              onToggleFavorite();
            }}
            className={`absolute right-1.5 top-1.5 rounded-md p-1 backdrop-blur-sm transition-colors ${
              isFavorite
                ? 'bg-[#101713]/80 text-[#B7C5B4]'
                : 'bg-[#101713]/55 text-[#A7B2A8] opacity-0 group-hover:opacity-100 focus-visible:opacity-100 hover:text-[#F1F0E8]'
            }`}
          >
            <Star className={`h-3 w-3 ${isFavorite ? 'fill-current' : ''}`} />
          </button>
        )}
      </div>

      <div className={compact ? 'px-2 py-1.5' : 'px-2.5 py-2'}>
        <p
          className={`truncate font-medium ${compact ? 'text-[11px]' : 'text-xs'} ${
            selected
              ? 'text-[#151D18] dark:text-[#F1F0E8]'
              : 'text-[#2C3730] dark:text-[#F1F0E8]'
          }`}
        >
          <HighlightText text={filter.name} query={highlightQuery} />
        </p>
        {!compact && (
          <p className="mt-0.5 truncate text-[10px] text-[#6B776F] dark:text-[#A7B2A8]">
            <HighlightText
              text={filter.subcategory ? `${filter.collection} · ${filter.subcategory}` : filter.collection}
              query={highlightQuery}
            />
          </p>
        )}
      </div>
    </div>
  );
};
