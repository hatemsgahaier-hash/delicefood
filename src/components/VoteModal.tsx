import { useEffect, useState } from 'react';
import { Mail, ArrowRight, ArrowLeft, Check, Loader2, RefreshCw, Vote as VoteIcon, PartyPopper } from 'lucide-react';
import { Modal, ModalHeader } from '@/components/Modal';
import { VerificationCodeInput } from '@/components/VerificationCodeInput';
import { useToast } from '@/components/Toast';
import { sendVoteCode, verifyVoteCode } from '@/lib/voteService';
import { supabase } from '@/lib/supabase';
import type { Candidate, Category } from '@/types';

type VoteModalProps = {
  open: boolean;
  onClose: () => void;
  candidate: Candidate | null;
  category: Category | null;
};

type Step = 'candidate' | 'email' | 'code' | 'success';

export function VoteModal({ open, onClose, candidate, category }: VoteModalProps) {
  const { toast } = useToast();
  const [step, setStep] = useState<Step>('candidate');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [votingOpen, setVotingOpen] = useState(true);
  const [resendCountdown, setResendCountdown] = useState(0);

  useEffect(() => {
    if (open) {
      setStep('candidate');
      setEmail('');
      setCode('');
      setLoading(false);
      setResendCountdown(0);
      supabase
        .from('vote_settings')
        .select('voting_open')
        .eq('id', 1)
        .maybeSingle()
        .then(({ data }) => setVotingOpen(data?.voting_open ?? true));
    }
  }, [open]);

  useEffect(() => {
    if (resendCountdown <= 0) return;
    const timer = setTimeout(() => setResendCountdown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendCountdown]);

  if (!candidate || !category) return null;

  const steps: { id: Step; label: string }[] = [
    { id: 'candidate', label: 'Candidat' },
    { id: 'email', label: 'Email' },
    { id: 'code', label: 'Code' },
    { id: 'success', label: 'Confirmation' },
  ];
  const currentIdx = steps.findIndex((s) => s.id === step);

  async function handleSendCode() {
    if (!email || !candidate || !category) return;
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      toast('Adresse email invalide.', 'error');
      return;
    }

    setLoading(true);
    const result = await sendVoteCode(email, category.id, candidate.id, category.year);
    setLoading(false);

    if (result.success) {
      setStep('code');
      setResendCountdown(60);
      toast('Code envoyé à votre adresse email.', 'success');
      if (result.dev_code) {
        toast(`Code de test: ${result.dev_code}`, 'info');
      }
    } else {
      toast(result.error || 'Erreur.', 'error');
    }
  }

  async function handleVerifyCode() {
    if (code.length !== 6 || !candidate || !category) return;
    setLoading(true);
    const result = await verifyVoteCode(code, email, category.id, candidate.id, category.year);
    setLoading(false);

    if (result.success) {
      setStep('success');
    } else {
      toast(result.error || 'Erreur.', 'error');
      setCode('');
    }
  }

  async function handleResend() {
    if (resendCountdown > 0 || !candidate || !category) return;
    setLoading(true);
    const result = await sendVoteCode(email, category.id, candidate.id, category.year);
    setLoading(false);
    if (result.success) {
      setResendCountdown(60);
      toast('Nouveau code envoyé.', 'success');
      if (result.dev_code) {
        toast(`Code de test: ${result.dev_code}`, 'info');
      }
    } else {
      toast(result.error || 'Erreur.', 'error');
    }
  }

  return (
    <Modal open={open} onClose={onClose} maxWidth="lg" closeOnBackdrop={false}>
      <ModalHeader title="Voter" onClose={onClose} />

      {!votingOpen && (
        <div className="p-6">
          <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-xl p-6 text-center">
            <VoteIcon className="h-8 w-8 text-amber-500 mx-auto mb-2" />
            <p className="text-sm text-amber-800 dark:text-amber-300">
              Les votes sont actuellement fermés.
            </p>
          </div>
        </div>
      )}

      {votingOpen && (
        <>
          {/* Progress indicator */}
          <div className="px-6 pt-4">
            <div className="flex items-center gap-2">
              {steps.map((s, i) => (
                <div key={s.id} className="flex items-center flex-1 last:flex-none">
                  <div className={`flex items-center gap-2 ${i <= currentIdx ? 'text-gold-600 dark:text-gold-400' : 'text-ink-300 dark:text-ink-600'}`}>
                    <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-colors ${
                      i < currentIdx
                        ? 'bg-gold-400 text-ink-950'
                        : i === currentIdx
                        ? 'bg-gold-100 dark:bg-gold-400/20 text-gold-600 dark:text-gold-400 ring-2 ring-gold-400'
                        : 'bg-ink-100 dark:bg-ink-700 text-ink-400'
                    }`}>
                      {i < currentIdx ? <Check className="h-4 w-4" /> : i + 1}
                    </div>
                    <span className="text-xs font-medium hidden sm:block">{s.label}</span>
                  </div>
                  {i < steps.length - 1 && (
                    <div className={`flex-1 h-0.5 mx-2 rounded ${i < currentIdx ? 'bg-gold-400' : 'bg-ink-100 dark:bg-ink-700'}`} />
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="p-6">
            {/* Step 1: Candidate */}
            {step === 'candidate' && (
              <div className="space-y-4 animate-fade-in">
                <div className="flex gap-4 items-center">
                  <div className="w-20 h-20 rounded-xl overflow-hidden bg-ink-100 dark:bg-ink-700 flex-shrink-0">
                    {candidate.photo_url ? (
                      <img src={candidate.photo_url} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-xl font-display font-bold text-ink-300">
                        {candidate.first_name.charAt(0)}{candidate.last_name.charAt(0)}
                      </div>
                    )}
                  </div>
                  <div className="min-w-0">
                    <span className="text-xs font-bold text-gold-600 dark:text-gold-400 bg-gold-50 dark:bg-gold-400/10 px-2 py-0.5 rounded">
                      {category.acronym}
                    </span>
                    <h3 className="font-display font-bold text-xl text-ink-900 dark:text-white mt-1">
                      {candidate.first_name} {candidate.last_name}
                    </h3>
                    <p className="text-sm text-ink-500 dark:text-ink-300">{category.name}</p>
                  </div>
                </div>

                {candidate.description && (
                  <p className="text-sm text-ink-600 dark:text-ink-300 leading-relaxed bg-ink-50 dark:bg-ink-700/30 rounded-xl p-4">
                    {candidate.description}
                  </p>
                )}

                <button
                  onClick={() => setStep('email')}
                  className="w-full py-3 bg-gradient-to-r from-gold-300 to-gold-500 text-ink-950 font-semibold rounded-xl hover:from-gold-400 hover:to-gold-600 transition-all shadow-lg shadow-gold-500/20 flex items-center justify-center gap-2"
                >
                  Voter pour ce candidat
                  <ArrowRight className="h-5 w-5" />
                </button>
              </div>
            )}

            {/* Step 2: Email */}
            {step === 'email' && (
              <div className="space-y-4 animate-fade-in">
                <div>
                  <h3 className="font-semibold text-ink-900 dark:text-white">Votre adresse email</h3>
                  <p className="text-sm text-ink-500 dark:text-ink-300 mt-1">
                    Un code de confirmation vous sera envoyé pour valider votre vote.
                  </p>
                </div>

                <div className="bg-ink-50 dark:bg-ink-700/30 rounded-xl p-3 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg overflow-hidden bg-ink-100 dark:bg-ink-700 flex-shrink-0">
                    {candidate.photo_url ? (
                      <img src={candidate.photo_url} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-sm font-bold text-ink-300">
                        {candidate.first_name.charAt(0)}{candidate.last_name.charAt(0)}
                      </div>
                    )}
                  </div>
                  <div className="text-sm">
                    <p className="font-medium text-ink-900 dark:text-white">{candidate.first_name} {candidate.last_name}</p>
                    <p className="text-xs text-gold-600 dark:text-gold-400">{category.acronym} · {category.year}</p>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-ink-700 dark:text-ink-200 mb-1.5">Adresse email</label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-400" />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="votre@email.com"
                      className="w-full pl-10 pr-4 py-3 bg-white dark:bg-ink-700/50 border border-ink-200 dark:border-ink-600 rounded-xl text-sm text-ink-900 dark:text-white focus:outline-none focus:border-gold-400 focus:ring-2 focus:ring-gold-400/20"
                    />
                  </div>
                </div>

                <div className="flex gap-3">
                  <button
                    onClick={() => setStep('candidate')}
                    className="px-4 py-3 rounded-xl text-sm font-medium text-ink-700 dark:text-ink-200 bg-ink-100 dark:bg-ink-700 hover:bg-ink-200 dark:hover:bg-ink-600 transition-colors flex items-center gap-1.5"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    Retour
                  </button>
                  <button
                    onClick={handleSendCode}
                    disabled={!email || loading}
                    className="flex-1 py-3 bg-gradient-to-r from-gold-300 to-gold-500 text-ink-950 font-semibold rounded-xl hover:from-gold-400 hover:to-gold-600 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : <>Recevoir mon code <ArrowRight className="h-5 w-5" /></>}
                  </button>
                </div>
              </div>
            )}

            {/* Step 3: Code */}
            {step === 'code' && (
              <div className="space-y-5 animate-fade-in">
                <div className="text-center">
                  <h3 className="font-semibold text-ink-900 dark:text-white">Code de confirmation</h3>
                  <p className="text-sm text-ink-500 dark:text-ink-300 mt-1">
                    Nous avons envoyé un code à 6 chiffres à<br />
                    <span className="font-medium text-ink-700 dark:text-ink-200">{email}</span>
                  </p>
                </div>

                <VerificationCodeInput value={code} onChange={setCode} disabled={loading} />

                <button
                  onClick={handleVerifyCode}
                  disabled={code.length !== 6 || loading}
                  className="w-full py-3 bg-gradient-to-r from-gold-300 to-gold-500 text-ink-950 font-semibold rounded-xl hover:from-gold-400 hover:to-gold-600 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : <>Confirmer mon vote <Check className="h-5 w-5" /></>}
                </button>

                <div className="flex items-center justify-between text-sm">
                  <button
                    onClick={() => setStep('email')}
                    className="text-ink-500 hover:text-ink-900 dark:hover:text-white flex items-center gap-1.5"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    Changer l'email
                  </button>
                  <button
                    onClick={handleResend}
                    disabled={resendCountdown > 0 || loading}
                    className="text-gold-600 dark:text-gold-400 font-medium flex items-center gap-1.5 disabled:opacity-40"
                  >
                    <RefreshCw className="h-4 w-4" />
                    {resendCountdown > 0 ? `Renvoyer (${resendCountdown}s)` : 'Renvoyer le code'}
                  </button>
                </div>
              </div>
            )}

            {/* Step 4: Success */}
            {step === 'success' && (
              <div className="text-center py-6 space-y-4 animate-scale-in">
                <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-gradient-to-br from-gold-300 to-gold-500 shadow-lg shadow-gold-500/30">
                  <PartyPopper className="h-10 w-10 text-white" />
                </div>
                <div>
                  <h3 className="font-display font-bold text-2xl text-ink-900 dark:text-white">Merci !</h3>
                  <p className="text-sm text-ink-500 dark:text-ink-300 mt-1">
                    Votre vote pour <strong className="text-ink-900 dark:text-white">{candidate.first_name} {candidate.last_name}</strong> dans la catégorie <strong className="text-gold-600 dark:text-gold-400">{category.acronym}</strong> a bien été enregistré.
                  </p>
                </div>
                <button
                  onClick={onClose}
                  className="px-6 py-2.5 bg-ink-100 dark:bg-ink-700 text-ink-700 dark:text-ink-200 font-medium rounded-xl hover:bg-ink-200 dark:hover:bg-ink-600 transition-colors"
                >
                  Fermer
                </button>
              </div>
            )}
          </div>
        </>
      )}
    </Modal>
  );
}
