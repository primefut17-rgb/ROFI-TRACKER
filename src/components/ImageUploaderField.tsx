import React, { useRef, useState } from 'react';
import { ImagePlus, RotateCcw, Upload } from 'lucide-react';
import { getSafeCustomImageUrl } from './VisualBadges';

interface ImageUploaderFieldProps {
  label: string;
  value: string;
  fallbackPreview?: string;
  helperText?: string;
  aspectClass?: string;
  onChange: (nextUrl: string) => void;
  onUploadImage?: (dataUrl: string) => Promise<string>;
}

const MAX_CLIENT_BYTES = 3 * 1024 * 1024;
const ALLOWED_MIME = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/gif']);

export const ImageUploaderField: React.FC<ImageUploaderFieldProps> = ({
  label,
  value,
  fallbackPreview,
  helperText,
  aspectClass = 'w-14 h-14',
  onChange,
  onUploadImage,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const previewUrl = getSafeCustomImageUrl(value) ?? getSafeCustomImageUrl(fallbackPreview);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !onUploadImage) return;

    if (!ALLOWED_MIME.has(file.type)) {
      setError('Use PNG, JPG, WEBP, or GIF.');
      return;
    }
    if (file.size > MAX_CLIENT_BYTES) {
      setError('Max file size is 3 MB.');
      return;
    }

    setError(null);
    setUploading(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Could not read file.'));
        reader.readAsDataURL(file);
      });
      const uploadedUrl = await onUploadImage(dataUrl);
      onChange(uploadedUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="rounded-xl bg-[#0D0D0F] border border-white/[0.08] p-3 space-y-2">
      <div className="flex items-start gap-3">
        <div
          className={`${aspectClass} rounded-lg bg-[#18181B] border border-white/10 overflow-hidden shrink-0 flex items-center justify-center`}
        >
          {previewUrl ? (
            <img
              src={previewUrl}
              alt={label}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          ) : (
            <ImagePlus className="w-5 h-5 text-zinc-500" />
          )}
        </div>

        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-bold text-white truncate">{label}</span>
            <div className="flex items-center gap-1.5">
              {onUploadImage && (
                <>
                  <input
                    ref={inputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={uploading}
                    onClick={() => inputRef.current?.click()}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white hover:bg-zinc-200 disabled:opacity-60 text-[10px] font-bold text-[#09090B] cursor-pointer whitespace-nowrap"
                  >
                    <Upload className="w-3 h-3" />
                    <span>{uploading ? 'Uploading...' : 'Upload'}</span>
                  </button>
                </>
              )}
              {value && (
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    onChange('');
                  }}
                  title="Reset to default"
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-[#18181B] hover:bg-[#27272A] border border-white/10 text-[10px] font-semibold text-zinc-300 hover:text-white cursor-pointer"
                >
                  <RotateCcw className="w-2.5 h-2.5" />
                  <span>Reset</span>
                </button>
              )}
            </div>
          </div>

          <input
            type="text"
            value={value}
            onChange={(e) => {
              setError(null);
              onChange(e.target.value);
            }}
            placeholder="Paste https:// image URL or upload"
            className="w-full px-2.5 py-1.5 rounded-lg bg-[#18181B] border border-white/10 text-[11px] text-white placeholder-zinc-500 focus:outline-none focus:border-white/40"
          />

          {error ? (
            <p className="text-[10px] font-semibold text-rose-400">{error}</p>
          ) : helperText ? (
            <p className="text-[10px] text-zinc-400">{helperText}</p>
          ) : null}
        </div>
      </div>
    </div>
  );
};
