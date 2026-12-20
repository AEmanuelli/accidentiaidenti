import { useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  ArrowUpRight,
  BookOpen,
  Briefcase,
  ChefHat,
  Cloud,
  Download,
  Image as ImageIcon,
  LogIn,
  Palette,
  Sparkles,
  Upload,
} from 'lucide-react';
import heroGardenImg from '../assets/images/hero_garden_notebook_1797789121650.jpg';
import type { PageId } from '../types';
import { Modal } from './Modal';

interface DogPhoto {
  id: string;
  src: string;
  caption: string;
  alt: string;
  objectPosition?: string;
}

const DOG_PHOTOS: DogPhoto[] = [
  {
    id: 'together-window',
    src: './assets/aistudio/IMG_9381_2a709d1b.jpeg',
    caption: 'Pomeriggio nzieme vicino ’a fenesta',
    alt: '’E duje cane stann’ appaciate ncopp’ ’o tappeto russo vicino ’a fenesta',
    objectPosition: 'object-[center_68%]',
  },
  {
    id: 'puppy-plush',
    src: './assets/aistudio/IMG_0028_0587499c.jpeg',
    caption: 'Cu ’o pupazzo suo sotto ’o tavulo',
    alt: '’O cucciolo maculato appoggia ’o muso ncopp’ a nu pupazzo grigio',
    objectPosition: 'object-[center_60%]',
  },
  {
    id: 'puppy-bed',
    src: './assets/aistudio/IMG_9341_f8b887f9.jpeg',
    caption: '’A panza all’aria ncopp’ ’o lietto',
    alt: '’O cucciolo maculato dorme cu ’a panza all’aria ncopp’ ’o piumone rosa',
    objectPosition: 'object-center',
  },
  {
    id: 'golden-rug',
    src: './assets/aistudio/A327CF12-8A47-4804-8E38-F285A1690C84_de263457.jpeg',
    caption: 'Riposo ’e lusso ncopp’ ’o tappeto',
    alt: '’O cane biondo ricciuto se riposa cu ’a lengua fora ncopp’ ’o tappeto',
    objectPosition: 'object-center',
  },
  {
    id: 'golden-snow',
    src: './assets/aistudio/FullSizeRender_6cf5cc6b.jpeg',
    caption: 'Passeggiata sotto ’a neve',
    alt: '’O cane biondo cammina ncopp’ ’a neve cu ’e fiocche ncopp’ ’o muso',
    objectPosition: 'object-center',
  },
  {
    id: 'golden-garden',
    src: './assets/aistudio/IMG_5065_c78322ef.jpeg',
    caption: 'Felice dinto ’o giardino',
    alt: '’O cane biondo ride contento mmiez’ ’o verde dinto ’o giardino',
    objectPosition: 'object-center',
  },
];

interface HomePageProps {
  recipeCount: number;
  noteCount: number;
  photoCount: number;
  usingIndexedDB: boolean;
  lastBackup: string | null;
  user: User | null;
  cloudSynced: boolean;
  cloudBusy: boolean;
  onSignIn: () => void;
  onNavigate: (page: PageId) => void;
  onExportBackup: () => void;
  onImportBackupFile: (file: File) => void;
}

const TILES: Array<{
  page: PageId;
  title: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    page: 'kitchen',
    title: '’A cucina mia',
    desc: 'Ricette, fote e proporzioni p’ ’e maccherune.',
    icon: ChefHat,
  },
  {
    page: 'notes',
    title: 'Penziere & Lampi',
    desc: '’E penziere ca nun s’hanna scurdà.',
    icon: BookOpen,
  },
  {
    page: 'studio',
    title: '’O laboratorio mio',
    desc: 'Creà affresche cu ’e fote e nu poco ’e fantasia.',
    icon: Palette,
  },
  {
    page: 'gallery',
    title: '’E fote mie',
    desc: 'Album, facce belle e ricorde d’oro.',
    icon: ImageIcon,
  },
  {
    page: 'cv',
    title: '’O CV mio',
    desc: 'Fà vedè chi sì e che saje fà, cu stile.',
    icon: Briefcase,
  },
  {
    page: 'assistant',
    title: 'L’aiutante',
    desc: 'Na mano, quanno te serve, senza fà storie.',
    icon: Sparkles,
  },
];

