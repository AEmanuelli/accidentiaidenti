import { useRef, useState } from 'react';
import {
  Camera,
  Download,
  FileText,
  GitMerge,
  Plus,
  Printer,
  Sparkles,
  Trash2,
  Upload,
  User as UserIcon,
} from 'lucide-react';
import { LIMITS } from '../lib/firebaseConstants';
import { extractTextFromPDF } from '../lib/pdfExtract';
import { compressImage, safeImgSrc } from '../lib/storage';
import type { CVData, CVVersion, CVVersionKind } from '../types';
import { ConfirmModal } from './Modal';

interface CVPageProps {
  cv: CVData;
  cvVersions: CVVersion[];
  onChangeCV: (next: CVData) => void;
  onSaveCV: (next: CVData) => Promise<boolean>;
  onResetCV: () => Promise<void>;
  onSaveCVVersion: (version: CVVersion, isEdit?: boolean) => Promise<boolean>;
  onDeleteCVVersion: (id: number) => Promise<void>;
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
    label: 'Chi sò',
    placeholder: 'Dduje righe pe’ fà capì quanto vale ’o core tuo...',
    multiline: true,
    rows: 3,
  },
  {
    key: 'cvExperience',
    label: 'Addò aggio faticato',
    placeholder: 'Posto — fatica — anne\nCose belle ca aggio fatto...',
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
    label: 'Che saccio fà buono',
    placeholder: 'Doti, lingue, trucchetti...',
    multiline: true,
    rows: 3,
  },
];

const QUICK_ADD_SECTIONS: Array<{ key: keyof CVData; label: string; placeholder: string }> = [
  {
    key: 'cvExperience',
    label: 'Addò aggio faticato',
    placeholder: 'Es. Ristorante Bella Napoli — Responsabile (2024–2026)',
  },
  {
    key: 'cvEducation',
    label: 'Scole e diplome',
    placeholder: 'Es. Corso ’e pasticceria / Diploma…',
  },
  {
    key: 'cvSkills',
    label: 'Che saccio fà buono',
    placeholder: 'Es. Italiano, francese, gestione squadra…',
  },
  {
    key: 'cvProfile',
    label: 'Chi sò',
    placeholder: 'Es. Sempe cu ’o sorriso e precisione…',
  },
  {
    key: 'cvContact',
    label: 'Comme te ponno chiammà',
    placeholder: 'Es. +33 6 … / email@…',
  },
];

const NEAPOLITAN_SAMPLE_CV: CVData = {
  cvName: 'Mamma Bella NAPULITANA',
  cvTitle: '’A Regina d’ ’a Casa e Maestra ’e Vita',
  cvContact: 'Napule · Telefono sempe appicciato · mamma@esempio.it',
  cvProfile:
    'Donna d’ ’o core gruosso, precisa comme nu rrologio svizzero e paziente comme na santa. Risolvo ’e guaje primma ca arrivano e tenco tutta ’a famiglia ’n riga cu nu sulo sguardo.',
  cvExperience: [
    'Direttrice Generale d’ ’a Casa — 2000–Oggi\nGestione completa ’e tutte ’e crisi domestiche, cucina ’a domenica pe’ dudece persone e supervisione d’ ’a serenità generale.',
    'Consulente ’e Ragù e Buon Senso — Da sempe\nControllo qualità d’ ’o sugo ca pippèa pe’ sei ore e consigli pratici ca valono cchiù ’e nu master universitario.',
  ].join('\n\n'),
  cvEducation: [
    'Laurea in Pazienza Infinita — Università d’ ’a Vita',
    'Diploma ’e Cucina d’ ’a Nonna cu lode e abbraccio',
  ].join('\n'),
  cvSkills: [
    'Napulitano doc, italiano perfetto e francese cu stile',
    'Trova ’e ccose perdute dinto a dduje seconde',
    'Organizzazzione impeccabile, cuore d’oro e mani fatate',
  ].join('\n'),
};

