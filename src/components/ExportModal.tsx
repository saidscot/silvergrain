import React, {useState} from 'react';
import {Download, Share2, X, Check, FolderPlus} from 'lucide-react';
import {EditParams, StudioPhoto} from '../types/studio';
import {exportRenderedImage} from '../engine/webglPipeline';

interface ExportModalProps {
  photo: StudioPhoto;
  params: EditParams;
  onClose: () => void;
  onSaveNewToGallery: (dataUrl: string, width: number, height: number, format: string) => Promise<void>;
}

export const ExportModal: React.FC<ExportModalProps> = ({
  photo,
  params,
  onClose,
  onSaveNewToGallery,
}) => {
  const [format, setFormat] = useState<'jpeg' | 'png'>('jpeg');
  const [quality, setQuality] = useState<number>(92);
  const [scale, setScale] = useState<number>(1);
  const [exporting, setExporting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [doneMsg, setDoneMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const outWidth = Math.round(photo.width * scale * params.crop.width);
  const outHeight = Math.round(photo.height * scale * params.crop.height);

  const runExport = async (mode: 'download' | 'gallery' | 'share') => {
    setExporting(true);
    setProgress(25);
    setErrorMsg(null);
    setDoneMsg(null);
    try {
      const {blob, width, height} = await exportRenderedImage(photo.originalDataUrl, params, {
        format,
        quality: quality / 100,
        scale,
      });
      setProgress(80);

      const safeTitle = photo.title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      const ext = format === 'png' ? 'png' : 'jpg';
      const filename = `${safeTitle}-edited.${ext}`;

      if (mode === 'download') {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        setDoneMsg(`Exported ${filename} (${width} × ${height}px)`);
      } else if (mode === 'gallery') {
        const reader = new FileReader();
        const dataUrl = await new Promise<string>((resolve) => {
          reader.onload = () => resolve(String(reader.result));
          reader.readAsDataURL(blob);
        });
        await onSaveNewToGallery(dataUrl, width, height, format.toUpperCase());
        setDoneMsg(`Saved new edited copy (${width} × ${height}px) to Gallery`);
      } else if (mode === 'share') {
        const file = new File([blob], filename, {type: blob.type});
        if (navigator.canShare && navigator.canShare({files: [file]})) {
          await navigator.share({files: [file], title: photo.title});
          setDoneMsg('Shared photograph');
        } else {
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = filename;
          document.body.appendChild(a);
          a.click();
          a.remove();
          setTimeout(() => URL.revokeObjectURL(url), 1000);
          setDoneMsg(`Downloaded ${filename} (system share sheet unavailable in this browser)`);
        }
      }
      setProgress(100);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Export failed');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Export photograph"
    >
      <div className="w-full max-w-md rounded-xl border border-[#D6DDD7] bg-white p-6 shadow-2xl dark:border-[#303D34] dark:bg-[#18221C]">
        <div className="flex items-center justify-between border-b border-[#D6DDD7] pb-4 dark:border-[#303D34]">
          <div>
            <h2 className="text-base font-medium text-[#151D18] dark:text-[#F1F0E8]">
              Export Photograph
            </h2>
            <p className="mt-0.5 text-xs text-[#6B776F] dark:text-[#A7B2A8] font-mono-tabular">
              Output: {outWidth} × {outHeight} px
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-[#6B776F] hover:bg-[#EDF1EE] hover:text-[#151D18] dark:text-[#A7B2A8] dark:hover:bg-[#1D3027] dark:hover:text-[#F1F0E8]"
            aria-label="Close export dialog"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 space-y-5">
          <div>
            <span className="block text-xs font-medium text-[#2C3730] dark:text-[#F1F0E8] mb-2">
              File Format
            </span>
            <div className="grid grid-cols-2 gap-2">
              {(['jpeg', 'png'] as const).map((fmt) => (
                <button
                  key={fmt}
                  type="button"
                  onClick={() => setFormat(fmt)}
                  className={`rounded-lg border px-3 py-2 text-xs font-medium uppercase transition-colors ${
                    format === fmt
                      ? 'border-[#78947D] bg-[#78947D]/18 text-[#151D18] dark:text-[#F1F0E8]'
                      : 'border-[#D6DDD7] text-[#5C6960] hover:border-[#78947D]/50 dark:border-[#303D34] dark:text-[#A7B2A8]'
                  }`}
                >
                  {fmt === 'jpeg' ? 'JPEG (Standard)' : 'PNG (Lossless)'}
                </button>
              ))}
            </div>
          </div>

          {format === 'jpeg' && (
            <div>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="font-medium text-[#2C3730] dark:text-[#F1F0E8]">JPEG Quality</span>
                <span className="font-mono-tabular text-[#536D5C] dark:text-[#B7C5B4]">
                  {quality}%
                </span>
              </div>
              <input
                type="range"
                min={20}
                max={100}
                step={2}
                value={quality}
                onChange={(e) => setQuality(Number(e.target.value))}
                className="studio-slider w-full"
              />
            </div>
          )}

          <div>
            <span className="block text-xs font-medium text-[#2C3730] dark:text-[#F1F0E8] mb-2">
              Resolution Scale
            </span>
            <div className="grid grid-cols-4 gap-2">
              {[
                {label: '100%', val: 1},
                {label: '75%', val: 0.75},
                {label: '50%', val: 0.5},
                {label: '25%', val: 0.25},
              ].map((opt) => (
                <button
                  key={opt.label}
                  type="button"
                  onClick={() => setScale(opt.val)}
                  className={`rounded-lg border py-2 text-xs font-mono-tabular font-medium transition-colors ${
                    scale === opt.val
                      ? 'border-[#78947D] bg-[#78947D]/18 text-[#151D18] dark:text-[#F1F0E8]'
                      : 'border-[#D6DDD7] text-[#5C6960] hover:border-[#78947D]/50 dark:border-[#303D34] dark:text-[#A7B2A8]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {exporting && (
            <div className="space-y-1.5">
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#D6DDD7] dark:bg-[#101713]">
                <div
                  className="h-full bg-[#78947D] transition-all duration-200"
                  style={{width: `${progress}%`}}
                />
              </div>
              <p className="text-[11px] text-[#A7B2A8]">Rendering GPU export locally...</p>
            </div>
          )}

          {doneMsg && (
            <div className="flex items-center gap-2 rounded-lg border border-[#78947D]/45 bg-[#1D3027] px-3 py-2 text-xs text-[#F1F0E8]">
              <Check className="h-4 w-4 shrink-0 text-[#B7C5B4]" />
              <span>{doneMsg}</span>
            </div>
          )}

          {errorMsg && (
            <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-600 dark:text-red-300">
              {errorMsg}
            </div>
          )}

          <div className="grid grid-cols-1 gap-2.5 pt-2 sm:grid-cols-3">
            <button
              type="button"
              disabled={exporting}
              onClick={() => runExport('download')}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#78947D] px-3 py-2.5 text-xs font-medium text-[#101713] hover:bg-[#8BA590] disabled:opacity-50"
            >
              <Download className="h-3.5 w-3.5" />
              Download
            </button>
            <button
              type="button"
              disabled={exporting}
              onClick={() => runExport('gallery')}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#D6DDD7] px-3 py-2.5 text-xs font-medium text-[#2C3730] hover:bg-[#EDF1EE] disabled:opacity-50 dark:border-[#303D34] dark:text-[#F1F0E8] dark:hover:bg-[#1D3027]"
            >
              <FolderPlus className="h-3.5 w-3.5" />
              Save Copy
            </button>
            <button
              type="button"
              disabled={exporting}
              onClick={() => runExport('share')}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#D6DDD7] px-3 py-2.5 text-xs font-medium text-[#2C3730] hover:bg-[#EDF1EE] disabled:opacity-50 dark:border-[#303D34] dark:text-[#F1F0E8] dark:hover:bg-[#1D3027]"
            >
              <Share2 className="h-3.5 w-3.5" />
              Share
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
