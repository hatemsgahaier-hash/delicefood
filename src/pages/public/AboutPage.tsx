import { Trophy, Shield, Mail, Vote as VoteIcon, Users, Calendar } from 'lucide-react';

export function AboutPage() {
  return (
    <div className="animate-fade-in">
      <section className="relative overflow-hidden bg-gradient-to-br from-ink-950 via-ink-900 to-ink-950 text-white py-20">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-gold-400/10 rounded-full blur-3xl" />
        <div className="relative max-w-3xl mx-auto px-4 sm:px-6 text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-gold-300 to-gold-600 shadow-xl shadow-gold-500/20 mb-6">
            <Trophy className="h-8 w-8 text-white" />
          </div>
          <h1 className="font-display font-bold text-3xl sm:text-5xl tracking-tight">À propos de REWARDS</h1>
          <p className="mt-6 text-lg text-ink-300">
            La cérémonie annuelle qui célèbre et récompense les talents dans toutes les catégories.
            Votez pour vos favoris et participez à l'événement.
          </p>
        </div>
      </section>

      <section className="max-w-4xl mx-auto px-4 sm:px-6 py-16 space-y-12">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="flex gap-4">
            <div className="w-12 h-12 rounded-xl bg-gold-50 dark:bg-gold-400/10 flex items-center justify-center flex-shrink-0">
              <VoteIcon className="h-6 w-6 text-gold-500" />
            </div>
            <div>
              <h3 className="font-semibold text-ink-900 dark:text-white">Vote sécurisé</h3>
              <p className="text-sm text-ink-500 dark:text-ink-300 mt-1">
                Chaque vote est protégé par une vérification par email.
                Un code de confirmation à 6 chiffres est envoyé pour valider chaque vote.
              </p>
            </div>
          </div>

          <div className="flex gap-4">
            <div className="w-12 h-12 rounded-xl bg-gold-50 dark:bg-gold-400/10 flex items-center justify-center flex-shrink-0">
              <Shield className="h-6 w-6 text-gold-500" />
            </div>
            <div>
              <h3 className="font-semibold text-ink-900 dark:text-white">Un vote par catégorie</h3>
              <p className="text-sm text-ink-500 dark:text-ink-300 mt-1">
                Une adresse email peut voter une seule fois par catégorie et par année.
                Vous pouvez voter dans toutes les catégories, une fois chacune.
              </p>
            </div>
          </div>

          <div className="flex gap-4">
            <div className="w-12 h-12 rounded-xl bg-gold-50 dark:bg-gold-400/10 flex items-center justify-center flex-shrink-0">
              <Users className="h-6 w-6 text-gold-500" />
            </div>
            <div>
              <h3 className="font-semibold text-ink-900 dark:text-white">Des talents variés</h3>
              <p className="text-sm text-ink-500 dark:text-ink-300 mt-1">
                Sport, musique, cinéma, et bien d'autres catégories pour célébrer
                l'excellence dans tous les domaines.
              </p>
            </div>
          </div>

          <div className="flex gap-4">
            <div className="w-12 h-12 rounded-xl bg-gold-50 dark:bg-gold-400/10 flex items-center justify-center flex-shrink-0">
              <Calendar className="h-6 w-6 text-gold-500" />
            </div>
            <div>
              <h3 className="font-semibold text-ink-900 dark:text-white">Éditions annuelles</h3>
              <p className="text-sm text-ink-500 dark:text-ink-300 mt-1">
                Chaque année, de nouvelles catégories et candidats sont proposés au vote.
                Retrouvez les archives des éditions précédentes dans la section Archives.
              </p>
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-ink-50 to-white dark:from-ink-800 dark:to-ink-900 rounded-2xl border border-ink-100 dark:border-ink-700 p-8 text-center">
          <Mail className="h-8 w-8 text-gold-400 mx-auto mb-3" />
          <h3 className="font-display font-semibold text-lg text-ink-900 dark:text-white">
            Comment participer ?
          </h3>
          <p className="text-sm text-ink-500 dark:text-ink-300 mt-2 max-w-xl mx-auto">
            Choisissez une catégorie, sélectionnez un candidat, saisissez votre email,
            recevez votre code de confirmation et validez votre vote. C'est simple et sécurisé.
          </p>
        </div>
      </section>
    </div>
  );
}
