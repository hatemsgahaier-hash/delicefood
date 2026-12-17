import { useEffect, useState } from 'react';
import { ArrowLeft, Users } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { CandidateCard } from '@/components/CandidateCard';
import { CardSkeletonGrid } from '@/components/LoadingState';
import { EmptyState } from '@/components/EmptyState';
import type { Candidate, Category } from '@/types';

type CandidatesPageProps = {
  category: Category;
  onBack: () => void;
  onCandidateClick: (candidate: Candidate) => void;
};

export function CandidatesPage({ category, onBack, onCandidateClick }: CandidatesPageProps) {
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase
      .from('candidates')
      .select('*')
      .eq('category_id', category.id)
      .eq('is_active', true)
      .order('first_name')
      .then(({ data, error }) => {
        if (!error) setCandidates(data || []);
        setLoading(false);
      });
  }, [category.id]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 animate-fade-in">
      <button
        onClick={onBack}
        className="inline-flex items-center gap-2 text-sm text-ink-600 dark:text-ink-300 hover:text-ink-900 dark:hover:text-white transition-colors mb-6"
      >
        <ArrowLeft className="h-4 w-4" />
        Retour aux catégories
      </button>

      <div className="mb-8">
        <span className="text-xs font-bold text-gold-600 dark:text-gold-400 bg-gold-50 dark:bg-gold-400/10 px-3 py-1 rounded-full">
          {category.acronym}
        </span>
        <h1 className="font-display font-bold text-3xl sm:text-4xl text-ink-900 dark:text-white mt-3">
          {category.name}
        </h1>
        {category.description && (
          <p className="mt-2 text-ink-500 dark:text-ink-300 max-w-2xl">{category.description}</p>
        )}
        <p className="mt-3 text-sm text-ink-400">Édition {category.year}</p>
      </div>

      {loading ? (
        <CardSkeletonGrid count={8} />
      ) : candidates.length === 0 ? (
        <EmptyState
          icon={<Users className="h-8 w-8 text-ink-400" />}
          title="Aucun candidat"
          description="Il n'y a pas encore de candidats dans cette catégorie."
        />
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 sm:gap-5">
          {candidates.map((cand) => (
            <CandidateCard key={cand.id} candidate={cand} onClick={() => onCandidateClick(cand)} />
          ))}
        </div>
      )}
    </div>
  );
}