export function HomePage({
  recipeCount,
  noteCount,
  photoCount,
  usingIndexedDB,
  lastBackup,
  user,
  cloudSynced,
  cloudBusy,
  onSignIn,
  onNavigate,
  onExportBackup,
  onImportBackupFile,
}: HomePageProps) {
  const importInputRef = useRef<HTMLInputElement>(null);
  const [selectedDog, setSelectedDog] = useState<DogPhoto | null>(null);

  return (
    <div className="space-y-8">
      {/* Split-screen editorial hero */}
      <section className="grid items-stretch overflow-hidden rounded-2xl border border-line bg-paper lg:grid-cols-[1.1fr_0.9fr]">
        <div className="flex flex-col justify-center bg-gradient-to-br from-[#f4e9e4] via-[#f7f2ea] to-[#e9eee4] p-7 md:p-10">
          <p className="text-xs font-semibold tracking-wide text-sage">
            Uè, benvenuta dinto ’o giardino tuo!
          </p>
          <h2 className="text-balance font-display mt-2 text-4xl font-medium italic leading-[1.08] text-ink md:text-5xl">
            Nu spazio tutto pe’ tte, bella Mamma mia.
          </h2>
          <p className="mt-3 max-w-md text-[15px] leading-relaxed text-[#5c5f54]">
            Pe’ conservà ’e ricette d’ ’a nonna, raccogliere ’e penziere, mett’ insieme ’e ricorde e fà crescere ’e prugette tuoje — tutto privato, zitto zitto ncopp’ a stu telefono.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('notes')}
              className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg bg-sage px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-sage-dark"
            >
              Scrive nu penziero
              <ArrowUpRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('kitchen')}
              className="inline-flex cursor-pointer items-center whitespace-nowrap rounded-lg border border-sage/30 bg-paper/70 px-4 py-2.5 text-sm font-medium text-sage-dark transition-colors hover:bg-paper"
            >
              Trase dinto ’a cucina
            </button>
          </div>
        </div>

        <div className="relative min-h-[220px] overflow-hidden bg-rose-soft lg:min-h-full">
          <img
            src={heroGardenImg}
            alt="Quaderno aperto ncoppa a na tovaglia ’e lino cu rose chiare e foglie ’e salvia vicino ’a fenesta"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
          />
        </div>
      </section>

      {/* Metrics row */}
      <section className="grid grid-cols-3 gap-3 md:gap-4" aria-label="Cunte d’ ’o munno tuo">
        <div className="rounded-xl border border-line bg-paper px-4 py-4 md:px-6 md:py-5">
          <div className="font-display tabular-nums text-3xl font-medium italic text-sage md:text-4xl">
            {recipeCount}
          </div>
          <div className="mt-0.5 text-xs text-muted md:text-sm">
            ricett{recipeCount === 1 ? 'a' : 'e'} stipat{recipeCount === 1 ? 'a' : 'e'}
          </div>
        </div>
        <div className="rounded-xl border border-line bg-paper px-4 py-4 md:px-6 md:py-5">
          <div className="font-display tabular-nums text-3xl font-medium italic text-sage md:text-4xl">
            {noteCount}
          </div>
          <div className="mt-0.5 text-xs text-muted md:text-sm">
            penzier{noteCount === 1 ? 'o' : 'e'} scritt{noteCount === 1 ? 'o' : 'e'}
          </div>
        </div>
        <div className="rounded-xl border border-line bg-paper px-4 py-4 md:px-6 md:py-5">
          <div className="font-display tabular-nums text-3xl font-medium italic text-sage md:text-4xl">
            {photoCount}
          </div>
          <div className="mt-0.5 text-xs text-muted md:text-sm">
            fot{photoCount === 1 ? 'a' : 'e'} mis{photoCount === 1 ? 'a' : 'e'}
          </div>
        </div>
      </section>

      {/* Explore tiles */}
      <section>
        <div className="mb-4">
          <h2 className="font-display text-3xl font-medium italic text-ink">
            Fatti nu giro pe’ ’o munno mio
          </h2>
          <p className="mt-0.5 text-sm text-muted">
            Tutto chillo che cunta, mise ccà bell’ordinato.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {TILES.map(({ page, title, desc, icon: Icon }) => (
            <button
              key={page}
              type="button"
              onClick={() => onNavigate(page)}
              className="group flex min-h-[132px] cursor-pointer flex-col items-start rounded-xl border border-line bg-paper p-5 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-sage/40"
            >
              <Icon className="h-5 w-5 text-rose transition-colors group-hover:text-sage-dark" />
              <h3 className="font-display mt-3 text-2xl font-medium italic text-ink">
                {title}
              </h3>
              <p className="mt-1 text-sm text-muted">{desc}</p>
            </button>
          ))}
        </div>
      </section>

      {/* Dog photos gallery */}
      <section aria-labelledby="dog-gallery-heading">
        <div className="mb-4">
          <p className="text-xs font-semibold tracking-wide text-sage">
            ’E guardiani d’ ’a casa
          </p>
          <h2
            id="dog-gallery-heading"
            className="font-display mt-0.5 text-3xl font-medium italic text-ink"
          >
            ’E doje gioie mie
          </h2>
          <p className="mt-0.5 text-sm text-muted">
            Schiaccia na fota pe’ ’a guardà cchiù granne!
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3">
          {DOG_PHOTOS.map((dog) => (
            <button
              key={dog.id}
              type="button"
              onClick={() => setSelectedDog(dog)}
              className="group cursor-pointer overflow-hidden rounded-xl border border-line bg-paper text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-sage/40"
            >
              <div className="aspect-[4/5] w-full overflow-hidden bg-linen">
                <img
                  src={dog.src}
                  alt={dog.alt}
                  loading="lazy"
                  className={`h-full w-full object-cover ${dog.objectPosition ?? 'object-center'} transition-transform duration-300 group-hover:scale-105`}
                />
              </div>
              <div className="px-3.5 py-2.5">
                <p className="font-display text-base font-medium italic leading-snug text-ink sm:text-lg">
                  {dog.caption}
                </p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Backup & permanent cloud save */}
      <section className="flex flex-col justify-between gap-4 rounded-xl border border-line bg-paper p-5 sm:flex-row sm:items-center md:p-6">
        <div>
          <h3 className="font-display text-2xl font-medium italic text-ink">
            Salva ’e ccose mie pe’ sempe
          </h3>
          <p className="mt-1 text-sm text-muted">
            {user && cloudSynced ? (
              <span className="inline-flex items-center gap-1.5 font-medium text-sage-dark">
                <Cloud className="h-4 w-4" />
                {cloudBusy
                  ? 'Salvanno ncopp’ ’o cloud…'
                  : 'Salvato pe’ sempe ncopp’ ’o cloud (pure si cagne telefono!).'}
              </span>
            ) : (
              <>
                {usingIndexedDB ? 'Stipato locale IndexedDB' : 'Stipato dinto ’o browser'}
                {' · '}
                {lastBackup
                  ? `Urtemo salvataggio fatto ’o ${lastBackup}.`
                  : 'Trase cu Google pe’ salvà tutto pe’ sempe ncopp’ ’o cloud, Mamma!'}
              </>
            )}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {!user && (
            <button
              type="button"
              onClick={onSignIn}
              className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg bg-sage px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-sage-dark"
            >
              <LogIn className="h-4 w-4" />
              Trase cu Google
            </button>
          )}
          <button
            type="button"
            onClick={onExportBackup}
            className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg bg-sage-soft px-4 py-2 text-sm font-semibold text-sage-dark transition-colors hover:bg-sage/20"
          >
            <Download className="h-4 w-4" />
            Esporta
          </button>
          <button
            type="button"
            onClick={() => importInputRef.current?.click()}
            className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-line bg-transparent px-4 py-2 text-sm font-medium text-ink transition-colors hover:bg-linen"
          >
            <Upload className="h-4 w-4" />
            Importa
          </button>
          <input
            ref={importInputRef}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = '';
              if (file) onImportBackupFile(file);
            }}
          />
        </div>
      </section>

      <Modal
        open={selectedDog !== null}
        onClose={() => setSelectedDog(null)}
        eyebrow="’E guardiani d’ ’a casa"
        title={selectedDog?.caption}
        maxWidth="2xl"
      >
        {selectedDog && (
          <div className="overflow-hidden rounded-xl border border-line bg-linen">
            <img
              src={selectedDog.src}
              alt={selectedDog.alt}
              className="max-h-[70vh] w-full object-contain"
            />
          </div>
        )}
      </Modal>
    </div>
  );
}
