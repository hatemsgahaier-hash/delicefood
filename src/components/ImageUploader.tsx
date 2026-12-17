import { useRef, useState } from 'react';
import { Upload, X, ImageIcon } from 'lucide-react';
import { uploadFile } from '@/lib/storage';
import { useToast } from '@/components/Toast';

type ImageUploaderProps = {
  bucket: string;
  folder?: string;
  value: string | null;
  onChange: (url: string | null) => void;
  label?: string;
  aspectRatio?: 'square' | 'video' | 'banner';
};

export function ImageUploader({
  bucket,
  folder,
  value,
  onChange,
  label = 'Photo',
  aspectRatio = 'square',
}: ImageUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [preview, setPreview] = useState<string | null>(value);
  const { toast } = useToast();

  const aspectClass =
    aspectRatio === 'square' ? 'aspect-square' : aspectRatio === 'video' ? 'aspect-video' : 'aspect-[21/9]';

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      toast('Image trop volumineuse (max 5 Mo).', 'error');
      return;
    }

    setUploading(true);
    const objUrl = URL.createObjectURL(file);
    setPreview(objUrl);

    const result = await uploadFile(bucket, file, folder);
    if (result) {
      onChange(result.url);
      toast('Image importée avec succès.', 'success');
    } else {
      setPreview(value);
      toast("Échec de l'import de l'image.", 'error');
    }
    setUploading(false);
  }

  function handleRemove() {
    setPreview(null);
    onChange(null);
    if (inputRef.current) inputRef.current.value = '';
  }

  return (
    <div>
      <label className="block text-sm font-medium text-ink-700 dark:text-ink-200 mb-2">{label}</label>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        onChange={handleFile}
        className="hidden"
      />
      {preview ? (
        <div className={`relative ${aspectClass} rounded-xl overflow-hidden border border-ink-200 dark:border-ink-700 group`}>
          <img src={preview} alt="Preview" className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="px-3 py-1.5 bg-white/90 text-ink-900 rounded-lg text-sm font-medium hover:bg-white transition-colors"
            >
              Changer
            </button>
            <button
              type="button"
              onClick={handleRemove}
              className="p-1.5 bg-white/90 text-red-600 rounded-lg hover:bg-white transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          {uploading && (
            <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
              <div className="text-white text-sm">Import...</div>
            </div>
          )}
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
          className={`${aspectClass} w-full rounded-xl border-2 border-dashed border-ink-200 dark:border-ink-600 hover:border-gold-400 dark:hover:border-gold-400 transition-colors flex flex-col items-center justify-center gap-2 text-ink-400 dark:text-ink-400 disabled:opacity-50`}
        >
          {uploading ? (
            <div className="text-sm">Import en cours...</div>
          ) : (
            <>
              <div className="w-12 h-12 rounded-full bg-ink-100 dark:bg-ink-700 flex items-center justify-center">
                <ImageIcon className="h-6 w-6" />
              </div>
              <div className="flex items-center gap-1.5 text-sm font-medium">
                <Upload className="h-4 w-4" />
                Importer une image
              </div>
            </>
          )}
        </button>
      )}
    </div>
  );
}
