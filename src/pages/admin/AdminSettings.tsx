import { useEffect, useState } from 'react';
import { Settings as SettingsIcon, Lock, Unlock, Calendar } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useToast } from '@/components/Toast';
import type { VoteSettings as VoteSettingsType } from '@/types';

export function AdminSettings() {
  const { toast } = useToast();
  const [settings, setSettings] = useState<VoteSettingsType | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    supabase
      .from('vote_settings')
      .select('*')
      .eq('id', 1)
      .maybeSingle()
      .then(({ data, error }) => {
        if (error || !data) {
          toast('Erreur de chargement.', 'error');
        } else {
          setSettings(data);
        }
        setLoading(false);
      });
  }, []);

  async function handleSave() {
    if (!settings) return;
    setSaving(true);
    const { error } = await supabase
      .from('vote_settings')
      .update({
        voting_open: settings.voting_open,
        current_year: settings.current_year,
        updated_at: new Date().toISOString(),
      })
      .eq('id', 1);
    setSaving(false);
    if (error) {
      toast('Erreur.', 'error');
    } else {
      toast('Paramètres enregistrés.', 'success');
    }
  }

  if (loading || !settings) {
    return <div className="text-sm text-ink-500">Chargement...</div>;
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-display font-bold text-ink-900 dark:text-white">Paramètres</h1>
        <p className="text-sm text-ink-500 dark:text-ink-300 mt-1">Configuration du système de vote</p>
      </div>

      <div className="bg-white dark:bg-ink-800 rounded-2xl border border-ink-100 dark:border-ink-700 p-6 space-y-6">
        <div className="flex items-start gap-4">
          <div className="w-10 h-10 rounded-xl bg-ink-50 dark:bg-ink-700/50 flex items-center justify-center">
            {settings.voting_open ? <Unlock className="h-5 w-5 text-emerald-500" /> : <Lock className="h-5 w-5 text-red-500" />}
          </div>
          <div className="flex-1">
            <h3 className="font-semibold text-ink-900 dark:text-white">État des votes</h3>
            <p className="text-sm text-ink-500 dark:text-ink-300 mt-0.5">
              Contrôle si le public peut voter ou non.
            </p>
            <button
              onClick={() => setSettings({ ...settings, voting_open: !settings.voting_open })}
              className={`mt-3 relative w-12 h-7 rounded-full transition-colors ${settings.voting_open ? 'bg-emerald-500' : 'bg-ink-300 dark:bg-ink-600'}`}
            >
              <span className={`absolute top-1 left-1 w-5 h-5 bg-white rounded-full shadow transition-transform ${settings.voting_open ? 'translate-x-5' : ''}`} />
            </button>
          </div>
        </div>

        <div className="border-t border-ink-100 dark:border-ink-700 pt-6">
          <div className="flex items-start gap-4">
            <div className="w-10 h-10 rounded-xl bg-ink-50 dark:bg-ink-700/50 flex items-center justify-center">
              <Calendar className="h-5 w-5 text-gold-400" />
            </div>
            <div className="flex-1">
              <h3 className="font-semibold text-ink-900 dark:text-white">Année courante</h3>
              <p className="text-sm text-ink-500 dark:text-ink-300 mt-0.5">
                L'année utilisée pour les votes en cours.
              </p>
              <input
                type="number"
                value={settings.current_year}
                onChange={(e) => setSettings({ ...settings, current_year: parseInt(e.target.value) || new Date().getFullYear() })}
                min="2000"
                max="2100"
                className="mt-3 w-32 px-3 py-2 bg-ink-50 dark:bg-ink-700/50 border border-ink-200 dark:border-ink-700 rounded-lg text-sm text-ink-900 dark:text-white focus:outline-none focus:border-gold-400"
              />
            </div>
          </div>
        </div>

        <div className="flex justify-end pt-4 border-t border-ink-100 dark:border-ink-700">
          <button
            onClick={handleSave}
            disabled={saving}
            className="px-4 py-2.5 rounded-lg text-sm font-medium text-ink-950 bg-gold-400 hover:bg-gold-500 transition-colors disabled:opacity-50"
          >
            {saving ? 'Enregistrement...' : 'Enregistrer'}
          </button>
        </div>
      </div>

      <div className="bg-ink-50 dark:bg-ink-800/50 rounded-2xl border border-ink-100 dark:border-ink-700 p-6">
        <div className="flex items-start gap-4">
          <SettingsIcon className="h-5 w-5 text-ink-400 mt-0.5" />
          <div>
            <h3 className="font-semibold text-ink-900 dark:text-white text-sm">Configuration des emails</h3>
            <p className="text-sm text-ink-500 dark:text-ink-300 mt-1">
              Pour l'envoi des codes de confirmation par email, la clé API Resend doit être configurée.
              Si aucune clé n'est configurée, les codes s'affichent dans la console serveur pour les tests.
            </p>
            <p className="text-xs text-ink-400 mt-2">
              Variables requises: <code className="px-1.5 py-0.5 bg-ink-100 dark:bg-ink-700 rounded">RESEND_API_KEY</code>,
              <code className="px-1.5 py-0.5 bg-ink-100 dark:bg-ink-700 rounded ml-1">VOTE_FROM_EMAIL</code>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
