import type { Candidate } from '@/types';

type CandidateCardProps = {
  candidate: Candidate;
  onClick: () => void;
};

export function CandidateCard({ candidate, onClick }: CandidateCardProps) {
  return (
    <button
      onClick={onClick}
      className="group bg-white dark:bg-ink-800 rounded-2xl border border-ink-100 dark:border-ink-700 overflow-hidden text-left transition-all duration-300 hover:shadow-xl hover:scale-[1.02] active:scale-[0.98] w-full"
    >
      <div className="aspect-[4/5] overflow-hidden bg-ink-100 dark:bg-ink-700">
        {candidate.photo_url ? (
          <img
            src={candidate.photo_url}
            alt={`${candidate.first_name} ${candidate.last_name}`}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-ink-100 to-ink-200 dark:from-ink-700 dark:to-ink-800">
            <span className="text-4xl font-display font-bold text-ink-300 dark:text-ink-500">
              {candidate.first_name.charAt(0)}{candidate.last_name.charAt(0)}
            </span>
          </div>
        )}
      </div>
      <div className="p-4">
        <h3 className="font-semibold text-ink-900 dark:text-white truncate">
          {candidate.first_name}
        </h3>
        <p className="text-sm text-ink-500 dark:text-ink-300 truncate">{candidate.last_name}</p>
      </div>
    </button>
  );
}
