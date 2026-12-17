import { useEffect, useState } from 'react';
import { Trophy, ChevronDown, Vote as VoteIcon, Shield, Mail } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { CategoryCard } from '@/components/CategoryCard';
import { CardSkeletonGrid } from '@/components/LoadingState';
import { EmptyState } from '@/components/EmptyState';
import type { Category } from '@/types';

type HomePageProps = {
  onCategoryClick: (category: Category) => void;
  onSeeAllCategories: () => void;
};

export function HomePage({ onCategoryClick, onSeeAllCategories }: HomePageProps) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const currentYear = new Date().getFullYear();

  useEffect(() => {
    supabase
      .from('categories')
      .select('*')
      .eq('is_active', true)
      .eq('year', currentYear)
      .order('acronym')
      .limit(6)
      .then(({ data, error }) => {
        if (!error) setCategories(data || []);
        setLoading(false);
      });
  }, [currentYear]);

  return (
    <div className="animate-fade-in">
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-ink-950 via-ink-900 to-ink-950 text-white">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-gold-400/10 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-gold-600/10 rounded-full blur-3xl" />
        <div className="absolute inset-0 opacity-5" style={{
          backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)',
          backgroundSize: '40px 40px',
        }} />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 py-20 sm:py-32 text-center">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-gradient-to-br from-gold-300 to-gold-600 shadow-2xl shadow-gold-500/30 mb-6 animate-scale-in">
            <Trophy className="h-10 w-10 text-white" />
          </div>
          <h1 className="font-display font-bold text-4xl sm:text-6xl lg:text-7xl tracking-tight">
            REWARDS <span className="text-gold-400">{currentYear}</span>
          </h1>
          <p className="mt-6 text-lg sm:text-xl text-ink-300 max-w-2xl mx-auto">
            Votez pour vos talents préférés lors de la cérémonie annuelle
          </p>
          <div className="mt-10 flex flex-col sm:flex-row gap-3 justify-center">
            <button
              onClick={onSeeAllCategories}
              className="px-8 py-3.5 bg-gradient-to-r from-gold-300 to-gold-500 text-ink-950 font-semibold rounded-xl hover:from-gold-400 hover:to-gold-600 transition-all shadow-lg shadow-gold-500/20"
            >
              Commencer à voter
            </button>
            <a
              href="#categories"
              className="px-8 py-3.5 bg-white/5 backdrop-blur-sm border border-white/10 text-white font-medium rounded-xl hover:bg-white/10 transition-colors flex items-center justify-center gap-2"
            >
              Voir les catégories
              <ChevronDown className="h-4 w-4" />
            </a>
          </div>
        </div>
      </section>

      {/* Categories preview */}
      <section id="categories" className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
        <div className="text-center mb-10">
          <h2 className="font-display font-bold text-3xl sm:text-4xl text-ink-900 dark:text-white">Choisissez une catégorie</h2>
          <p className="mt-2 text-ink-500 dark:text-ink-300">Sélectionnez une catégorie pour voir les candidats et voter</p>
        </div>

        {loading ? (
          <CardSkeletonGrid count={6} />
        ) : categories.length === 0 ? (
          <EmptyState
            title="Aucune catégorie disponible"
            description="Les catégories de vote apparaîtront ici une fois publiées."
          />
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {categories.map((cat) => (
                <CategoryCard key={cat.id} category={cat} onClick={() => onCategoryClick(cat)} />
              ))}
            </div>
            <div className="text-center mt-10">
              <button
                onClick={onSeeAllCategories}
                className="inline-flex items-center gap-2 px-6 py-3 bg-ink-100 dark:bg-ink-800 text-ink-700 dark:text-ink-200 font-medium rounded-xl hover:bg-ink-200 dark:hover:bg-ink-700 transition-colors text-sm"
              >
                Voir toutes les catégories
                <ChevronDown className="h-4 w-4 -rotate-90" />
              </button>
            </div>
          </>
        )}
      </section>

      {/* How it works */}
      <section className="bg-ink-50 dark:bg-ink-900/50 py-16">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <h2 className="font-display font-bold text-2xl sm:text-3xl text-ink-900 dark:text-white text-center mb-12">
            Comment voter ?
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="text-center">
              <div className="w-14 h-14 rounded-2xl bg-white dark:bg-ink-800 border border-ink-100 dark:border-ink-700 flex items-center justify-center mx-auto mb-4">
                <VoteIcon className="h-7 w-7 text-gold-400" />
              </div>
              <h3 className="font-semibold text-ink-900 dark:text-white">1. Choisissez un candidat</h3>
              <p className="text-sm text-ink-500 dark:text-ink-300 mt-1.5">
                Parcourez les catégories et sélectionnez le candidat de votre choix.
              </p>
            </div>
            <div className="text-center">
              <div className="w-14 h-14 rounded-2xl bg-white dark:bg-ink-800 border border-ink-100 dark:border-ink-700 flex items-center justify-center mx-auto mb-4">
                <Mail className="h-7 w-7 text-gold-400" />
              </div>
              <h3 className="font-semibold text-ink-900 dark:text-white">2. Saisissez votre email</h3>
              <p className="text-sm text-ink-500 dark:text-ink-300 mt-1.5">
                Recevez un code de confirmation à 6 chiffres par email.
              </p>
            </div>
            <div className="text-center">
              <div className="w-14 h-14 rounded-2xl bg-white dark:bg-ink-800 border border-ink-100 dark:border-ink-700 flex items-center justify-center mx-auto mb-4">
                <Shield className="h-7 w-7 text-gold-400" />
              </div>
              <h3 className="font-semibold text-ink-900 dark:text-white">3. Confirmez votre vote</h3>
              <p className="text-sm text-ink-500 dark:text-ink-300 mt-1.5">
                Saisissez le code et validez. Un vote par email et par catégorie.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
