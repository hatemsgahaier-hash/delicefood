import { supabase } from '@/lib/supabase';

export async function uploadFile(
  bucket: string,
  file: File,
  folder: string = ''
): Promise<{ url: string; path: string } | null> {
  const ext = file.name.split('.').pop();
  const fileName = `${folder ? folder + '/' : ''}${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const { error } = await supabase.storage.from(bucket).upload(fileName, file, {
    cacheControl: '3600',
    upsert: false,
  });

  if (error) {
    console.error('Upload error:', error);
    return null;
  }

  const { data } = supabase.storage.from(bucket).getPublicUrl(fileName);
  return { url: data.publicUrl, path: fileName };
}

export async function deleteFile(bucket: string, path: string): Promise<boolean> {
  const { error } = await supabase.storage.from(bucket).remove([path]);
  if (error) {
    console.error('Delete error:', error);
    return false;
  }
  return true;
}

export function extractStoragePath(url: string): string | null {
  try {
    const u = new URL(url);
    const parts = u.pathname.split('/storage/v1/object/public/');
    if (parts.length < 2) return null;
    const rest = parts[1];
    const slashIdx = rest.indexOf('/');
    if (slashIdx === -1) return null;
    return rest.slice(slashIdx + 1);
  } catch {
    return null;
  }
}
