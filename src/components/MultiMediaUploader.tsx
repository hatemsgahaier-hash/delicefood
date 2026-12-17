import { useRef, useState } from 'react';
import { Upload, X, Video as VideoIcon, Loader2 } from 'lucide-react';
import { uploadFile, deleteFile, extractStoragePath } from '@/lib/storage';
import { useToast } from '@/components/Toast';
import { ConfirmDialog } from '@/components/ConfirmDialog';

type MediaItem = {
  id?: string;
  media_url: string;
  media_type: 'image' | 'video';
};

type MultiMediaUploaderProps = {
  bucket: string;
  folder?: string;
  mediaType: 'image' | 'video';
  items: MediaItem[];
  onChange: (items: MediaItem[]) => void;
  label?: string;
};

export function MultiMediaUploader({
  bucket,
  folder,
  mediaType,
  items,
  onChange,
  label,
}: MultiMediaUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<number | null>(null);
  const { toast } = useToast();

  const maxSize = mediaType === 'video' ? 100 * 1024 * 1024 : 5 * 1024 * 1024;
  const maxLabel = mediaType === 'video' ? '100 Mo' : '5 Mo';
  const accept = mediaType === 'video' ? 'video/*' : 'image/*';

  async function handleFiles(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    setUploading(true);
    const newItems: MediaItem[] = [];

    for (const file of files) {
      if (file.size > maxSize) {
        toast(`${file.name} dépasse la taille max (${maxLabel}).`, 'error');
        continue;
      }

      const result = await uploadFile(bucket, file, folder);
      if (result) {
        newItems.push({ media_url: result.url, media_type: mediaType });
      } else {
        toast(`Échec de l'import de ${file.name}.`, 'error');
      }
    }

    if (newItems.length > 0) {
      onChange([...items, ...newItems]);
      toast(`${newItems.length} fichier(s) importé(s).`, 'success');
    }

    setUploading(false);
    if (inputRef.current) inputRef.current.value = '';
  }

  function confirmDelete() {
    if (deleteTarget === null) return;
    const item = items[deleteTarget];
    if (item.media_url) {
      const path = extractStoragePath(item.media_url);
      if (path) deleteFile(bucket, path);
    }
    onChange(items.filter((_, i) => i !== deleteTarget));
    setDeleteTarget(null);
    toast('Média supprimé.', 'success');
  }

  return (
    <div>
      <label className="block text-sm font-medium text-ink-700 dark:text-ink-200 mb-2">
        {label || (mediaType === 'video' ? 'Vidéos' : 'Photos')}
      </label>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        multiple
        onChange={handleFiles}
        className="hidden"
      />

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {items.map((item, i) => (
          <div
            key={i}
            className="relative aspect-video rounded-xl overflow-hidden border border-ink-200 dark:border-ink-700 group bg-ink-100 dark:bg-ink-700"
          >
            {item.media_type === 'video' ? (
              <video src={item.media_url} className="w-full h-full object-cover" muted />
            ) : (
              <img src={item.media_url} alt="" className="w-full h-full object-cover" />
            )}
            <button
              type="button"
              onClick={() => setDeleteTarget(i)}
              className="absolute top-1.5 right-1.5 p-1.5 bg-red-600 text-white rounded-lg opacity-0 group-hover:opacity-100 transition-opacity shadow-lg"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}

        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
          className="aspect-video rounded-xl border-2 border-dashed border-ink-200 dark:border-ink-600 hover:border-gold-400 transition-colors flex flex-col items-center justify-center gap-1.5 text-ink-400 dark:text-ink-400 disabled:opacity-50"
        >
          {uploading ? (
            <Loader2 className="h-6 w-6 animate-spin" />
          ) : (
            <>
              {mediaType === 'video' ? <VideoIcon className="h-6 w-6" /> : <Upload className="h-6 w-6" />}
              <span className="text-xs font-medium">Ajouter</span>
            </>
          )}
        </button>
      </div>

      <p className="mt-2 text-xs text-ink-400">
        {mediaType === 'video' ? 'Vidéos' : 'Images'} — max {maxLabel} par fichier.
      </p>

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Supprimer ce média ?"
        message="Cette action est irréversible."
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
