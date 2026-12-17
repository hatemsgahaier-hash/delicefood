import { useEffect, useState } from 'react';
import { ArrowLeft, Calendar, ImageIcon, Video, X, Expand } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { LoadingState } from '@/components/LoadingState';
import type { EventItem, EventMedia } from '@/types';

type ArchiveDetailPageProps = {
  event: EventItem;
  onBack: () => void;
};

export function ArchiveDetailPage({ event, onBack }: ArchiveDetailPageProps) {
  const [media, setMedia] = useState<EventMedia[]>(event.event_media || []);
  const [loading, setLoading] = useState(!event.event_media);
  const [lightbox, setLightbox] = useState<number | null>(null);

  useEffect(() => {
    if (event.event_media && event.event_media.length >= 0) {
      setMedia(event.event_media || []);
    }
    supabase
      .from('event_media')
      .select('*')
      .eq('event_id', event.id)
      .order('created_at', { ascending: true })
      .then(({ data, error }) => {
        if (!error && data) setMedia(data);
        setLoading(false);
      });
  }, [event.id]);

  const photos = media.filter((m) => m.media_type === 'image');
  const videos = media.filter((m) => m.media_type === 'video');

  if (loading) return <LoadingState label="Chargement de l'événement..." />;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 animate-fade-in">
      <button
        onClick={onBack}
        className="inline-flex items-center gap-2 text-sm text-ink-600 dark:text-ink-300 hover:text-ink-900 dark:hover:text-white transition-colors mb-6"
      >
        <ArrowLeft className="h-4 w-4" />
        Retour aux archives
      </button>

      {event.cover_image_url && (
        <div className="aspect-[21/9] rounded-2xl overflow-hidden mb-6 bg-ink-100 dark:bg-ink-700">
          <img src={event.cover_image_url} alt={event.title} className="w-full h-full object-cover" />
        </div>
      )}

      <div className="mb-8">
        <div className="flex items-center gap-3 mb-3">
          <span className="bg-ink-900 text-white text-sm font-bold px-3 py-1 rounded-full">{event.year}</span>
          {event.event_date && (
            <span className="flex items-center gap-1.5 text-sm text-ink-500 dark:text-ink-300">
              <Calendar className="h-4 w-4" />
              {new Date(event.event_date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}
            </span>
          )}
        </div>
        <h1 className="font-display font-bold text-3xl sm:text-4xl text-ink-900 dark:text-white">{event.title}</h1>
        {event.description && (
          <p className="mt-3 text-ink-600 dark:text-ink-300 leading-relaxed max-w-3xl">{event.description}</p>
        )}
      </div>

      {photos.length > 0 && (
        <section className="mb-10">
          <h2 className="font-display font-semibold text-xl text-ink-900 dark:text-white mb-4 flex items-center gap-2">
            <ImageIcon className="h-5 w-5 text-gold-400" />
            Galerie photos
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {photos.map((photo, i) => (
              <button
                key={photo.id}
                onClick={() => setLightbox(i)}
                className="group relative aspect-square rounded-xl overflow-hidden bg-ink-100 dark:bg-ink-700"
              >
                <img
                  src={photo.media_url}
                  alt=""
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                />
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors flex items-center justify-center">
                  <Expand className="h-6 w-6 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {videos.length > 0 && (
        <section className="mb-10">
          <h2 className="font-display font-semibold text-xl text-ink-900 dark:text-white mb-4 flex items-center gap-2">
            <Video className="h-5 w-5 text-gold-400" />
            Galerie vidéos
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {videos.map((video) => (
              <div key={video.id} className="rounded-xl overflow-hidden bg-ink-100 dark:bg-ink-700">
                <video
                  src={video.media_url}
                  controls
                  className="w-full aspect-video object-cover"
                />
              </div>
            ))}
          </div>
        </section>
      )}

      {photos.length === 0 && videos.length === 0 && (
        <p className="text-sm text-ink-400 text-center py-8">Aucun média pour cet événement.</p>
      )}

      {/* Lightbox */}
      {lightbox !== null && photos[lightbox] && (
        <div
          className="fixed inset-0 z-[100] bg-black/90 flex items-center justify-center p-4 animate-fade-in"
          onClick={() => setLightbox(null)}
        >
          <button
            onClick={() => setLightbox(null)}
            className="absolute top-4 right-4 p-2 text-white/70 hover:text-white transition-colors"
          >
            <X className="h-6 w-6" />
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); setLightbox(Math.max(0, lightbox - 1)); }}
            className="absolute left-4 p-2 text-white/70 hover:text-white transition-colors text-2xl"
            disabled={lightbox === 0}
          >
            ‹
          </button>
          <img
            src={photos[lightbox].media_url}
            alt=""
            className="max-w-full max-h-full object-contain rounded-lg"
            onClick={(e) => e.stopPropagation()}
          />
          <button
            onClick={(e) => { e.stopPropagation(); setLightbox(Math.min(photos.length - 1, lightbox + 1)); }}
            className="absolute right-4 p-2 text-white/70 hover:text-white transition-colors text-2xl"
            disabled={lightbox === photos.length - 1}
          >
            ›
          </button>
          <span className="absolute bottom-4 left-1/2 -translate-x-1/2 text-white/60 text-sm">
            {lightbox + 1} / {photos.length}
          </span>
        </div>
      )}
    </div>
  );
}
