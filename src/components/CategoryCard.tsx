import type { Category } from '@/types';

type CategoryCardProps = {
  category: Category;
  onClick: () => void;
};

export function CategoryCard({ category, onClick }: CategoryCardProps) {
  return (
    <button
      onClick={onClick}
      className="group relative overflow-hidden rounded-2xl bg-gradient-to-br from-ink-800 to-ink-950 p-6 text-left transition-all duration-300 hover:scale-[1.02] active:scale-[0.98] hover:shadow-2xl border border-white/5 w-full"
    >
      {category.image_url && (
        <div className="absolute inset-0 opacity-20 group-hover:opacity-30 transition-opacity">
          <img src={category.image_url} alt="" className="w-full h-full object-cover" />
        </div>
      )}
      <div className="absolute top-0 right-0 w-32 h-32 bg-gold-400/10 rounded-full blur-3xl group-hover:bg-gold-400/20 transition-colors" />

      <div className="relative">
        <span className="inline-block text-3xl sm:text-4xl font-display font-bold text-gold-400 tracking-tight">
          {category.acronym}
        </span>
        <h3 className="mt-3 text-base sm:text-lg font-medium text-white leading-snug">
          {category.name}
        </h3>
        {category.description && (
          <p className="mt-1.5 text-sm text-ink-300 line-clamp-2">{category.description}</p>
        )}
        <div className="mt-4 flex items-center gap-2 text-xs text-gold-400/70 font-medium">
          <span>{category.year}</span>
          <span className="transform translate-y-0.5">→</span>
        </div>
      </div>
    </button>
  );
}
