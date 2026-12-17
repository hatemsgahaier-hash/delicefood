import { useEffect, useMemo, useState } from 'react';
import { Plus, Search, Pencil, Trash2, Filter, ArrowUpDown } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useToast } from '@/components/Toast';
import { Modal, ModalHeader } from '@/components/Modal';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { LoadingState, CardSkeletonGrid } from '@/components/LoadingState';
import { EmptyState } from '@/components/EmptyState';
import { ImageUploader } from '@/components/ImageUploader';
import type { Category } from '@/types';

type SortField = 'name' | 'acronym' | 'year' | 'created_at';
type SortDir = 'asc' | 'desc';

export function AdminCategories() {
  const { toast } = useToast();
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [yearFilter, setYearFilter] = useState<string>('all');
  const [sortField, setSortField] = useState<SortField>('created_at');
  const [sortDir, setSortDir] = useState<SortDir>('desc');
  const [page, setPage] = useState(0);
  const pageSize = 9;

  const [editing, setEditing] = useState<Category | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);
  const [deleting, setDeleting] = useState(false);

  async function load() {
    setLoading(true);
    const { data, error } = await supabase
      .from('categories')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      toast('Erreur de chargement.', 'error');
    } else {
      setCategories(data || []);
    }
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  const years = useMemo(() => {
    return Array.from(new Set(categories.map((c) => c.year))).sort((a, b) => b - a);
  }, [categories]);

  const filtered = useMemo(() => {
    let result = categories;
    if (search) {
      const q = search.toLowerCase();
      result = result.filter(
        (c) => c.name.toLowerCase().includes(q) || c.acronym.toLowerCase().includes(q)
      );
    }
    if (yearFilter !== 'all') {
      result = result.filter((c) => c.year === parseInt(yearFilter));
    }
    result = [...result].sort((a, b) => {
      const av = a[sortField];
      const bv = b[sortField];
      const cmp = av < bv ? -1 : av > bv ? 1 : 0;
      return sortDir === 'asc' ? cmp : -cmp;
    });
    return result;
  }, [categories, search, yearFilter, sortField, sortDir]);

  const paged = filtered.slice(page * pageSize, (page + 1) * pageSize);
  const totalPages = Math.ceil(filtered.length / pageSize);

  async function toggleActive(cat: Category) {
    const { error } = await supabase
      .from('categories')
      .update({ is_active: !cat.is_active, updated_at: new Date().toISOString() })
      .eq('id', cat.id);

    if (error) {
      toast('Erreur lors du changement de statut.', 'error');
    } else {
      toast(cat.is_active ? 'Catégorie désactivée.' : 'Catégorie activée.', 'success');
      load();
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    const { error } = await supabase.from('categories').delete().eq('id', deleteTarget.id);
    setDeleting(false);
    if (error) {
      toast('Erreur lors de la suppression.', 'error');
    } else {
      toast('Catégorie supprimée.', 'success');
      setDeleteTarget(null);
      load();
    }
  }

  function toggleSort(field: SortField) {
    if (sortField === field) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDir('asc');
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold text-ink-900 dark:text-white">Catégories</h1>
          <p className="text-sm text-ink-500 dark:text-ink-300 mt-1">Gérez les catégories de récompenses</p>
        </div>
        <button
          onClick={() => { setEditing(null); setShowForm(true); }}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-gold-400 hover:bg-gold-500 text-ink-950 font-medium rounded-lg transition-colors text-sm"
        >
          <Plus className="h-4 w-4" />
          Ajouter une catégorie
        </button>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(0); }}
            placeholder="Rechercher par nom ou sigle..."
            className="w-full pl-10 pr-4 py-2.5 bg-white dark:bg-ink-800 border border-ink-200 dark:border-ink-700 rounded-lg text-sm text-ink-900 dark:text-white placeholder:text-ink-400 focus:outline-none focus:border-gold-400 transition-colors"
          />
        </div>
        <div className="flex gap-3">
          <div className="relative">
            <Filter className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-400 pointer-events-none" />
            <select
              value={yearFilter}
              onChange={(e) => { setYearFilter(e.target.value); setPage(0); }}
              className="pl-10 pr-8 py-2.5 bg-white dark:bg-ink-800 border border-ink-200 dark:border-ink-700 rounded-lg text-sm text-ink-900 dark:text-white focus:outline-none focus:border-gold-400 appearance-none cursor-pointer"
            >
              <option value="all">Toutes les années</option>
              {years.map((y) => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
          </div>
          <button
            onClick={() => toggleSort('name')}
            className="inline-flex items-center gap-1.5 px-3 py-2.5 bg-white dark:bg-ink-800 border border-ink-200 dark:border-ink-700 rounded-lg text-sm text-ink-700 dark:text-ink-200 hover:border-gold-400 transition-colors"
          >
            <ArrowUpDown className="h-4 w-4" />
            Trier
          </button>
        </div>
      </div>

      {loading ? (
        <CardSkeletonGrid />
      ) : paged.length === 0 ? (
        <EmptyState
          title="Aucune catégorie"
          description="Commencez par créer votre première catégorie de récompense."
          action={
            <button
              onClick={() => { setEditing(null); setShowForm(true); }}
              className="inline-flex items-center gap-2 px-4 py-2 bg-gold-400 hover:bg-gold-500 text-ink-950 font-medium rounded-lg text-sm transition-colors"
            >
              <Plus className="h-4 w-4" />
              Ajouter une catégorie
            </button>
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {paged.map((cat) => (
              <div
                key={cat.id}
                className="bg-white dark:bg-ink-800 rounded-2xl border border-ink-100 dark:border-ink-700 overflow-hidden hover:shadow-lg transition-shadow group"
              >
                {cat.image_url && (
                  <div className="h-32 overflow-hidden bg-ink-100 dark:bg-ink-700">
                    <img src={cat.image_url} alt={cat.name} className="w-full h-full object-cover" />
                  </div>
                )}
                <div className="p-5">
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <div className="min-w-0">
                      <span className="text-xs font-bold text-gold-600 dark:text-gold-400 bg-gold-50 dark:bg-gold-400/10 px-2 py-0.5 rounded">
                        {cat.acronym}
                      </span>
                      <h3 className="font-semibold text-ink-900 dark:text-white mt-1.5 truncate">{cat.name}</h3>
                    </div>
                    <span className={`text-xs px-2 py-1 rounded-full font-medium flex-shrink-0 ${
                      cat.is_active
                        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300'
                        : 'bg-ink-100 text-ink-500 dark:bg-ink-700 dark:text-ink-400'
                    }`}>
                      {cat.is_active ? 'Actif' : 'Inactif'}
                    </span>
                  </div>
                  {cat.description && (
                    <p className="text-sm text-ink-500 dark:text-ink-300 line-clamp-2 mb-3">{cat.description}</p>
                  )}
                  <div className="flex items-center justify-between pt-3 border-t border-ink-100 dark:border-ink-700">
                    <span className="text-xs text-ink-400">{cat.year}</span>
                    <div className="flex gap-1">
                      <button
                        onClick={() => toggleActive(cat)}
                        className="text-xs px-2 py-1 rounded text-ink-600 dark:text-ink-300 hover:bg-ink-100 dark:hover:bg-ink-700 transition-colors"
                      >
                        {cat.is_active ? 'Désactiver' : 'Activer'}
                      </button>
                      <button
                        onClick={() => { setEditing(cat); setShowForm(true); }}
                        className="p-1.5 rounded text-ink-600 dark:text-ink-300 hover:bg-blue-50 dark:hover:bg-blue-900/30 hover:text-blue-600 transition-colors"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => setDeleteTarget(cat)}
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

          {totalPages > 1 && (
            <div className="flex justify-center gap-2 pt-4">
              <button
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                disabled={page === 0}
                className="px-3 py-1.5 rounded-lg text-sm border border-ink-200 dark:border-ink-700 text-ink-700 dark:text-ink-200 disabled:opacity-40 hover:border-gold-400 transition-colors"
              >
                Précédent
              </button>
              <span className="px-3 py-1.5 text-sm text-ink-500">
                Page {page + 1} / {totalPages}
              </span>
              <button
                onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                disabled={page >= totalPages - 1}
                className="px-3 py-1.5 rounded-lg text-sm border border-ink-200 dark:border-ink-700 text-ink-700 dark:text-ink-200 disabled:opacity-40 hover:border-gold-400 transition-colors"
              >
                Suivant
              </button>
            </div>
          )}
        </>
      )}

      {showForm && (
        <CategoryForm
          category={editing}
          onClose={() => setShowForm(false)}
          onSaved={() => { setShowForm(false); load(); }}
        />
      )}

      <ConfirmDialog
        open={!!deleteTarget}
        title="Supprimer cette catégorie ?"
        message={`« ${deleteTarget?.name} » sera supprimée définitivement, ainsi que tous ses candidats.`}
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

function CategoryForm({
  category,
  onClose,
  onSaved,
}: {
  category: Category | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { toast } = useToast();
  const [name, setName] = useState(category?.name || '');
  const [acronym, setAcronym] = useState(category?.acronym || '');
  const [description, setDescription] = useState(category?.description || '');
  const [imageUrl, setImageUrl] = useState(category?.image_url || null);
  const [year, setYear] = useState(category?.year || new Date().getFullYear());
  const [isActive, setIsActive] = useState(category?.is_active ?? true);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name || !acronym || !year) {
      toast('Veuillez remplir les champs obligatoires.', 'error');
      return;
    }

    setSaving(true);
    const payload = {
      name,
      acronym: acronym.toUpperCase(),
      description: description || null,
      image_url: imageUrl,
      year,
      is_active: isActive,
      updated_at: new Date().toISOString(),
    };

    let error;
    if (category) {
      ({ error } = await supabase.from('categories').update(payload).eq('id', category.id));
    } else {
      ({ error } = await supabase.from('categories').insert(payload));
    }

    setSaving(false);
    if (error) {
      toast('Erreur lors de l\'enregistrement.', 'error');
    } else {
      toast(category ? 'Catégorie modifiée.' : 'Catégorie ajoutée.', 'success');
      onSaved();
    }
  }

  return (
    <Modal open onClose={onClose} maxWidth="lg">
      <ModalHeader title={category ? 'Modifier la catégorie' : 'Nouvelle catégorie'} onClose={onClose} />
      <form onSubmit={handleSubmit} className="p-6 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-ink-700 dark:text-ink-200 mb-1.5">Nom *</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Meilleur sportif de l'année"
              required
              className="w-full px-3 py-2.5 bg-ink-50 dark:bg-ink-700/50 border border-ink-200 dark:border-ink-700 rounded-lg text-sm text-ink-900 dark:text-white focus:outline-none focus:border-gold-400 transition-colors"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-ink-700 dark:text-ink-200 mb-1.5">Sigle *</label>
            <input
              type="text"
              value={acronym}
              onChange={(e) => setAcronym(e.target.value.toUpperCase())}
              placeholder="SPORT"
              required
              maxLength={10}
              className="w-full px-3 py-2.5 bg-ink-50 dark:bg-ink-700/50 border border-ink-200 dark:border-ink-700 rounded-lg text-sm font-mono font-semibold text-ink-900 dark:text-white focus:outline-none focus:border-gold-400 transition-colors"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-ink-700 dark:text-ink-200 mb-1.5">Description</label>
          <textarea
            value={description || ''}
            onChange={(e) => setDescription(e.target.value)}
            rows={2}
            placeholder="Description facultative..."
            className="w-full px-3 py-2.5 bg-ink-50 dark:bg-ink-700/50 border border-ink-200 dark:border-ink-700 rounded-lg text-sm text-ink-900 dark:text-white focus:outline-none focus:border-gold-400 transition-colors resize-none"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-ink-700 dark:text-ink-200 mb-1.5">Année *</label>
            <input
              type="number"
              value={year}
              onChange={(e) => setYear(parseInt(e.target.value) || new Date().getFullYear())}
              min="2000"
              max="2100"
              required
              className="w-full px-3 py-2.5 bg-ink-50 dark:bg-ink-700/50 border border-ink-200 dark:border-ink-700 rounded-lg text-sm text-ink-900 dark:text-white focus:outline-none focus:border-gold-400 transition-colors"
            />
          </div>
          <div className="flex items-end">
            <label className="flex items-center gap-2.5 cursor-pointer">
              <button
                type="button"
                onClick={() => setIsActive(!isActive)}
                className={`relative w-11 h-6 rounded-full transition-colors ${isActive ? 'bg-gold-400' : 'bg-ink-300 dark:bg-ink-600'}`}
              >
                <span className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${isActive ? 'translate-x-5' : ''}`} />
              </button>
              <span className="text-sm font-medium text-ink-700 dark:text-ink-200">
                {isActive ? 'Catégorie active' : 'Catégorie inactive'}
              </span>
            </label>
          </div>
        </div>

        <ImageUploader
          bucket="category-images"
          folder={acronym.toLowerCase() || 'misc'}
          value={imageUrl}
          onChange={setImageUrl}
          label="Image / Icône (facultatif)"
          aspectRatio="banner"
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
            {saving ? 'Enregistrement...' : category ? 'Modifier' : 'Créer'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
