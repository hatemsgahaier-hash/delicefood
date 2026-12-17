import { useEffect, useMemo, useState } from 'react';
import { Vote as VoteIcon, Lock, Unlock } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useToast } from '@/components/Toast';
import { LoadingState } from '@/components/LoadingState';
import { EmptyState } from '@/components/EmptyState';

type VoteRow = {
  candidate_id: string;
  category_id: string;
  year: number;
  vote_count: number;
  candidate_first_name: string;
  candidate_last_name: string;
  category_name: string;
  category_acronym: string;
};

function maskEmail(email: string): string {
  const [name, domain] = email.split('@');
  if (!domain) return email;
  const masked = name.length <= 2 ? name[0] + '***' : name.slice(0, 2) + '***';
  return `${masked}@${domain}`;
}

export function AdminVotes() {
  const { toast } = useToast();
  const [voteRows, setVoteRows] = useState<VoteRow[]>([]);
  const [recentVotes, setRecentVotes] = useState<{ voter_email: string; created_at: string; candidate_first_name: string; candidate_last_name: string; category_acronym: string; year: number }[]>([]);
  const [loading, setLoading] = useState(true);
  const [yearFilter, setYearFilter] = useState('all');
  const [catFilter, setCatFilter] = useState('all');
  const [candSearch, setCandSearch] = useState('');
  const [votingOpen, setVotingOpen] = useState(true);
  const [toggling, setToggling] = useState(false);

  async function load() {
    setLoading(true);
    const { data, error } = await supabase
      .from('votes')
      .select(`
        candidate_id,
        category_id,
        year,
        candidates!inner(first_name, last_name),
        categories!inner(name, acronym)
      `);

    if (error) {
      toast('Erreur de chargement.', 'error');
      setLoading(false);
      return;
    }

    const map = new Map<string, VoteRow>();
    (data || []).forEach((row: { candidate_id: string; category_id: string; year: number; candidates: { first_name: string; last_name: string }; categories: { name: string; acronym: string } }) => {
      const key = `${row.candidate_id}-${row.year}`;
      const existing = map.get(key);
      if (existing) {
        existing.vote_count++;
      } else {
        map.set(key, {
          candidate_id: row.candidate_id,
          category_id: row.category_id,
          year: row.year,
          vote_count: 1,
          candidate_first_name: row.candidates.first_name,
          candidate_last_name: row.candidates.last_name,
          category_name: row.categories.name,
          category_acronym: row.categories.acronym,
        });
      }
    });
    setVoteRows(Array.from(map.values()));

    const { data: recent } = await supabase
      .from('votes')
      .select(`
        voter_email,
        created_at,
        year,
        candidates!inner(first_name, last_name),
        categories!inner(acronym)
      `)
      .order('created_at', { ascending: false })
      .limit(20);

    setRecentVotes((recent || []).map((r: { voter_email: string; created_at: string; year: number; candidates: { first_name: string; last_name: string }; categories: { acronym: string } }) => ({
      voter_email: r.voter_email,
      created_at: r.created_at,
      year: r.year,
      candidate_first_name: r.candidates.first_name,
      candidate_last_name: r.candidates.last_name,
      category_acronym: r.categories.acronym,
    })));

    const { data: settings } = await supabase.from('vote_settings').select('*').eq('id', 1).maybeSingle();
    if (settings) setVotingOpen(settings.voting_open);

    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  const years = useMemo(() => Array.from(new Set(voteRows.map((v) => v.year))).sort((a, b) => b - a), [voteRows]);
  const categories = useMemo(() => {
    const map = new Map(voteRows.map((v) => [v.category_id, { id: v.category_id, name: v.category_name, acronym: v.category_acronym }]));
    return Array.from(map.values());
  }, [voteRows]);

  const filtered = useMemo(() => {
    let result = voteRows;
    if (yearFilter !== 'all') result = result.filter((v) => v.year === parseInt(yearFilter));
    if (catFilter !== 'all') result = result.filter((v) => v.category_id === catFilter);
    if (candSearch) {
      const q = candSearch.toLowerCase();
      result = result.filter((v) =>
        v.candidate_first_name.toLowerCase().includes(q) || v.candidate_last_name.toLowerCase().includes(q)
      );
    }
    return result.sort((a, b) => b.vote_count - a.vote_count);
  }, [voteRows, yearFilter, catFilter, candSearch]);

  const categoryTotals = useMemo(() => {
    const map = new Map<string, number>();
    filtered.forEach((v) => {
      map.set(v.category_id, (map.get(v.category_id) || 0) + v.vote_count);
    });
    return map;
  }, [filtered]);

  async function toggleVoting() {
    setToggling(true);
    const { error } = await supabase
      .from('vote_settings')
      .update({ voting_open: !votingOpen, updated_at: new Date().toISOString() })
      .eq('id', 1);

    setToggling(false);
    if (error) {
      toast('Erreur.', 'error');
    } else {
      setVotingOpen(!votingOpen);
      toast(votingOpen ? 'Votes fermés.' : 'Votes ouverts.', 'success');
    }
  }

  if (loading) return <LoadingState label="Chargement des votes..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold text-ink-900 dark:text-white">Votes</h1>
          <p className="text-sm text-ink-500 dark:text-ink-300 mt-1">Consultez les résultats des votes</p>
        </div>
        <button
          onClick={toggleVoting}
          disabled={toggling}
          className={`inline-flex items-center gap-2 px-4 py-2.5 font-medium rounded-lg transition-colors text-sm ${
            votingOpen
              ? 'bg-emerald-500 text-white hover:bg-emerald-600'
              : 'bg-red-500 text-white hover:bg-red-600'
          }`}
        >
          {votingOpen ? <Unlock className="h-4 w-4" /> : <Lock className="h-4 w-4" />}
          {votingOpen ? 'Votes ouverts' : 'Votes fermés'}
        </button>
      </div>

      <div className="bg-white dark:bg-ink-800 rounded-2xl border border-ink-100 dark:border-ink-700 p-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <select
            value={yearFilter}
            onChange={(e) => setYearFilter(e.target.value)}
            className="px-3 py-2.5 bg-ink-50 dark:bg-ink-700/50 border border-ink-200 dark:border-ink-700 rounded-lg text-sm text-ink-900 dark:text-white focus:outline-none focus:border-gold-400"
          >
            <option value="all">Toutes les années</option>
            {years.map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
          <select
            value={catFilter}
            onChange={(e) => setCatFilter(e.target.value)}
            className="px-3 py-2.5 bg-ink-50 dark:bg-ink-700/50 border border-ink-200 dark:border-ink-700 rounded-lg text-sm text-ink-900 dark:text-white focus:outline-none focus:border-gold-400"
          >
            <option value="all">Toutes les catégories</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.acronym} — {c.name}</option>)}
          </select>
          <input
            type="text"
            value={candSearch}
            onChange={(e) => setCandSearch(e.target.value)}
            placeholder="Rechercher un candidat..."
            className="px-3 py-2.5 bg-ink-50 dark:bg-ink-700/50 border border-ink-200 dark:border-ink-700 rounded-lg text-sm text-ink-900 dark:text-white focus:outline-none focus:border-gold-400"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<VoteIcon className="h-8 w-8 text-ink-400" />}
          title="Aucun vote"
          description="Les votes apparaîtront ici une fois enregistrés."
        />
      ) : (
        <>
          <div className="bg-white dark:bg-ink-800 rounded-2xl border border-ink-100 dark:border-ink-700 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-ink-100 dark:border-ink-700 text-left text-ink-500 dark:text-ink-300">
                    <th className="px-4 py-3 font-medium">Candidat</th>
                    <th className="px-4 py-3 font-medium">Catégorie</th>
                    <th className="px-4 py-3 font-medium">Année</th>
                    <th className="px-4 py-3 font-medium text-right">Votes</th>
                    <th className="px-4 py-3 font-medium text-right">Pourcentage</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink-100 dark:divide-ink-700">
                  {filtered.map((row) => {
                    const catTotal = categoryTotals.get(row.category_id) || 1;
                    const pct = ((row.vote_count / catTotal) * 100).toFixed(1);
                    return (
                      <tr key={`${row.candidate_id}-${row.year}`} className="hover:bg-ink-50 dark:hover:bg-ink-700/30 transition-colors">
                        <td className="px-4 py-3 font-medium text-ink-900 dark:text-white">
                          {row.candidate_first_name} {row.candidate_last_name}
                        </td>
                        <td className="px-4 py-3">
                          <span className="text-xs font-bold text-gold-600 dark:text-gold-400 bg-gold-50 dark:bg-gold-400/10 px-2 py-0.5 rounded">
                            {row.category_acronym}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-ink-500 dark:text-ink-300">{row.year}</td>
                        <td className="px-4 py-3 text-right font-semibold text-ink-900 dark:text-white">{row.vote_count}</td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-2">
                            <div className="w-16 h-2 bg-ink-100 dark:bg-ink-700 rounded-full overflow-hidden">
                              <div className="h-full bg-gold-400 rounded-full" style={{ width: `${pct}%` }} />
                            </div>
                            <span className="text-ink-700 dark:text-ink-200 text-xs w-12 text-right">{pct}%</span>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {recentVotes.length > 0 && (
            <div className="bg-white dark:bg-ink-800 rounded-2xl border border-ink-100 dark:border-ink-700 p-5">
              <h2 className="text-sm font-semibold text-ink-900 dark:text-white mb-4">Votes récents</h2>
              <div className="space-y-2">
                {recentVotes.map((v, i) => (
                  <div key={i} className="flex items-center justify-between text-sm py-2 border-b border-ink-50 dark:border-ink-700/50 last:border-0">
                    <div className="flex items-center gap-3">
                      <span className="text-xs text-ink-400">{new Date(v.created_at).toLocaleDateString('fr-FR')}</span>
                      <span className="font-mono text-xs text-ink-600 dark:text-ink-300">{maskEmail(v.voter_email)}</span>
                    </div>
                    <div className="text-right">
                      <span className="text-xs text-ink-500">{v.candidate_first_name} {v.candidate_last_name}</span>
                      <span className="text-xs font-bold text-gold-600 dark:text-gold-400 ml-2">{v.category_acronym} · {v.year}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
