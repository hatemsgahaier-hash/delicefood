import { Calendar, ImageIcon, Video } from 'lucide-react';
import type { EventItem } from '@/types';

type EventCardProps = {
  event: EventItem;
  onClick: () => void;
};

export function EventCard({ event, onClick }: EventCardProps) {
  const photos = (event.event_media || []).filter((m) => m.media_type === 'image');
  const videos = (event.event_media || []).filter((m) => m.media_type === 'video');

  return (
    <button
      onClick={onClick}
      className="group bg-white dark:bg-ink-800 rounded-2xl border border-ink-100 dark:border-ink-700 overflow-hidden text-left transition-all duration-300 hover:shadow-xl hover:scale-[1.02] w-full"
    >
      <div className="aspect-video overflow-hidden bg-ink-100 dark:bg-ink-700 relative">
        {event.cover_image_url ? (
          <img
            src={event.cover_image_url}
            alt={event.title}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <Calendar className="h-10 w-10 text-ink-300" />
          </div>
        )}
        <span className="absolute top-3 left-3 bg-ink-950/70 text-white text-sm font-bold px-3 py-1 rounded-full backdrop-blur-sm">
          {event.year}
        </span>
      </div>
      <div className="p-5">
        <h3 className="font-display font-semibold text-lg text-ink-900 dark:text-white">{event.title}</h3>
        {event.event_date && (
          <p className="text-sm text-ink-500 dark:text-ink-300 mt-1">
            {new Date(event.event_date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}
          </p>
        )}
        <div className="flex gap-4 mt-3 text-xs text-ink-400">
          <span className="flex items-center gap-1"><ImageIcon className="h-3.5 w-3.5" /> {photos.length} photos</span>
          <span className="flex items-center gap-1"><Video className="h-3.5 w-3.5" /> {videos.length} vidéos</span>
        </div>
      </div>
    </button>
  );
}
