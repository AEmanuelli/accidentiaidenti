import { useState } from 'react';
import { Printer } from 'lucide-react';
import type { CVData } from '../types';
import { ConfirmModal } from './Modal';

interface CVPageProps {
  cv: CVData;
  onChangeCV: (next: CVData) => void;
  onSaveCV: (next: CVData) => Promise<boolean>;
  onResetCV: () => Promise<void>;
  onToast: (msg: string) => void;
}

const FIELDS: Array<{
  key: keyof CVData;
  label: string;
  placeholder: string;
  multiline?: boolean;
  rows?: number;
}> = [
  { key: 'cvName', label: 'Nom et prénom', placeholder: 'Prénom NOM' },
  {
    key: 'cvTitle',
    label: 'Intitulé professionnel',
    placeholder: 'Ex. Assistante administrative',
  },
  {
    key: 'cvContact',
    label: 'Coordonnées publiques souhaitées',
    placeholder: 'E-mail professionnel · Ville',
  },
  {
    key: 'cvProfile',
    label: 'Profil',
    placeholder: 'Quelques lignes pour présenter ton parcours...',
    multiline: true,
    rows: 3,
  },
  {
    key: 'cvExperience',
    label: 'Expériences professionnelles',
    placeholder: 'Poste — entreprise — dates\nMissions et réalisations...',
    multiline: true,
    rows: 5,
  },
  {
    key: 'cvEducation',
    label: 'Formation',
    placeholder: 'Diplômes, formations, années...',
    multiline: true,
    rows: 3,
  },
  {
    key: 'cvSkills',
    label: 'Compétences',
    placeholder: 'Compétences, langues, outils...',
    multiline: true,
    rows: 3,
  },
];

function CVSection({ title, value }: { title: string; value?: string }) {
  return (
    <section className="my-4 break-inside-avoid">
      <h4 className="mb-1.5 text-[11px] font-semibold tracking-[0.14em] text-sage">
        {title}
      </h4>
      <p className="whitespace-pre-wrap text-[13px] leading-relaxed text-ink">
        {value?.trim() || 'À compléter'}
      </p>
    </section>
  );
}

export function CVPage({
  cv,
  onChangeCV,
  onSaveCV,
  onResetCV,
  onToast,
}: CVPageProps) {
  const [confirmReset, setConfirmReset] = useState(false);

  const updateField = (key: keyof CVData, value: string) => {
    onChangeCV({ ...cv, [key]: value });
  };

  return (
    <div className="space-y-6">
      <div className="no-print space-y-2">
        <p className="text-xs font-semibold tracking-wide text-sage">Mon parcours</p>
        <h2 className="font-display text-4xl font-medium italic text-ink">Mon CV</h2>
        <p className="text-sm text-muted">
          Un espace pour préparer une présentation claire et professionnelle.
        </p>
        <p className="mt-3 rounded-lg bg-sand px-4 py-3 text-xs leading-relaxed text-sand-ink">
          Ton CV reste privé dans ce navigateur. L’aperçu se met à jour en direct et peut être imprimé ou enregistré en PDF.
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.02fr_0.98fr]">
        {/* Éditeur */}
        <div className="no-print space-y-4 rounded-xl border border-line bg-paper p-5 md:p-6">
          <h3 className="font-display text-2xl font-medium italic text-ink">
            Mes informations
          </h3>

          {FIELDS.map(({ key, label, placeholder, multiline, rows }) => (
            <div key={key}>
              <label htmlFor={key} className="mb-1.5 block text-xs font-semibold text-muted">
                {label}
              </label>
              {multiline ? (
                <textarea
                  id={key}
                  rows={rows ?? 3}
                  value={cv[key] ?? ''}
                  placeholder={placeholder}
                  onChange={(e) => updateField(key, e.target.value)}
                  className="w-full resize-y rounded-lg border border-line bg-white px-3.5 py-2.5 text-sm leading-relaxed text-ink outline-none focus:border-sage"
                />
              ) : (
                <input
                  id={key}
                  type="text"
                  value={cv[key] ?? ''}
                  placeholder={placeholder}
                  onChange={(e) => updateField(key, e.target.value)}
                  className="w-full rounded-lg border border-line bg-white px-3.5 py-2.5 text-sm text-ink outline-none focus:border-sage"
                />
              )}
            </div>
          ))}

          <div className="flex flex-wrap gap-2.5 pt-2">
            <button
              type="button"
              onClick={async () => {
                if (await onSaveCV(cv)) {
                  onToast('Ton CV est enregistré.');
                }
              }}
              className="cursor-pointer whitespace-nowrap rounded-lg bg-sage px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-sage-dark"
            >
              Enregistrer mon CV
            </button>
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="cursor-pointer whitespace-nowrap rounded-lg border border-line px-4 py-2.5 text-sm font-medium text-ink transition-colors hover:bg-linen"
            >
              Effacer
            </button>
          </div>
        </div>

        {/* Aperçu temps réel */}
        <div className="rounded-xl border border-line bg-paper p-5 md:p-6 print-cv-sheet">
          <div className="no-print mb-4 flex items-center justify-between gap-3">
            <h3 className="font-display text-2xl font-medium italic text-ink">
              Aperçu du CV
            </h3>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg bg-sage-soft px-3.5 py-2 text-xs font-semibold text-sage-dark transition-colors hover:bg-sage/20"
            >
              <Printer className="h-3.5 w-3.5" />
              Imprimer / PDF
            </button>
          </div>

          <div className="min-h-[460px] rounded-xl border border-line bg-white p-6 md:p-7 print-cv-sheet">
            <header className="mb-5 border-b-2 border-sage pb-4">
              <div className="font-display text-3xl font-medium italic leading-tight text-ink md:text-4xl">
                {cv.cvName?.trim() || 'Prénom NOM'}
              </div>
              <div className="mt-0.5 text-sm font-semibold text-sage">
                {cv.cvTitle?.trim() || 'Intitulé professionnel'}
              </div>
              <div className="mt-1.5 text-xs text-muted">
                {cv.cvContact?.trim() || 'Coordonnées'}
              </div>
            </header>

            <CVSection title="PROFIL" value={cv.cvProfile} />
            <CVSection title="EXPÉRIENCES" value={cv.cvExperience} />
            <CVSection title="FORMATION" value={cv.cvEducation} />
            <CVSection title="COMPÉTENCES" value={cv.cvSkills} />
          </div>
        </div>
      </div>

      <ConfirmModal
        open={confirmReset}
        title="Effacer le CV ?"
        message="Tous les champs du CV seront vidés sur cet appareil."
        confirmLabel="Effacer"
        destructive
        onCancel={() => setConfirmReset(false)}
        onConfirm={async () => {
          setConfirmReset(false);
          await onResetCV();
          onToast('CV réinitialisé.');
        }}
      />
    </div>
  );
}