function formatNeapolitanCVText(cv: CVData): string {
  return [
    '’O CURRICULUM D’ ’A SIGNORA',
    '==========================',
    cv.cvName?.trim() || 'Nomme COGNOMME',
    cv.cvTitle?.trim() || 'Che mestiere faje',
    cv.cvContact?.trim() || 'Comme te chiammano',
    '',
    'CHI SÒ',
    cv.cvProfile?.trim() || 'Manco ancora scritto',
    '',
    'FATICHE & MESTIERE',
    cv.cvExperience?.trim() || 'Manco ancora scritto',
    '',
    'SCOLE & DIPLOME',
    cv.cvEducation?.trim() || 'Manco ancora scritto',
    '',
    'CHE SACCIO FÀ BUONO',
    cv.cvSkills?.trim() || 'Manco ancora scritto',
    '',
    '— Scritto a Napule cu ’o core · ’O munno suo',
  ].join('\n');
}

/**
 * Lightweight client-side extractor for pasted or uploaded CV text (including PDFs).
 * Detects common Italian, French, English, and Neapolitan section headers.
 */
function parseRawCVText(rawText: string): CVData {
  const lines = rawText.split(/\r?\n/).map((l) => l.trim());
  type TextField = Exclude<keyof CVData, 'cvPhoto'>;
  const sections: Record<TextField, string[]> = {
    cvName: [],
    cvTitle: [],
    cvContact: [],
    cvProfile: [],
    cvExperience: [],
    cvEducation: [],
    cvSkills: [],
  };

  let currentSection: TextField = 'cvProfile';
  let headerLinesCount = 0;

  for (const line of lines) {
    if (!line) continue;
    const lower = line.toLowerCase();

    if (
      /^(esperienz[ae]|exp[ée]riences?|lavoro|fatiche|carri[èe]re|parcours|work experience|employment)\b/.test(
        lower
      )
    ) {
      currentSection = 'cvExperience';
      continue;
    }
    if (
      /^(formazion[ei]|istruzione|scole|education|diplom[ie]|studies|[ée]tudes|corsi)\b/.test(
        lower
      )
    ) {
      currentSection = 'cvEducation';
      continue;
    }
    if (
      /^(competenze|comp[ée]tences|skills|lingue|langues|languages|capacit[àa]|che saje f[àa]|che saccio f[àa]|atouts)\b/.test(
        lower
      )
    ) {
      currentSection = 'cvSkills';
      continue;
    }
    if (
      /^(profilo|profil|chi s[ìi]|chi s[òo]|summary|about|obiettiv[io]|pr[ée]sentation)\b/.test(lower)
    ) {
      currentSection = 'cvProfile';
      continue;
    }
    if (
      headerLinesCount < 3 &&
      (/@|\+?\d[\d\s.-]{6,}/.test(line) || /^(tel|email|mail|contatt|contact)\b/i.test(lower))
    ) {
      sections.cvContact.push(line);
      headerLinesCount += 1;
      continue;
    }
    if (headerLinesCount === 0 && line.length <= 60) {
      sections.cvName.push(line);
      headerLinesCount += 1;
      continue;
    }
    if (headerLinesCount === 1 && line.length <= 80 && !sections.cvTitle.length) {
      sections.cvTitle.push(line);
      headerLinesCount += 1;
      continue;
    }

    sections[currentSection].push(line);
  }

  return {
    cvName: sections.cvName.join(' '),
    cvTitle: sections.cvTitle.join(' '),
    cvContact: sections.cvContact.join(' · '),
    cvProfile: sections.cvProfile.join('\n'),
    cvExperience: sections.cvExperience.join('\n'),
    cvEducation: sections.cvEducation.join('\n'),
    cvSkills: sections.cvSkills.join('\n'),
  };
}

