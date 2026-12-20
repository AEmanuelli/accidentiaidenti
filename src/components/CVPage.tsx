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
  { key: 'cvName', label: 'Nomme e cognomme', placeholder: 'Nomme COGNOMME' },
  {
    key: 'cvTitle',
    label: 'Che mestiere faje',
    placeholder: 'Es. ’A regina d’ ’o palazzo',
  },
  {
    key: 'cvContact',
    label: 'Comme te ponno chiammà',
    placeholder: 'Email seria · Città',
  },
  {
    key: 'cvProfile',
    label: 'Chi sì',
    placeholder: 'Dduje righe pe’ fà capì quanto vale ’o core tuo...',
    multiline: true,
    rows: 3,
  },
  {
    key: 'cvExperience',
    label: 'Addò hê faticato',
    placeholder: 'Posto — fatica — anne\nCose belle ca hê fatto...',
    multiline: true,
    rows: 5,
  },
  {
    key: 'cvEducation',
    label: 'Scole e diplome',
    placeholder: 'Scole, corsi, carte...',
    multiline: true,
    rows: 3,
  },
  {
    key: 'cvSkills',
    label: 'Che saje fà buono',
    placeholder: 'Doti, lingue, trucchetti...',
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
        {value?.trim() || 'Manco ancora scritto'}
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
        <p className="text-xs font-semibold tracking-wide text-sage">’A storia mia</p>
        <h2 className="font-display text-4xl font-medium italic text-ink">’O CV mio</h2>
        <p className="text-sm text-muted">
          Pe’ fà na bella figura cu tutti, bella chiara e pulita.
        </p>
        <p className="mt-3 rounded-lg bg-sand px-4 py-3 text-xs leading-relaxed text-sand-ink">
          ’O CV tuo resta privato ccà. Se cagna mentre scrive e ’o può stampà o salvà in PDF.
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.02fr_0.98fr]">
        {/* Modulo */}
        <div className="no-print space-y-4 rounded-xl border border-line bg-paper p-5 md:p-6">
          <h3 className="font-display text-2xl font-medium italic text-ink">
            ’E dati mie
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
                  onToast('’O CV tuo è stipato, bell’e buono!');
                }
              }}
              className="cursor-pointer whitespace-nowrap rounded-lg bg-sage px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-sage-dark"
            >
              Salva ’o CV mio
            </button>
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="cursor-pointer whitespace-nowrap rounded-lg border border-line px-4 py-2.5 text-sm font-medium text-ink transition-colors hover:bg-linen"
            >
              Cancella
            </button>
          </div>
        </div>

        {/* Anteprima in diretta */}
        <div className="rounded-xl border border-line bg-paper p-5 md:p-6 print-cv-sheet">
          <div className="no-print mb-4 flex items-center justify-between gap-3">
            <h3 className="font-display text-2xl font-medium italic text-ink">
              Comme esce
            </h3>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg bg-sage-soft px-3.5 py-2 text-xs font-semibold text-sage-dark transition-colors hover:bg-sage/20"
            >
              <Printer className="h-3.5 w-3.5" />
              Stampa / PDF
            </button>
          </div>

          <div className="min-h-[460px] rounded-xl border border-line bg-white p-6 md:p-7 print-cv-sheet">
            <header className="mb-5 border-b-2 border-sage pb-4">
              <div className="font-display text-3xl font-medium italic leading-tight text-ink md:text-4xl">
                {cv.cvName?.trim() || 'Nomme COGNOMME'}
              </div>
              <div className="mt-0.5 text-sm font-semibold text-sage">
                {cv.cvTitle?.trim() || 'Che mestiere faje'}
              </div>
              <div className="mt-1.5 text-xs text-muted">
                {cv.cvContact?.trim() || 'Comme te chiammano'}
              </div>
            </header>

            <CVSection title="CHI SÌ" value={cv.cvProfile} />
            <CVSection title="FATICHE" value={cv.cvExperience} />
            <CVSection title="SCOLE" value={cv.cvEducation} />
            <CVSection title="CHE SAJE FÀ" value={cv.cvSkills} />
          </div>
        </div>
      </div>

      <ConfirmModal
        open={confirmReset}
        title="Vuò scancellà tutto ’o CV?"
        message="Tutti ’e campi d’ ’o CV se vacano ccà ncoppa."
        confirmLabel="Cancella"
        destructive
        onCancel={() => setConfirmReset(false)}
        onConfirm={async () => {
          setConfirmReset(false);
          await onResetCV();
          onToast('CV pulito liscio!');
        }}
      />
    </div>
  );
}
