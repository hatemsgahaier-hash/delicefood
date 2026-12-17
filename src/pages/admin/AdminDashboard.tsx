import { useEffect, useState } from 'react';
import { FolderTree, Users, Vote as VoteIcon, CalendarDays, TrendingUp } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { LoadingState } from '@/components/LoadingState';
import type { CategoryVoteCount } from '@/types';

type Stats = {
  totalCategories: number;
  totalCandidates: number;
  totalVotes: number;
  archivedEvents: number;
  votesToday: number;
  votesByCategory: CategoryVoteCount[];
};

export function AdminDashboard() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const [categories, candidates, votes, events, votesToday, votesByCat] = await Promise.all([
        supabase.from('categories').select('id', { count: 'exact', head: true }),
        supabase.from('candidates').select('id', { count: 'exact', head: true }),
        supabase.from('votes').select('id', { count: 'exact', head: true }),
        supabase.from('events').select('id', { count: 'exact', head: true }),
        supabase
          .from('votes')
          .select('id', { count: 'exact', head: true })
          .gte('created_at', new Date().toISOString().split('T')[0]),
        supabase
          .from('votes')
          .select(`
            category_id,
            categories!inner(name, acronym)
          `),
      ]);

      const catMap = new Map<string, CategoryVoteCount>();
      (votesByCat.data || []).forEach((row: { category_id: string; categories: { name: string; acronym: string } }) => {
        const existing = catMap.get(row.category_id);
        if (existing) {
          existing.vote_count++;
        } else {
          catMap.set(row.category_id, {
            category_id: row.category_id,
            category_name: row.categories.name,
            category_acronym: row.categories.acronym,
            vote_count: 1,
          });
        }
      });

      setStats({
        totalCategories: categories.count || 0,
        totalCandidates: candidates.count || 0,
        totalVotes: votes.count || 0,
        archivedEvents: events.count || 0,
        votesToday: votesToday.count || 0,
        votesByCategory: Array.from(catMap.values()).sort((a, b) => b.vote_count - a.vote_count),
      });
      setLoading(false);
    }
    load();
  }, []);

  if (loading || !stats) return <LoadingState label="Chargement des statistiques..." />;

  const maxVotes = Math.max(...stats.votesByCategory.map((c) => c.vote_count), 1);

  const cards = [
    { label: 'Catégories', value: stats.totalCategories, icon: FolderTree, color: 'text-blue-500' },
    { label: 'Candidats', value: stats.totalCandidates, icon: Users, color: 'text-emerald-500' },
    { label: 'Votes totaux', value: stats.totalVotes, icon: VoteIcon, color: 'text-gold-400' },
    { label: 'Événements', value: stats.archivedEvents, icon: CalendarDays, color: 'text-purple-500' },
    { label: 'Votes aujourd\'hui', value: stats.votesToday, icon: TrendingUp, color: 'text-rose-500' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-display font-bold text-ink-900 dark:text-white">Tableau de bord</h1>
        <p className="text-sm text-ink-500 dark:text-ink-300 mt-1">Vue d'ensemble de la plateforme</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="bg-white dark:bg-ink-800 rounded-2xl border border-ink-100 dark:border-ink-700 p-5 hover:shadow-lg transition-shadow"
            >
              <div className={`w-10 h-10 rounded-xl bg-ink-50 dark:bg-ink-700/50 flex items-center justify-center mb-3`}>
                <Icon className={`h-5 w-5 ${card.color}`} />
              </div>
              <p className="text-3xl font-bold text-ink-900 dark:text-white">{card.value}</p>
              <p className="text-xs text-ink-500 dark:text-ink-300 mt-1">{card.label}</p>
            </div>
          );
        })}
      </div>

      <div className="bg-white dark:bg-ink-800 rounded-2xl border border-ink-100 dark:border-ink-700 p-6">
        <h2 className="text-lg font-semibold text-ink-900 dark:text-white mb-1">Votes par catégorie</h2>
        <p className="text-sm text-ink-500 dark:text-ink-300 mb-6">Distribution des votes</p>

        {stats.votesByCategory.length === 0 ? (
          <p className="text-sm text-ink-400 py-8 text-center">Aucun vote enregistré pour le moment.</p>
        ) : (
          <div className="space-y-4">
            {stats.votesByCategory.map((cat) => (
              <div key={cat.category_id}>
                <div className="flex items-center justify-between mb-1.5">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-gold-600 dark:text-gold-400 bg-gold-50 dark:bg-gold-400/10 px-2 py-0.5 rounded">
                      {cat.category_acronym}
                    </span>
                    <span className="text-sm font-medium text-ink-700 dark:text-ink-200 truncate max-w-[200px]">
                      {cat.category_name}
                    </span>
                  </div>
                  <span className="text-sm font-semibold text-ink-900 dark:text-white">{cat.vote_count}</span>
                </div>
                <div className="h-2.5 bg-ink-100 dark:bg-ink-700 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-gold-300 to-gold-500 rounded-full transition-all duration-500"
                    style={{ width: `${(cat.vote_count / maxVotes) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
