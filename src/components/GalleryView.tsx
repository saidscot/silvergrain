import React, {useMemo, useState} from 'react';
import {
  Search,
  Star,
  Trash2,
  Sliders,
  Download,
  FolderOpen,
  Info,
  X,
  Share2,
} from 'lucide-react';
import {StudioPhoto} from '../types/studio';

interface GalleryViewProps {
  photos: StudioPhoto[];
  onOpenInEditor: (photoId: string) => void;
  onToggleFavorite: (photoId: string) => Promise<void>;
  onDeletePhoto: (photoId: string) => Promise<void>;
  onTriggerImport: () => void;
}

type GalleryFilter = 'all' | 'favorites' | 'edited' | 'camera' | string;
type SortOrder = 'newest' | 'oldest' | 'name';

export const GalleryView: React.FC<GalleryViewProps> = ({
  photos,
  onOpenInEditor,
  onToggleFavorite,
  onDeletePhoto,
  onTriggerImport,
}) => {
  const [filter, setFilter] = useState<GalleryFilter>('all');
  const [sortOrder, setSortOrder] = useState<SortOrder>('newest');
  const [query, setQuery] = useState('');
  const [inspectedPhoto, setInspectedPhoto] = useState<StudioPhoto | null>(null);

  const albums = useMemo(() => {
    const set = new Set<string>();
    photos.forEach((p) => {
      if (p.album) set.add(p.album);
    });
    return Array.from(set);
  }, [photos]);

  const visiblePhotos = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = photos.filter((p) => {
      if (filter === 'favorites' && !p.favorite) return false;
      if (filter === 'edited' && p.updatedAt === p.createdAt && !p.activePresetId) return false;
      if (filter === 'camera' && p.sourceType !== 'camera') return false;
      if (
        filter !== 'all' &&
        filter !== 'favorites' &&
        filter !== 'edited' &&
        filter !== 'camera' &&
        p.album !== filter
      ) {
        return false;
      }

      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.album.toLowerCase().includes(q) ||
        (p.exif.model || '').toLowerCase().includes(q) ||
        (p.exif.lens || '').toLowerCase().includes(q)
      );
    });

    return filtered.sort((a, b) => {
      if (sortOrder === 'newest') return b.updatedAt - a.updatedAt;
      if (sortOrder === 'oldest') return a.createdAt - b.createdAt;
      return a.title.localeCompare(b.title);
    });
  }, [filter, photos, query, sortOrder]);

  const handleDownload = (photo: StudioPhoto) => {
    const a = document.createElement('a');
    a.href = photo.thumbnailDataUrl || photo.originalDataUrl;
    a.download = `${photo.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.jpg`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  const handleShare = async (photo: StudioPhoto) => {
    try {
      const res = await fetch(photo.thumbnailDataUrl || photo.originalDataUrl);
      const blob = await res.blob();
      const file = new File([blob], `${photo.title}.jpg`, {type: blob.type || 'image/jpeg'});
      if (navigator.canShare && navigator.canShare({files: [file]})) {
        await navigator.share({files: [file], title: photo.title});
      } else {
        handleDownload(photo);
      }
    } catch {
      handleDownload(photo);
    }
  };

  return (
    <div className="mx-auto max-w-[1440px] space-y-6 px-4 py-6 pb-24 md:px-6 md:pb-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#151D18] dark:text-[#F1F0E8]">
            Local Photograph Library
          </h1>
          <p className="mt-1 text-xs text-[#5A675F] dark:text-[#A7B2A8] font-mono-tabular">
            {photos.length} stored locally · Offline IndexedDB storage
          </p>
        </div>

        <button
          type="button"
          onClick={onTriggerImport}
          className="inline-flex items-center gap-2 rounded-lg bg-[#536D5C] px-4 py-2 text-xs font-medium text-[#F1F0E8] hover:bg-[#465E4F] dark:bg-[#78947D] dark:text-[#101713] dark:hover:bg-[#8AA68F] transition-colors"
        >
          <FolderOpen className="h-3.5 w-3.5" />
          Import Photographs
        </button>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#D6DDD7] bg-white p-3 dark:border-[#303D34] dark:bg-[#18221C]">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          {[
            {id: 'all', label: 'All'},
            {id: 'favorites', label: 'Favorites'},
            {id: 'edited', label: 'Edited'},
            {id: 'camera', label: 'Camera'},
            ...albums.map((a) => ({id: a, label: a})),
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                filter === tab.id
                  ? 'bg-[#536D5C] text-[#F1F0E8] dark:bg-[#78947D] dark:text-[#101713]'
                  : 'text-[#5A675F] hover:bg-[#E8EFE9] dark:text-[#A7B2A8] dark:hover:bg-[#1D3027]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-56">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6B776F] dark:text-[#A7B2A8]" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search title, lens, camera..."
              className="w-full rounded-lg border border-[#D6DDD7] bg-transparent py-1.5 pl-8 pr-3 text-xs text-[#151D18] outline-none focus:border-[#78947D] dark:border-[#303D34] dark:text-[#F1F0E8] dark:placeholder:text-[#7E8C81]"
            />
          </div>
          <select
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value as SortOrder)}
            aria-label="Sort photographs"
            className="rounded-lg border border-[#D6DDD7] bg-white px-2.5 py-1.5 text-xs text-[#2C3730] dark:border-[#303D34] dark:bg-[#101713] dark:text-[#F1F0E8]"
          >
            <option value="newest">Newest</option>
            <option value="oldest">Oldest</option>
            <option value="name">Title A–Z</option>
          </select>
        </div>
      </div>

      {/* Grid + Optional EXIF Drawer */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className={inspectedPhoto ? 'lg:col-span-8' : 'lg:col-span-12'}>
          {visiblePhotos.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#C7D2C9] p-12 text-center dark:border-[#303D34]">
              <p className="text-sm font-medium text-[#2C3730] dark:text-[#F1F0E8]">
                No photographs match your filter
              </p>
              <p className="mt-1 text-xs text-[#5A675F] dark:text-[#A7B2A8]">
                Import photographs from your device or capture a new frame in the Camera.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 md:grid-cols-3">
              {visiblePhotos.map((photo) => (
                <article
                  key={photo.id}
                  className="group overflow-hidden rounded-2xl border border-[#D6DDD7] bg-white dark:border-[#303D34] dark:bg-[#18221C]"
                >
                  <div
                    onClick={() => onOpenInEditor(photo.id)}
                    className="relative aspect-[4/3] cursor-pointer overflow-hidden bg-[#101713]"
                  >
                    <img
                      src={photo.thumbnailDataUrl || photo.originalDataUrl}
                      alt={photo.title}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  </div>

                  <div className="p-3.5 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h2 className="truncate text-sm font-medium text-[#151D18] dark:text-[#F1F0E8]">
                          {photo.title}
                        </h2>
                        <p className="mt-0.5 truncate text-[11px] font-mono-tabular text-[#5A675F] dark:text-[#A7B2A8]">
                          {photo.album} · {photo.width}×{photo.height}
                          {photo.exif.iso ? ` · ISO ${photo.exif.iso}` : ''}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onToggleFavorite(photo.id)}
                        title="Favorite"
                        className={`rounded p-1 transition-colors ${
                          photo.favorite
                            ? 'text-[#536D5C] dark:text-[#B7C5B4]'
                            : 'text-[#849288] hover:text-[#2C3730] dark:hover:text-[#F1F0E8]'
                        }`}
                      >
                        <Star className={`h-4 w-4 ${photo.favorite ? 'fill-current' : ''}`} />
                      </button>
                    </div>

                    <div className="flex items-center justify-between border-t border-[#E6ECE7] pt-2.5 dark:border-[#24332A]">
                      <button
                        type="button"
                        onClick={() => onOpenInEditor(photo.id)}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#536D5C] hover:underline dark:text-[#B7C5B4]"
                      >
                        <Sliders className="h-3.5 w-3.5" />
                        Edit
                      </button>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setInspectedPhoto(photo)}
                          title="Inspect EXIF metadata"
                          className="rounded p-1.5 text-[#5A675F] hover:bg-[#E8EFE9] hover:text-[#151D18] dark:text-[#A7B2A8] dark:hover:bg-[#1D3027] dark:hover:text-[#F1F0E8]"
                        >
                          <Info className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleShare(photo)}
                          title="Share photograph"
                          className="rounded p-1.5 text-[#5A675F] hover:bg-[#E8EFE9] hover:text-[#151D18] dark:text-[#A7B2A8] dark:hover:bg-[#1D3027] dark:hover:text-[#F1F0E8]"
                        >
                          <Share2 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDownload(photo)}
                          title="Download photograph"
                          className="rounded p-1.5 text-[#5A675F] hover:bg-[#E8EFE9] hover:text-[#151D18] dark:text-[#A7B2A8] dark:hover:bg-[#1D3027] dark:hover:text-[#F1F0E8]"
                        >
                          <Download className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (inspectedPhoto?.id === photo.id) setInspectedPhoto(null);
                            onDeletePhoto(photo.id);
                          }}
                          title="Delete photograph"
                          className="rounded p-1.5 text-[#5A675F] hover:bg-red-500/10 hover:text-red-500 dark:text-[#A7B2A8]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>

        {/* EXIF Inspector Drawer */}
        {inspectedPhoto && (
          <aside className="h-fit rounded-2xl border border-[#D6DDD7] bg-white p-5 dark:border-[#303D34] dark:bg-[#18221C] lg:col-span-4 space-y-4">
            <div className="flex items-center justify-between border-b border-[#E6ECE7] pb-3 dark:border-[#24332A]">
              <h3 className="text-sm font-semibold text-[#151D18] dark:text-[#F1F0E8]">
                EXIF &amp; File Metadata
              </h3>
              <button
                type="button"
                onClick={() => setInspectedPhoto(null)}
                className="rounded p-1 text-[#5A675F] hover:text-[#151D18] dark:text-[#A7B2A8] dark:hover:text-[#F1F0E8]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="aspect-[4/3] overflow-hidden rounded-xl bg-[#101713]">
              <img
                src={inspectedPhoto.thumbnailDataUrl || inspectedPhoto.originalDataUrl}
                alt={inspectedPhoto.title}
                className="h-full w-full object-cover"
              />
            </div>

            <dl className="divide-y divide-[#E6ECE7] text-xs dark:divide-[#24332A]">
              {[
                ['Title', inspectedPhoto.title],
                ['Dimensions', `${inspectedPhoto.width} × ${inspectedPhoto.height} px`],
                ['Camera Make', inspectedPhoto.exif.make || '—'],
                ['Camera Model', inspectedPhoto.exif.model || '—'],
                ['Lens', inspectedPhoto.exif.lens || '—'],
                ['Focal Length', inspectedPhoto.exif.focalLength || '—'],
                ['Aperture', inspectedPhoto.exif.aperture || '—'],
                ['Shutter Speed', inspectedPhoto.exif.exposureTime || '—'],
                ['ISO', inspectedPhoto.exif.iso ? String(inspectedPhoto.exif.iso) : '—'],
                ['Captured', inspectedPhoto.exif.dateTaken || new Date(inspectedPhoto.createdAt).toLocaleString()],
                ['Format', inspectedPhoto.exif.format || 'JPEG'],
                [
                  'File Size',
                  inspectedPhoto.exif.fileSize
                    ? `${(inspectedPhoto.exif.fileSize / 1024).toFixed(1)} KB`
                    : 'Local Asset',
                ],
              ].map(([label, val]) => (
                <div key={label} className="flex items-center justify-between gap-4 py-2">
                  <dt className="text-[#5A675F] dark:text-[#A7B2A8]">{label}</dt>
                  <dd className="text-right font-mono-tabular font-medium text-[#151D18] dark:text-[#F1F0E8] truncate">
                    {val}
                  </dd>
                </div>
              ))}
            </dl>
          </aside>
        )}
      </div>
    </div>
  );
};
