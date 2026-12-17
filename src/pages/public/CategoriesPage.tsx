import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { CategoryCard } from '@/components/CategoryCard';
import { CardSkeletonGrid } from '@/components/LoadingState';
import { EmptyState } from '@/components/EmptyState';
import type { Category } from '@/types';

type CategoriesPageProps = {
  onCategoryClick: (category: Category) => void;
};

export function CategoriesPage({ onCategoryClick }: CategoriesPageProps) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase
      .from('categories')
      .select('*')
      .eq('is_active', true)
      .order('acronym')
      .then(({ data, error }) => {
        if (!error) setCategories(data || []);
        setLoading(false);
      });
  }, []);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 animate-fade-in">
      <div className="text-center mb-10">
        <h1 className="font-display font-bold text-3xl sm:text-4xl text-ink-900 dark:text-white">
          Choisissez une catégorie
        </h1>
        <p className="mt-2 text-ink-500 dark:text-ink-300">
          Sélectionnez une catégorie pour découvrir les candidats et voter
        </p>
      </div>

      {loading ? (
        <CardSkeletonGrid count={9} />
      ) : categories.length === 0 ? (
        <EmptyState
          title="Aucune catégorie disponible"
          description="Les catégories de vote apparaîtront ici une fois publiées par l'administrateur."
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {categories.map((cat) => (
            <CategoryCard key={cat.id} category={cat} onClick={() => onCategoryClick(cat)} />
          ))}
        </div>
      )}
    </div>
  );
}