function appendUniqueLines(existing: string | undefined, incoming: string | undefined): string {
  const base = (existing ?? '').trim();
  const add = (incoming ?? '').trim();
  if (!add) return base;
  if (!base) return add;

  const baseLines = new Set(
    base
      .split(/\r?\n/)
      .map((l) => l.trim().toLowerCase())
      .filter(Boolean)
  );
  const newLines = add
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l && !baseLines.has(l.toLowerCase()));

  if (!newLines.length) return base;
  return `${base}\n${newLines.join('\n')}`;
}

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
  cvVersions,
  onChangeCV,
  onSaveCV,
  onResetCV,
  onSaveCVVersion,
  onDeleteCVVersion,
  onToast,
}: CVPageProps) {
  const [confirmReset, setConfirmReset] = useState(false);
  const [confirmSample, setConfirmSample] = useState(false);
  const [pendingDeleteVersion, setPendingDeleteVersion] = useState<CVVersion | null>(null);

  // Import old/new CV state (PDF + text files + paste)
  const [importLabel, setImportLabel] = useState('');
  const [importKind, setImportKind] = useState<CVVersionKind>('vecchio');
  const [importRawText, setImportRawText] = useState('');
  const [readingFile, setReadingFile] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Quick-add new info state
  const [quickField, setQuickField] = useState<keyof CVData>('cvExperience');
  const [quickText, setQuickText] = useState('');
  const photoInputRef = useRef<HTMLInputElement>(null);

  const safePhoto = safeImgSrc(cv.cvPhoto);
  const hasCurrentCV = Object.values(cv).some(
    (v) => typeof v === 'string' && v.trim().length > 0
  );

  const updateField = (key: keyof CVData, value: string) => {
    onChangeCV({ ...cv, [key]: value });
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      let data = await compressImage(file, 480, 0.78);
      if (data.length > LIMITS.CV_PHOTO_MAX) {
        data = await compressImage(file, 360, 0.65);
      }
      if (data.length > LIMITS.CV_PHOTO_MAX) {
        onToast('Sta fota è troppo grossa pe’ ’o CV!');
        return;
      }
      const next: CVData = { ...cv, cvPhoto: data };
      onChangeCV(next);
      if (await onSaveCV(next)) {
        onToast('Fota d’ ’o CV salvata, che bella faccia!');
      }
    } catch {
      onToast('Nun aggio potuto leggere sta fota!');
    }
  };

  const handleRemovePhoto = async () => {
    const next: CVData = { ...cv, cvPhoto: '' };
    onChangeCV(next);
    if (await onSaveCV(next)) {
      onToast('Fota levata d’ ’o CV.');
    }
  };

  const handleFileImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const lowerName = file.name.toLowerCase();
    const isPdf = file.type === 'application/pdf' || lowerName.endsWith('.pdf');

    if (lowerName.endsWith('.docx') || lowerName.endsWith('.doc')) {
      onToast('Pe’ Word, salva comme PDF o copia ’o testo ccà sotto!');
      return;
    }

    setReadingFile(true);
    try {
      if (isPdf) {
        const { text, numPages } = await extractTextFromPDF(file);
        const trimmed = text.trim();
        if (!trimmed) {
          onToast('Stu PDF pare na fota (senza testo): ’ncolla ’e parole ccà sotto!');
          return;
        }
        setImportRawText(trimmed.slice(0, LIMITS.RAW_CV_MAX));
        if (!importLabel.trim()) {
          setImportLabel(file.name.replace(/\.[^.]+$/, ''));
        }
        onToast(
          `PDF letto (${numPages} pag.)! Mò prèmm’ «Salva dinto ll’archivio»!`
        );
      } else {
        const text = await file.text();
        setImportRawText(text.slice(0, LIMITS.RAW_CV_MAX));
        if (!importLabel.trim()) {
          setImportLabel(file.name.replace(/\.[^.]+$/, ''));
        }
        onToast('Testo d’ ’o CV carecato!');
      }
    } catch (err) {
      console.error('CV import error:', err);
      onToast('Nun aggio potuto leggere stu file!');
    } finally {
      setReadingFile(false);
    }
  };

  const handleSaveImportedVersion = async (e: React.FormEvent) => {
    e.preventDefault();
    const raw = importRawText.trim().slice(0, LIMITS.RAW_CV_MAX);
    if (!raw) {
      onToast('Miette ’o testo o careca nu PDF primma ’e salvà!');
      return;
    }
    const parsed = parseRawCVText(raw);
    const label =
      importLabel.trim() ||
      `${importKind === 'vecchio' ? 'CV vecchio' : 'CV nuovo'} (${new Date().toLocaleDateString('it-IT')})`;
    const version: CVVersion = {
      id: Date.now(),
      label,
      kind: importKind,
      rawText: raw,
      savedAt: new Date().toLocaleDateString('it-IT'),
      ...parsed,
    };
    const ok = await onSaveCVVersion(version, false);
    if (ok) {
      setImportLabel('');
      setImportRawText('');
      onToast('CV stipato pe’ sempe dinto ll’archivio!');
    }
  };

  const handleSnapshotCurrentCV = async () => {
    if (!hasCurrentCV) {
      onToast('’O CV ’e mò sta ancora vacante!');
      return;
    }
    const rawText = formatNeapolitanCVText(cv).slice(0, LIMITS.RAW_CV_MAX);

    const label =
      importLabel.trim() ||
      `${importKind === 'vecchio' ? 'CV vecchio' : 'CV nuovo'} (${new Date().toLocaleDateString('it-IT')})`;

    const version: CVVersion = {
      id: Date.now(),
      label,
      kind: importKind,
      rawText,
      savedAt: new Date().toLocaleDateString('it-IT'),
      cvName: cv.cvName ?? '',
      cvTitle: cv.cvTitle ?? '',
      cvContact: cv.cvContact ?? '',
      cvProfile: cv.cvProfile ?? '',
      cvExperience: cv.cvExperience ?? '',
      cvEducation: cv.cvEducation ?? '',
      cvSkills: cv.cvSkills ?? '',
      cvPhoto: safeImgSrc(cv.cvPhoto),
    };
    const ok = await onSaveCVVersion(version, false);
    if (ok) {
      setImportLabel('');
      onToast('Versione d’ ’o CV salvata pe’ sempe!');
    }
  };

  const handleLoadVersion = async (v: CVVersion) => {
    const next: CVData = {
      cvName: v.cvName ?? '',
      cvTitle: v.cvTitle ?? '',
      cvContact: v.cvContact ?? '',
      cvProfile: v.cvProfile ?? '',
      cvExperience: v.cvExperience ?? '',
      cvEducation: v.cvEducation ?? '',
      cvSkills: v.cvSkills ?? '',
      cvPhoto: safeImgSrc(v.cvPhoto) || safeImgSrc(cv.cvPhoto),
    };
    onChangeCV(next);
    if (await onSaveCV(next)) {
      onToast(`Carecato «${v.label}» dinto ’o CV!`);
    }
  };

  const handleMergeVersion = async (v: CVVersion) => {
    const next: CVData = {
      cvName: cv.cvName?.trim() || v.cvName || '',
      cvTitle: cv.cvTitle?.trim() || v.cvTitle || '',
      cvContact: appendUniqueLines(cv.cvContact, v.cvContact),
      cvProfile: appendUniqueLines(cv.cvProfile, v.cvProfile),
      cvExperience: appendUniqueLines(cv.cvExperience, v.cvExperience),
      cvEducation: appendUniqueLines(cv.cvEducation, v.cvEducation),
      cvSkills: appendUniqueLines(cv.cvSkills, v.cvSkills),
      cvPhoto: safeImgSrc(cv.cvPhoto) || safeImgSrc(v.cvPhoto),
    };
    onChangeCV(next);
    if (await onSaveCV(next)) {
      onToast(`Dati ’e «${v.label}» uniti senza perdere niente!`);
    }
  };

  const handleQuickAddInfo = async (e: React.FormEvent) => {
    e.preventDefault();
    const val = quickText.trim();
    if (!val) {
      onToast('Scrive primma ’a cosa nova da mettere!');
      return;
    }
    const nextValue =
      quickField === 'cvContact'
        ? cv.cvContact?.trim()
          ? `${cv.cvContact.trim()} · ${val}`
          : val
        : appendUniqueLines(cv[quickField], val);
    const next: CVData = { ...cv, [quickField]: nextValue };
    onChangeCV(next);
    if (await onSaveCV(next)) {
      setQuickText('');
      onToast('Informazione nova aggiunta e salvata!');
    }
  };

  const applySampleCV = async () => {
    onChangeCV(NEAPOLITAN_SAMPLE_CV);
    if (await onSaveCV(NEAPOLITAN_SAMPLE_CV)) {
      onToast('CV napulitano pronto pe’ stampà!');
    }
  };

  const handlePrintPDF = () => {
    const prevTitle = document.title;
    document.title = 'CV-napulitano';
    const restore = () => {
      document.title = prevTitle;
      window.removeEventListener('afterprint', restore);
    };
    window.addEventListener('afterprint', restore);
    window.print();
    window.setTimeout(restore, 1500);
  };

  const handleDownloadTxt = () => {
    const content = formatNeapolitanCVText(cv);
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'cv-napulitano.txt';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    onToast('CV napulitano scaricato!');
  };

  const selectedQuickMeta =
    QUICK_ADD_SECTIONS.find((s) => s.key === quickField) ?? QUICK_ADD_SECTIONS[0];

  return (
    <div className="space-y-6">
      <div className="no-print space-y-2">
        <p className="text-xs font-semibold tracking-wide text-sage">’A storia mia</p>
        <h2 className="font-display text-4xl font-medium italic text-ink">’O CV mio</h2>
        <p className="text-sm text-muted">
          Careca ’e CV viecchie e nuove (pure in PDF!), unisce ’e dati e stampa nu bellu CV napulitano.
        </p>
      </div>

      {/* Archive & Import old/new CVs + Quick add new info */}
      <div className="no-print grid gap-5 lg:grid-cols-2">
        {/* Import old / new CV */}
        <section className="space-y-4 rounded-xl border border-line bg-paper p-5 md:p-6">
          <div>
            <h3 className="font-display text-2xl font-medium italic text-ink">
              Miette CV viecchie e nuove (PDF / testo)
            </h3>
            <p className="mt-1 text-xs text-muted">
              Careca nu file <strong>.pdf</strong> o <strong>.txt</strong> (o ’ncolla ’o testo): ’o sito legge tutto dinto ’o browser tuo senza mandà niente a nisciuno.
            </p>
          </div>

          <form onSubmit={handleSaveImportedVersion} className="space-y-3">
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-[1fr_140px]">
              <input
                type="text"
                aria-label="Nomme d’ ’o CV"
                value={importLabel}
                onChange={(e) => setImportLabel(e.target.value)}
                placeholder="Es. CV vecchio 2019 / CV nuovo"
                className="w-full rounded-lg border border-line bg-white px-3.5 py-2 text-sm text-ink outline-none focus:border-sage"
              />
              <select
                aria-label="Tipo ’e CV"
                value={importKind}
                onChange={(e) => setImportKind(e.target.value as CVVersionKind)}
                className="w-full rounded-lg border border-line bg-white px-3 py-2 text-sm text-ink outline-none focus:border-sage"
              >
                <option value="vecchio">CV vecchio</option>
                <option value="nuovo">CV nuovo</option>
              </select>
            </div>

            <textarea
              rows={4}
              value={importRawText}
              onChange={(e) => setImportRawText(e.target.value)}
              placeholder="Careca nu PDF ccà sotto o ’ncolla ’o testo d’ ’o CV (esperienze, scole, competenze…)"
              className="w-full resize-y rounded-lg border border-line bg-white px-3.5 py-2.5 text-xs leading-relaxed text-ink outline-none focus:border-sage"
            />

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={readingFile}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg bg-sage-soft px-3.5 py-2 text-xs font-semibold text-sage-dark hover:bg-sage/20 disabled:opacity-60"
              >
                <Upload className="h-3.5 w-3.5" />
                {readingFile ? 'Leggenno ’o PDF…' : 'Careca PDF o .txt'}
              </button>
              <button
                type="submit"
                disabled={readingFile}
                className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg bg-sage px-3.5 py-2 text-xs font-semibold text-white hover:bg-sage-dark disabled:opacity-60"
              >
                <Plus className="h-3.5 w-3.5" />
                Salva dinto ll’archivio
              </button>
              <button
                type="button"
                onClick={handleSnapshotCurrentCV}
                className="cursor-pointer whitespace-nowrap rounded-lg border border-line px-3.5 py-2 text-xs font-medium text-ink hover:bg-linen"
              >
                Stipa ’o CV ’e mò
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,application/pdf,.txt,.md,.csv,.json,.doc,.docx"
                hidden
                onChange={handleFileImport}
              />
            </div>
          </form>

          {cvVersions.length > 0 ? (
            <div className="space-y-2 pt-2">
              <p className="text-[11px] font-semibold tracking-wide text-muted">
                ARCHIVIO ({cvVersions.length})
              </p>
              <ul className="max-h-56 space-y-2 overflow-y-auto pr-1">
                {cvVersions.map((v) => (
                  <li
                    key={v.id}
                    className="rounded-lg border border-line bg-white p-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="truncate text-sm font-semibold text-ink">
                            {v.label}
                          </span>
                          <span
                            className={`rounded-md px-2 py-0.5 text-[10px] font-semibold ${
                              v.kind === 'nuovo'
                                ? 'bg-sage-soft text-sage-dark'
                                : 'bg-sand text-sand-ink'
                            }`}
                          >
                            {v.kind === 'nuovo' ? 'Nuovo' : 'Vecchio'}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[11px] text-muted">{v.savedAt}</p>
                      </div>
                      <button
                        type="button"
                        aria-label={`Leva ${v.label}`}
                        onClick={() => setPendingDeleteVersion(v)}
                        className="cursor-pointer rounded-md p-1.5 text-muted hover:bg-danger-soft hover:text-danger"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => void handleLoadVersion(v)}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-md bg-sage-soft px-2.5 py-1 text-xs font-semibold text-sage-dark hover:bg-sage/20"
                      >
                        <FileText className="h-3 w-3" />
                        Careca
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleMergeVersion(v)}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-line px-2.5 py-1 text-xs font-medium text-ink hover:bg-linen"
                      >
                        <GitMerge className="h-3 w-3" />
                        Unisce dati
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <p className="rounded-lg bg-sand px-3.5 py-2.5 text-xs text-sand-ink">
              Ancora nisciun CV stipato ccà dinto. Careca nu vecchio PDF o nu nuovo CV pe’ salvà tutti ’e dati!
            </p>
          )}
        </section>

        {/* Quick add new info */}
        <section className="flex flex-col justify-between gap-4 rounded-xl border border-line bg-paper p-5 md:p-6">
          <div className="space-y-4">
            <div>
              <h3 className="font-display text-2xl font-medium italic text-ink">
                Aggiugne cose nove ô CV
              </h3>
              <p className="mt-1 text-xs text-muted">
                Sceglie addò va ’a novità e scrivila: s’aggiugne subito senza scancellà chello ca già c’era.
              </p>
            </div>

            <form onSubmit={handleQuickAddInfo} className="space-y-3">
              <div>
                <label htmlFor="quickSection" className="mb-1.5 block text-xs font-semibold text-muted">
                  Addò ’o vò mettere?
                </label>
                <select
                  id="quickSection"
                  value={quickField}
                  onChange={(e) => setQuickField(e.target.value as keyof CVData)}
                  className="w-full rounded-lg border border-line bg-white px-3.5 py-2.5 text-sm text-ink outline-none focus:border-sage"
                >
                  {QUICK_ADD_SECTIONS.map((s) => (
                    <option key={s.key} value={s.key}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="quickText" className="mb-1.5 block text-xs font-semibold text-muted">
                  ’A novità da aggiungere
                </label>
                <textarea
                  id="quickText"
                  rows={5}
                  value={quickText}
                  onChange={(e) => setQuickText(e.target.value)}
                  placeholder={selectedQuickMeta.placeholder}
                  className="w-full resize-y rounded-lg border border-line bg-white px-3.5 py-2.5 text-sm leading-relaxed text-ink outline-none focus:border-sage"
                />
              </div>

              <button
                type="submit"
                className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg bg-sage px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-sage-dark"
              >
                <Plus className="h-4 w-4" />
                Aggiugne ô CV
              </button>
            </form>
          </div>

          <p className="rounded-lg bg-sand px-4 py-3 text-xs leading-relaxed text-sand-ink">
            ’O CV tuo e tutte ’e versioni se salvano da sole. Quanno sì trasuta cu Google, resta tutto pe’ sempe!
          </p>
        </section>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.02fr_0.98fr]">
        {/* Modulo */}
        <div className="no-print space-y-4 rounded-xl border border-line bg-paper p-5 md:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-2xl font-medium italic text-ink">
              ’E dati mie
            </h3>
            <button
              type="button"
              onClick={() => {
                if (hasCurrentCV) {
                  setConfirmSample(true);
                } else {
                  void applySampleCV();
                }
              }}
              className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg bg-sage-soft px-3 py-1.5 text-xs font-semibold text-sage-dark hover:bg-sage/20"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Esempio napulitano
            </button>
          </div>

          {/* Photo uploader */}
          <div className="flex items-center gap-4 rounded-xl border border-line bg-linen/45 p-3.5">
            {safePhoto ? (
              <img
                src={safePhoto}
                alt="Fota d’ ’o CV"
                referrerPolicy="no-referrer"
                className="h-20 w-20 shrink-0 rounded-xl border border-line object-cover"
              />
            ) : (
              <div
                aria-hidden="true"
                className="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl border border-dashed border-line bg-paper text-muted"
              >
                <UserIcon className="h-7 w-7" />
              </div>
            )}
            <div className="min-w-0 flex-1 space-y-2">
              <p className="text-xs font-semibold text-ink">Fota d’ ’o CV (facoltativa)</p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => photoInputRef.current?.click()}
                  className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg bg-sage-soft px-3 py-1.5 text-xs font-semibold text-sage-dark hover:bg-sage/20"
                >
                  <Camera className="h-3.5 w-3.5" />
                  {safePhoto ? 'Cagna fota' : 'Miette na fota'}
                </button>
                {safePhoto && (
                  <button
                    type="button"
                    onClick={() => void handleRemovePhoto()}
                    className="cursor-pointer whitespace-nowrap rounded-lg border border-line px-3 py-1.5 text-xs font-medium text-danger hover:bg-danger-soft"
                  >
                    Leva
                  </button>
                )}
              </div>
              <input
                ref={photoInputRef}
                type="file"
                accept="image/*"
                hidden
                onChange={handlePhotoUpload}
              />
            </div>
          </div>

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

        {/* Anteprima in diretta & esportazione in napulitano */}
        <div className="rounded-xl border border-line bg-paper p-5 md:p-6 print-cv-sheet">
          <div className="no-print mb-4 flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-2xl font-medium italic text-ink">
              Comme esce (in napulitano)
            </h3>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleDownloadTxt}
                className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-line px-3 py-2 text-xs font-medium text-ink transition-colors hover:bg-linen"
              >
                <Download className="h-3.5 w-3.5" />
                Scarica .txt
              </button>
              <button
                type="button"
                onClick={handlePrintPDF}
                className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg bg-sage-soft px-3.5 py-2 text-xs font-semibold text-sage-dark transition-colors hover:bg-sage/20"
              >
                <Printer className="h-3.5 w-3.5" />
                Stampa / PDF
              </button>
            </div>
          </div>

          <div className="flex min-h-[460px] flex-col rounded-xl border border-line bg-white p-6 md:p-7 print-cv-sheet">
            <header className="mb-5 flex items-start justify-between gap-5 border-b-2 border-sage pb-4">
              <div className="min-w-0 flex-1">
                <p className="mb-1 text-[10px] font-semibold tracking-[0.2em] text-rose">
                  ’O CURRICULUM D’ ’A SIGNORA
                </p>
                <div className="font-display text-3xl font-medium italic leading-tight text-ink md:text-4xl">
                  {cv.cvName?.trim() || 'Nomme COGNOMME'}
                </div>
                <div className="mt-0.5 text-sm font-semibold text-sage">
                  {cv.cvTitle?.trim() || 'Che mestiere faje'}
                </div>
                <div className="mt-1.5 text-xs text-muted">
                  {cv.cvContact?.trim() || 'Comme te chiammano'}
                </div>
              </div>
              {safePhoto && (
                <img
                  src={safePhoto}
                  alt={cv.cvName?.trim() || 'Fota d’ ’o CV'}
                  referrerPolicy="no-referrer"
                  className="h-24 w-24 shrink-0 rounded-xl border border-line object-cover"
                />
              )}
            </header>

            <CVSection title="CHI SÒ" value={cv.cvProfile} />
            <CVSection title="FATICHE & MESTIERE" value={cv.cvExperience} />
            <CVSection title="SCOLE & DIPLOME" value={cv.cvEducation} />
            <CVSection title="CHE SACCIO FÀ BUONO" value={cv.cvSkills} />

            <footer className="mt-auto border-t border-line/70 pt-3 text-[11px] italic text-muted">
              Scritto a Napule cu ’o core · ’O munno suo
            </footer>
          </div>
        </div>
      </div>

      <ConfirmModal
        open={confirmSample}
        title="Mett’ ’o CV d’esempio napulitano?"
        message="Chillo ca sta mò dinto ’o CV se cagna (si vuò, stipalo primma dinto ll’archivio)."
        confirmLabel="Miette esempio"
        onCancel={() => setConfirmSample(false)}
        onConfirm={() => {
          setConfirmSample(false);
          void applySampleCV();
        }}
      />

      <ConfirmModal
        open={confirmReset}
        title="Vuò scancellà tutto ’o CV?"
        message="Tutti ’e campi d’ ’o CV se vacano ccà ncoppa (ll’archivio resta sano)."
        confirmLabel="Cancella"
        destructive
        onCancel={() => setConfirmReset(false)}
        onConfirm={async () => {
          setConfirmReset(false);
          await onResetCV();
          onToast('CV pulito liscio!');
        }}
      />

      <ConfirmModal
        open={Boolean(pendingDeleteVersion)}
        title="Vuò levà sta versione?"
        message={
          pendingDeleteVersion
            ? `«${pendingDeleteVersion.label}» se ne va d’ ll’archivio pe’ sempe.`
            : ''
        }
        confirmLabel="Leva"
        destructive
        onCancel={() => setPendingDeleteVersion(null)}
        onConfirm={async () => {
          if (!pendingDeleteVersion) return;
          const id = pendingDeleteVersion.id;
          setPendingDeleteVersion(null);
          await onDeleteCVVersion(id);
          onToast('Versione levata.');
        }}
      />
    </div>
  );
}
