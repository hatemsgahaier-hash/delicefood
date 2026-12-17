import { useEffect, useMemo, useState } from 'react';
import { Plus, Search, Pencil, Trash2, Filter } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useToast } from '@/components/Toast';
import { Modal, ModalHeader } from '@/components/Modal';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { CardSkeletonGrid } from '@/components/LoadingState';
import { EmptyState } from '@/components/EmptyState';
import { ImageUploader } from '@/components/ImageUploader';
import type { Category, Candidate } from '@/types';

export function AdminCandidates() {
  const { toast } = useToast();
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('all');
  const [yearFilter, setYearFilter] = useState('all');

  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Candidate | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Candidate | null>(null);
  const [deleting, setDeleting] = useState(false);

  async function load() {
    setLoading(true);
    const [{ data: candData, error: candErr }, { data: catData }] = await Promise.all([
      supabase.from('candidates').select('*, category:categories(*)').order('created_at', { ascending: false }),
      supabase.from('categories').select('*').order('name'),
    ]);

    if (candErr) {
      toast('Erreur de chargement.', 'error');
    } else {
      setCandidates(candData || []);
    }
    setCategories(catData || []);
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  const years = useMemo(() => Array.from(new Set(candidates.map((c) => c.year))).sort((a, b) => b - a), [candidates]);

  const filtered = useMemo(() => {
    let result = candidates;
    if (search) {
      const q = search.toLowerCase();
      result = result.filter(
        (c) => c.first_name.toLowerCase().includes(q) || c.last_name.toLowerCase().includes(q)
      );
    }
    if (catFilter !== 'all') result = result.filter((c) => c.category_id === catFilter);
    if (yearFilter !== 'all') result = result.filter((c) => c.year === parseInt(yearFilter));
    return result;
  }, [candidates, search, catFilter, yearFilter]);

  async function toggleActive(cand: Candidate) {
    const { error } = await supabase
      .from('candidates')
      .update({ is_active: !cand.is_active, updated_at: new Date().toISOString() })
      .eq('id', cand.id);
    if (error) {
      toast('Erreur.', 'error');
    } else {
      toast(cand.is_active ? 'Candidat désactivé.' : 'Candidat activé.', 'success');
      load();
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    const { error } = await supabase.from('candidates').delete().eq('id', deleteTarget.id);
    setDeleting(false);
    if (error) {
      toast('Erreur lors de la suppression.', 'error');
    } else {
      toast('Candidat supprimé.', 'success');
      setDeleteTarget(null);
      load();
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold text-ink-900 dark:text-white">Candidats</h1>
          <p className="text-sm text-ink-500 dark:text-ink-300 mt-1">Gérez les candidats nommés</p>
        </div>
        <button
          onClick={() => { setEditing(null); setShowForm(true); }}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-gold-400 hover:bg-gold-500 text-ink-950 font-medium rounded-lg transition-colors text-sm"
        >
          <Plus className="h-4 w-4" />
          Ajouter un candidat
        </button>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher par nom..."
            className="w-full pl-10 pr-4 py-2.5 bg-white dark:bg-ink-800 border border-ink-200 dark:border-ink-700 rounded-lg text-sm text-ink-900 dark:text-white placeholder:text-ink-400 focus:outline-none focus:border-gold-400"
          />
        </div>
        <select
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value)}
          className="px-3 py-2.5 bg-white dark:bg-ink-800 border border-ink-200 dark:border-ink-700 rounded-lg text-sm text-ink-900 dark:text-white focus:outline-none focus:border-gold-400 cursor-pointer"
        >
          <option value="all">Toutes les catégories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>{c.acronym} — {c.name}</option>
          ))}
        </select>
        <select
          value={yearFilter}
          onChange={(e) => setYearFilter(e.target.value)}
          className="px-3 py-2.5 bg-white dark:bg-ink-800 border border-ink-200 dark:border-ink-700 rounded-lg text-sm text-ink-900 dark:text-white focus:outline-none focus:border-gold-400 cursor-pointer"
        >
          <option value="all">Toutes les années</option>
          {years.map((y) => (
            <option key={y} value={y}>{y}</option>
          ))}
        </select>
      </div>

      {loading ? (
        <CardSkeletonGrid />
      ) : filtered.length === 0 ? (
        <EmptyState
          title="Aucun candidat"
          description="Ajoutez votre premier candidat à une catégorie."
          action={
            <button
              onClick={() => { setEditing(null); setShowForm(true); }}
              className="inline-flex items-center gap-2 px-4 py-2 bg-gold-400 hover:bg-gold-500 text-ink-950 font-medium rounded-lg text-sm"
            >
              <Plus className="h-4 w-4" />
              Ajouter un candidat
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {filtered.map((cand) => (
            <div
              key={cand.id}
              className="bg-white dark:bg-ink-800 rounded-2xl border border-ink-100 dark:border-ink-700 overflow-hidden hover:shadow-lg transition-shadow group"
            >
              <div className="aspect-[4/5] overflow-hidden bg-ink-100 dark:bg-ink-700 relative">
                {cand.photo_url ? (
                  <img src={cand.photo_url} alt={cand.first_name} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-ink-300 text-3xl font-display">
                    {cand.first_name.charAt(0)}{cand.last_name.charAt(0)}
                  </div>
                )}
                <span className={`absolute top-2 right-2 text-xs px-2 py-1 rounded-full font-medium ${
                  cand.is_active
                    ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300'
                    : 'bg-ink-100/90 text-ink-500 dark:bg-ink-700/90 dark:text-ink-400'
                }`}>
                  {cand.is_active ? 'Actif' : 'Inactif'}
                </span>
              </div>
              <div className="p-4">
                <h3 className="font-semibold text-ink-900 dark:text-white truncate">
                  {cand.first_name} {cand.last_name}
                </h3>
                <p className="text-xs text-gold-600 dark:text-gold-400 font-medium mt-0.5">
                  {cand.category?.acronym} · {cand.year}
                </p>
                <div className="flex items-center justify-between pt-3 mt-3 border-t border-ink-100 dark:border-ink-700">
                  <button
                    onClick={() => toggleActive(cand)}
                    className="text-xs text-ink-600 dark:text-ink-300 hover:text-ink-900 dark:hover:text-white"
                  >
                    {cand.is_active ? 'Désactiver' : 'Activer'}
                  </button>
                  <div className="flex gap-1">
                    <button
                      onClick={() => { setEditing(cand); setShowForm(true); }}
                      className="p-1.5 rounded text-ink-600 dark:text-ink-300 hover:bg-blue-50 dark:hover:bg-blue-900/30 hover:text-blue-600 transition-colors"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => setDeleteTarget(cand)}
                      className="p-1.5 rounded text-ink-600 dark:text-ink-300 hover:bg-red-50 dark:hover:bg-red-900/30 hover:text-red-600 transition-colors"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {showForm && (
        <CandidateForm
          candidate={editing}
          categories={categories}
          onClose={() => setShowForm(false)}
          onSaved={() => { setShowForm(false); load(); }}
        />
      )}

      <ConfirmDialog
        open={!!deleteTarget}
        title="Supprimer ce candidat ?"
        message={`« ${deleteTarget?.first_name} ${deleteTarget?.last_name} » sera supprimé définitivement.`}
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

function CandidateForm({
  candidate,
  categories,
  onClose,
  onSaved,
}: {
  candidate: Candidate | null;
  categories: Category[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const { toast } = useToast();
  const [firstName, setFirstName] = useState(candidate?.first_name || '');
  const [lastName, setLastName] = useState(candidate?.last_name || '');
  const [description, setDescription] = useState(candidate?.description || '');
  const [photoUrl, setPhotoUrl] = useState(candidate?.photo_url || null);
  const [categoryId, setCategoryId] = useState(candidate?.category_id || categories[0]?.id || '');
  const [year, setYear] = useState(candidate?.year || new Date().getFullYear());
  const [isActive, setIsActive] = useState(candidate?.is_active ?? true);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!firstName || !lastName || !categoryId || !year) {
      toast('Veuillez remplir les champs obligatoires.', 'error');
      return;
    }

    setSaving(true);
    const payload = {
      first_name: firstName,
      last_name: lastName,
      description: description || null,
      photo_url: photoUrl,
      category_id: categoryId,
      year,
      is_active: isActive,
      updated_at: new Date().toISOString(),
    };

    let error;
    if (candidate) {
      ({ error } = await supabase.from('candidates').update(payload).eq('id', candidate.id));
    } else {
      ({ error } = await supabase.from('candidates').insert(payload));
    }

    setSaving(false);
    if (error) {
      toast('Erreur lors de l\'enregistrement.', 'error');
    } else {
      toast(candidate ? 'Candidat modifié.' : 'Candidat ajouté.', 'success');
      onSaved();
    }
  }

  return (
    <Modal open onClose={onClose} maxWidth="lg">
      <ModalHeader title={candidate ? 'Modifier le candidat' : 'Nouveau candidat'} onClose={onClose} />
      <form onSubmit={handleSubmit} className="p-6 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-ink-700 dark:text-ink-200 mb-1.5">Prénom *</label>
            <input
              type="text"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              required
              className="w-full px-3 py-2.5 bg-ink-50 dark:bg-ink-700/50 border border-ink-200 dark:border-ink-700 rounded-lg text-sm text-ink-900 dark:text-white focus:outline-none focus:border-gold-400"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-ink-700 dark:text-ink-200 mb-1.5">Nom *</label>
            <input
              type="text"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              required
              className="w-full px-3 py-2.5 bg-ink-50 dark:bg-ink-700/50 border border-ink-200 dark:border-ink-700 rounded-lg text-sm text-ink-900 dark:text-white focus:outline-none focus:border-gold-400"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-ink-700 dark:text-ink-200 mb-1.5">Biographie / Description</label>
          <textarea
            value={description || ''}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            className="w-full px-3 py-2.5 bg-ink-50 dark:bg-ink-700/50 border border-ink-200 dark:border-ink-700 rounded-lg text-sm text-ink-900 dark:text-white focus:outline-none focus:border-gold-400 resize-none"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-ink-700 dark:text-ink-200 mb-1.5">Catégorie *</label>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              required
              className="w-full px-3 py-2.5 bg-ink-50 dark:bg-ink-700/50 border border-ink-200 dark:border-ink-700 rounded-lg text-sm text-ink-900 dark:text-white focus:outline-none focus:border-gold-400"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.acronym} — {c.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-ink-700 dark:text-ink-200 mb-1.5">Année *</label>
            <input
              type="number"
              value={year}
              onChange={(e) => setYear(parseInt(e.target.value) || new Date().getFullYear())}
              min="2000"
              max="2100"
              required
              className="w-full px-3 py-2.5 bg-ink-50 dark:bg-ink-700/50 border border-ink-200 dark:border-ink-700 rounded-lg text-sm text-ink-900 dark:text-white focus:outline-none focus:border-gold-400"
            />
          </div>
          <div className="flex items-end">
            <button
              type="button"
              onClick={() => setIsActive(!isActive)}
              className="flex items-center gap-2.5 cursor-pointer"
            >
              <span className={`relative w-11 h-6 rounded-full transition-colors ${isActive ? 'bg-gold-400' : 'bg-ink-300 dark:bg-ink-600'}`}>
                <span className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${isActive ? 'translate-x-5' : ''}`} />
              </span>
              <span className="text-sm font-medium text-ink-700 dark:text-ink-200">
                {isActive ? 'Actif' : 'Inactif'}
              </span>
            </button>
          </div>
        </div>

        <ImageUploader
          bucket="candidate-images"
          folder={`${lastName.toLowerCase()}-${firstName.toLowerCase()}`}
          value={photoUrl}
          onChange={setPhotoUrl}
          label="Photo du candidat"
          aspectRatio="square"
        />

        <div className="flex justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-lg text-sm font-medium text-ink-700 dark:text-ink-200 bg-ink-100 dark:bg-ink-700 hover:bg-ink-200 dark:hover:bg-ink-600 transition-colors"
          >
            Annuler
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2.5 rounded-lg text-sm font-medium text-ink-950 bg-gold-400 hover:bg-gold-500 transition-colors disabled:opacity-50"
          >
            {saving ? 'Enregistrement...' : candidate ? 'Modifier' : 'Créer'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
