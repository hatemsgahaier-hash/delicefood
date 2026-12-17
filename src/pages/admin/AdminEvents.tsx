import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, Calendar, ImageIcon, Video } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useToast } from '@/components/Toast';
import { Modal, ModalHeader } from '@/components/Modal';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { CardSkeletonGrid } from '@/components/LoadingState';
import { EmptyState } from '@/components/EmptyState';
import { ImageUploader } from '@/components/ImageUploader';
import { MultiMediaUploader } from '@/components/MultiMediaUploader';
import { deleteFile, extractStoragePath } from '@/lib/storage';
import type { EventItem, EventMedia } from '@/types';

export function AdminEvents() {
  const { toast } = useToast();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<EventItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<EventItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  async function load() {
    setLoading(true);
    const { data, error } = await supabase
      .from('events')
      .select('*, event_media(*)')
      .order('event_date', { ascending: false });
    if (error) {
      toast('Erreur de chargement.', 'error');
    } else {
      setEvents(data || []);
    }
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);

    if (deleteTarget.cover_image_url) {
      const p = extractStoragePath(deleteTarget.cover_image_url);
      if (p) deleteFile('event-images', p);
    }
    for (const m of deleteTarget.event_media || []) {
      const p = extractStoragePath(m.media_url);
      if (p) deleteFile(m.media_type === 'video' ? 'event-videos' : 'event-images', p);
    }

    const { error } = await supabase.from('events').delete().eq('id', deleteTarget.id);
    setDeleting(false);
    if (error) {
      toast('Erreur lors de la suppression.', 'error');
    } else {
      toast('Événement supprimé.', 'success');
      setDeleteTarget(null);
      load();
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold text-ink-900 dark:text-white">Événements</h1>
          <p className="text-sm text-ink-500 dark:text-ink-300 mt-1">Gérez les anciennes éditions</p>
        </div>
        <button
          onClick={() => { setEditing(null); setShowForm(true); }}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-gold-400 hover:bg-gold-500 text-ink-950 font-medium rounded-lg transition-colors text-sm"
        >
          <Plus className="h-4 w-4" />
          Ajouter un événement
        </button>
      </div>

      {loading ? (
        <CardSkeletonGrid />
      ) : events.length === 0 ? (
        <EmptyState
          icon={<Calendar className="h-8 w-8 text-ink-400" />}
          title="Aucun événement"
          description="Ajoutez votre première édition / événement."
          action={
            <button
              onClick={() => { setEditing(null); setShowForm(true); }}
              className="inline-flex items-center gap-2 px-4 py-2 bg-gold-400 hover:bg-gold-500 text-ink-950 font-medium rounded-lg text-sm"
            >
              <Plus className="h-4 w-4" />
              Ajouter un événement
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {events.map((event) => {
            const photos = (event.event_media || []).filter((m) => m.media_type === 'image');
            const videos = (event.event_media || []).filter((m) => m.media_type === 'video');
            return (
              <div
                key={event.id}
                className="bg-white dark:bg-ink-800 rounded-2xl border border-ink-100 dark:border-ink-700 overflow-hidden hover:shadow-lg transition-shadow"
              >
                <div className="h-40 overflow-hidden bg-ink-100 dark:bg-ink-700 relative">
                  {event.cover_image_url ? (
                    <img src={event.cover_image_url} alt={event.title} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-ink-300">
                      <Calendar className="h-10 w-10" />
                    </div>
                  )}
                  <span className="absolute top-2 left-2 bg-ink-950/70 text-white text-xs px-2 py-1 rounded-full backdrop-blur-sm">
                    {event.year}
                  </span>
                </div>
                <div className="p-4">
                  <h3 className="font-semibold text-ink-900 dark:text-white truncate">{event.title}</h3>
                  {event.event_date && (
                    <p className="text-xs text-ink-500 dark:text-ink-300 mt-0.5">
                      {new Date(event.event_date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}
                    </p>
                  )}
                  <div className="flex gap-3 mt-2 text-xs text-ink-400">
                    <span className="flex items-center gap-1"><ImageIcon className="h-3.5 w-3.5" /> {photos.length}</span>
                    <span className="flex items-center gap-1"><Video className="h-3.5 w-3.5" /> {videos.length}</span>
                  </div>
                  <div className="flex justify-end gap-1 pt-3 mt-3 border-t border-ink-100 dark:border-ink-700">
                    <button
                      onClick={() => { setEditing(event); setShowForm(true); }}
                      className="p-1.5 rounded text-ink-600 dark:text-ink-300 hover:bg-blue-50 dark:hover:bg-blue-900/30 hover:text-blue-600 transition-colors"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => setDeleteTarget(event)}
                      className="p-1.5 rounded text-ink-600 dark:text-ink-300 hover:bg-red-50 dark:hover:bg-red-900/30 hover:text-red-600 transition-colors"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {showForm && (
        <EventForm
          event={editing}
          onClose={() => setShowForm(false)}
          onSaved={() => { setShowForm(false); load(); }}
        />
      )}

      <ConfirmDialog
        open={!!deleteTarget}
        title="Supprimer cet événement ?"
        message={`« ${deleteTarget?.title} » et tous ses médias seront supprimés définitivement.`}
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

function EventForm({
  event,
  onClose,
  onSaved,
}: {
  event: EventItem | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { toast } = useToast();
  const [title, setTitle] = useState(event?.title || '');
  const [description, setDescription] = useState(event?.description || '');
  const [eventDate, setEventDate] = useState(event?.event_date || '');
  const [year, setYear] = useState(event?.year || new Date().getFullYear());
  const [coverUrl, setCoverUrl] = useState(event?.cover_image_url || null);
  const [existingMedia, setExistingMedia] = useState<EventMedia[]>(event?.event_media || []);
  const [newPhotos, setNewPhotos] = useState<EventMedia[]>([]);
  const [newVideos, setNewVideos] = useState<EventMedia[]>([]);
  const [saving, setSaving] = useState(false);

  function handleExistingDelete(item: EventMedia) {
    const p = extractStoragePath(item.media_url);
    if (p) deleteFile(item.media_type === 'video' ? 'event-videos' : 'event-images', p);
    supabase.from('event_media').delete().eq('id', item.id);
    setExistingMedia((m) => m.filter((x) => x.id !== item.id));
    toast('Média supprimé.', 'success');
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title || !year) {
      toast('Veuillez remplir les champs obligatoires.', 'error');
      return;
    }

    setSaving(true);
    const payload = {
      title,
      description: description || null,
      event_date: eventDate || null,
      year,
      cover_image_url: coverUrl,
      updated_at: new Date().toISOString(),
    };

    let eventId = event?.id;
    if (event) {
      const { error } = await supabase.from('events').update(payload).eq('id', event.id);
      if (error) { setSaving(false); toast('Erreur.', 'error'); return; }
    } else {
      const { data, error } = await supabase.from('events').insert(payload).select().single();
      if (error) { setSaving(false); toast('Erreur.', 'error'); return; }
      eventId = data.id;
    }

    const allNew = [...newPhotos, ...newVideos];
    if (eventId && allNew.length > 0) {
      const mediaRows = allNew.map((m) => ({
        event_id: eventId,
        media_type: m.media_type,
        media_url: m.media_url,
      }));
      await supabase.from('event_media').insert(mediaRows);
    }

    setSaving(false);
    toast(event ? 'Événement modifié.' : 'Événement créé.', 'success');
    onSaved();
  }

  return (
    <Modal open onClose={onClose} maxWidth="xl">
      <ModalHeader title={event ? 'Modifier l\'événement' : 'Nouvel événement'} onClose={onClose} />
      <form onSubmit={handleSubmit} className="p-6 space-y-4">
        <div>
          <label className="block text-sm font-medium text-ink-700 dark:text-ink-200 mb-1.5">Titre *</label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            className="w-full px-3 py-2.5 bg-ink-50 dark:bg-ink-700/50 border border-ink-200 dark:border-ink-700 rounded-lg text-sm text-ink-900 dark:text-white focus:outline-none focus:border-gold-400"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-ink-700 dark:text-ink-200 mb-1.5">Description</label>
          <textarea
            value={description || ''}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            className="w-full px-3 py-2.5 bg-ink-50 dark:bg-ink-700/50 border border-ink-200 dark:border-ink-700 rounded-lg text-sm text-ink-900 dark:text-white focus:outline-none focus:border-gold-400 resize-none"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-ink-700 dark:text-ink-200 mb-1.5">Date</label>
            <input
              type="date"
              value={eventDate}
              onChange={(e) => setEventDate(e.target.value)}
              className="w-full px-3 py-2.5 bg-ink-50 dark:bg-ink-700/50 border border-ink-200 dark:border-ink-700 rounded-lg text-sm text-ink-900 dark:text-white focus:outline-none focus:border-gold-400"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-ink-700 dark:text-ink-200 mb-1.5">Année *</label>
            <input
              type="number"
              value={year}
              onChange={(e) => setYear(parseInt(e.target.value) || new Date().getFullYear())}
              min="2000"
              max="2100"
              required
              className="w-full px-3 py-2.5 bg-ink-50 dark:bg-ink-700/50 border border-ink-200 dark:border-ink-700 rounded-lg text-sm text-ink-900 dark:text-white focus:outline-none focus:border-gold-400"
            />
          </div>
        </div>

        <ImageUploader
          bucket="event-images"
          folder={`event-${year}`}
          value={coverUrl}
          onChange={setCoverUrl}
          label="Image principale"
          aspectRatio="banner"
        />

        {existingMedia.length > 0 && (
          <div>
            <label className="block text-sm font-medium text-ink-700 dark:text-ink-200 mb-2">Médias existants</label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {existingMedia.map((m) => (
                <div key={m.id} className="relative aspect-video rounded-xl overflow-hidden border border-ink-200 dark:border-ink-700 group bg-ink-100 dark:bg-ink-700">
                  {m.media_type === 'video' ? (
                    <video src={m.media_url} className="w-full h-full object-cover" muted />
                  ) : (
                    <img src={m.media_url} alt="" className="w-full h-full object-cover" />
                  )}
                  <button
                    type="button"
                    onClick={() => handleExistingDelete(m)}
                    className="absolute top-1.5 right-1.5 p-1.5 bg-red-600 text-white rounded-lg opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        <MultiMediaUploader
          bucket="event-images"
          folder={`event-${year}`}
          mediaType="image"
          items={newPhotos}
          onChange={setNewPhotos}
          label="Ajouter des photos"
        />

        <MultiMediaUploader
          bucket="event-videos"
          folder={`event-${year}`}
          mediaType="video"
          items={newVideos}
          onChange={setNewVideos}
          label="Ajouter des vidéos"
        />

        <div className="flex justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-lg text-sm font-medium text-ink-700 dark:text-ink-200 bg-ink-100 dark:bg-ink-700 hover:bg-ink-200 dark:hover:bg-ink-600"
          >
            Annuler
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2.5 rounded-lg text-sm font-medium text-ink-950 bg-gold-400 hover:bg-gold-500 transition-colors disabled:opacity-50"
          >
            {saving ? 'Enregistrement...' : event ? 'Modifier' : 'Créer'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
