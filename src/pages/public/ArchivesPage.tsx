import { useEffect, useState } from 'react';
import { Calendar, Archive } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { EventCard } from '@/components/EventCard';
import { CardSkeletonGrid } from '@/components/LoadingState';
import { EmptyState } from '@/components/EmptyState';
import type { EventItem } from '@/types';

type ArchivesPageProps = {
  onEventClick: (event: EventItem) => void;
};

export function ArchivesPage({ onEventClick }: ArchivesPageProps) {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase
      .from('events')
      .select('*, event_media(*)')
      .order('year', { ascending: false })
      .then(({ data, error }) => {
        if (!error) setEvents(data || []);
        setLoading(false);
      });
  }, []);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 animate-fade-in">
      <div className="text-center mb-10">
        <h1 className="font-display font-bold text-3xl sm:text-4xl text-ink-900 dark:text-white">
          Éditions précédentes
        </h1>
        <p className="mt-2 text-ink-500 dark:text-ink-300">
          Retrouvez les archives des anciennes cérémonies REWARDS
        </p>
      </div>

      {loading ? (
        <CardSkeletonGrid count={6} />
      ) : events.length === 0 ? (
        <EmptyState
          icon={<Archive className="h-8 w-8 text-ink-400" />}
          title="Aucune édition archivée"
          description="Les anciennes éditions apparaîtront ici une fois ajoutées par l'administrateur."
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {events.map((event) => (
            <EventCard key={event.id} event={event} onClick={() => onEventClick(event)} />
          ))}
        </div>
      )}
    </div>
  );
}
