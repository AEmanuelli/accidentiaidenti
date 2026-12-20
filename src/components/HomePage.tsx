import { useRef } from 'react';
import {
  ArrowUpRight,
  BookOpen,
  Briefcase,
  ChefHat,
  Download,
  Image as ImageIcon,
  Palette,
  Sparkles,
  Upload,
} from 'lucide-react';
import heroGardenImg from '../assets/images/hero_garden_notebook_1797789121650.jpg';
import type { PageId } from '../types';

interface HomePageProps {
  recipeCount: number;
  noteCount: number;
  photoCount: number;
  usingIndexedDB: boolean;
  lastBackup: string | null;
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
    title: 'Ma cuisine',
    desc: 'Recettes, photos et conversions.',
    icon: ChefHat,
  },
  {
    page: 'notes',
    title: 'Mes fulgurances',
    desc: 'Les idées à ne pas laisser filer.',
    icon: BookOpen,
  },
  {
    page: 'studio',
    title: 'Mon atelier',
    desc: 'Créer des fresques avec mes photos.',
    icon: Palette,
  },
  {
    page: 'gallery',
    title: 'Mes photos',
    desc: 'Albums, images et souvenirs.',
    icon: ImageIcon,
  },
  {
    page: 'cv',
    title: 'Mon CV',
    desc: 'Présenter mon parcours avec soin.',
    icon: Briefcase,
  },
  {
    page: 'assistant',
    title: 'Mon assistant',
    desc: 'Un coup de main, à la demande.',
    icon: Sparkles,
  },
];

export function HomePage({
  recipeCount,
  noteCount,
  photoCount,
  usingIndexedDB,
  lastBackup,
  onNavigate,
  onExportBackup,
  onImportBackupFile,
}: HomePageProps) {
  const importInputRef = useRef<HTMLInputElement>(null);

  return (
    <div className="space-y-8">
      {/* Split-screen editorial hero */}
      <section className="grid items-stretch overflow-hidden rounded-2xl border border-line bg-paper lg:grid-cols-[1.1fr_0.9fr]">
        <div className="flex flex-col justify-center bg-gradient-to-br from-[#f4e9e4] via-[#f7f2ea] to-[#e9eee4] p-7 md:p-10">
          <p className="text-xs font-semibold tracking-wide text-sage">
            Bienvenue dans ton jardin
          </p>
          <h2 className="text-balance font-display mt-2 text-4xl font-medium italic leading-[1.08] text-ink md:text-5xl">
            Un espace à ton image.
          </h2>
          <p className="mt-3 max-w-md text-[15px] leading-relaxed text-[#5c5f54]">
            Pour garder tes recettes, cueillir tes idées, composer tes souvenirs et faire grandir tes projets — en toute discrétion sur ton appareil.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('notes')}
              className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg bg-sage px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-sage-dark"
            >
              Noter une fulgurance
              <ArrowUpRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('kitchen')}
              className="inline-flex cursor-pointer items-center whitespace-nowrap rounded-lg border border-sage/30 bg-paper/70 px-4 py-2.5 text-sm font-medium text-sage-dark transition-colors hover:bg-paper"
            >
              Ouvrir ma cuisine
            </button>
          </div>
        </div>

        <div className="relative min-h-[220px] overflow-hidden bg-rose-soft lg:min-h-full">
          <img
            src={heroGardenImg}
            alt="Carnet ouvert sur une nappe en lin avec des roses pâles et des feuilles de sauge près d’une fenêtre"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
          />
        </div>
      </section>

      {/* Metrics row */}
      <section className="grid grid-cols-3 gap-3 md:gap-4" aria-label="Résumé de ton univers">
        <div className="rounded-xl border border-line bg-paper px-4 py-4 md:px-6 md:py-5">
          <div className="font-display tabular-nums text-3xl font-medium italic text-sage md:text-4xl">
            {recipeCount}
          </div>
          <div className="mt-0.5 text-xs text-muted md:text-sm">
            recette{recipeCount > 1 ? 's' : ''} conservée{recipeCount > 1 ? 's' : ''}
          </div>
        </div>
        <div className="rounded-xl border border-line bg-paper px-4 py-4 md:px-6 md:py-5">
          <div className="font-display tabular-nums text-3xl font-medium italic text-sage md:text-4xl">
            {noteCount}
          </div>
          <div className="mt-0.5 text-xs text-muted md:text-sm">
            fulgurance{noteCount > 1 ? 's' : ''} notée{noteCount > 1 ? 's' : ''}
          </div>
        </div>
        <div className="rounded-xl border border-line bg-paper px-4 py-4 md:px-6 md:py-5">
          <div className="font-display tabular-nums text-3xl font-medium italic text-sage md:text-4xl">
            {photoCount}
          </div>
          <div className="mt-0.5 text-xs text-muted md:text-sm">
            photo{photoCount > 1 ? 's' : ''} ajoutée{photoCount > 1 ? 's' : ''}
          </div>
        </div>
      </section>

      {/* Explore tiles */}
      <section>
        <div className="mb-4">
          <h2 className="font-display text-3xl font-medium italic text-ink">
            Explorer mon univers
          </h2>
          <p className="mt-0.5 text-sm text-muted">
            Tout ce qui compte, réuni au même endroit.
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

      {/* Backup & restore */}
      <section className="flex flex-col justify-between gap-4 rounded-xl border border-line bg-paper p-5 sm:flex-row sm:items-center md:p-6">
        <div>
          <h3 className="font-display text-2xl font-medium italic text-ink">
            Sauvegarde de mes données
          </h3>
          <p className="mt-1 text-sm text-muted">
            {usingIndexedDB ? 'Stockage local IndexedDB' : 'Stockage local du navigateur'}
            {' · '}
            {lastBackup
              ? `Dernière sauvegarde exportée le ${lastBackup}.`
              : 'Tes contenus restent privés sur cet appareil. Pense à exporter une sauvegarde.'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onExportBackup}
            className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg bg-sage-soft px-4 py-2 text-sm font-semibold text-sage-dark transition-colors hover:bg-sage/20"
          >
            <Download className="h-4 w-4" />
            Exporter
          </button>
          <button
            type="button"
            onClick={() => importInputRef.current?.click()}
            className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-line bg-transparent px-4 py-2 text-sm font-medium text-ink transition-colors hover:bg-linen"
          >
            <Upload className="h-4 w-4" />
            Importer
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
    </div>
  );
}
