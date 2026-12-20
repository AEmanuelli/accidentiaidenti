import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Briefcase,
  ChefHat,
  Flower2,
  Home,
  Image as ImageIcon,
  Palette,
  Sparkles,
  WifiOff,
} from 'lucide-react';
import { AssistantPage } from './components/AssistantPage';
import { CVPage } from './components/CVPage';
import { GalleryPage } from './components/GalleryPage';
import { HomePage } from './components/HomePage';
import { KitchenPage } from './components/KitchenPage';
import { ConfirmModal } from './components/Modal';
import { NotesPage } from './components/NotesPage';
import { PWAInstallButton } from './components/PWAInstallButton';
import { StudioPage } from './components/StudioPage';
import { Toast } from './components/Toast';
import { useOnlineStatus } from './hooks/usePWAInstall';
import { formatFrenchDate, loadAllData, persistValue, safeImgSrc } from './lib/storage';
import type { BackupPayload, CVData, GalleryPhoto, Note, PageId, Recipe } from './types';

const NAV_ITEMS: Array<{
  id: PageId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'home', label: 'Casa', icon: Home },
  { id: 'kitchen', label: '’A cucina mia', icon: ChefHat },
  { id: 'notes', label: 'Penziere & Lampi', icon: BookOpen },
  { id: 'studio', label: '’O laboratorio mio', icon: Palette },
  { id: 'gallery', label: '’E fote mie', icon: ImageIcon },
  { id: 'cv', label: '’O CV mio', icon: Briefcase },
  { id: 'assistant', label: 'L’aiutante', icon: Sparkles },
];

interface PendingImport {
  recipes: Recipe[];
  notes: Note[];
  photos: GalleryPhoto[];
  cv: CVData;
}

export default function App() {
  const [activePage, setActivePage] = useState<PageId>('home');
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [photos, setPhotos] = useState<GalleryPhoto[]>([]);
  const [cv, setCV] = useState<CVData>({});
  const [lastBackup, setLastBackup] = useState<string | null>(null);
  const [usingIndexedDB, setUsingIndexedDB] = useState(true);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [incomingStudioPhoto, setIncomingStudioPhoto] = useState<{
    seq: number;
    data: string;
  } | null>(null);
  const [pendingImport, setPendingImport] = useState<PendingImport | null>(null);

  const toastTimerRef = useRef<number | null>(null);
  const studioSeqRef = useRef(0);
  const isOnline = useOnlineStatus();
  const todayLabel = useMemo(() => formatFrenchDate(), []);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMsg(null), 2600);
  }, []);

  useEffect(() => {
    let active = true;
    loadAllData().then((loaded) => {
      if (!active) return;
      setRecipes(loaded.recipes);
      setNotes(loaded.notes);
      setPhotos(loaded.photos);
      setCV(loaded.cv);
      setLastBackup(loaded.lastBackup);
      setUsingIndexedDB(loaded.usingIndexedDB);
    });
    return () => {
      active = false;
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const navigate = useCallback((page: PageId) => {
    setActivePage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  // Recipes
  const handleSaveRecipe = async (entry: Recipe, isEdit: boolean): Promise<boolean> => {
    const next = isEdit
      ? recipes.map((x) => (x.id === entry.id ? entry : x))
      : [entry, ...recipes];
    const ok = await persistValue('recipes', next);
    if (!ok) {
      showToast('Uè, nun c’è cchiù spazio pe’ salvà sta ricetta!');
      return false;
    }
    setRecipes(next);
    return true;
  };

  const handleDeleteRecipe = async (id: number) => {
    const next = recipes.filter((x) => x.id !== id);
    await persistValue('recipes', next);
    setRecipes(next);
  };

  // Notes
  const handleSaveNote = async (entry: Note, isEdit: boolean): Promise<boolean> => {
    const next = isEdit
      ? notes.map((x) => (x.id === entry.id ? entry : x))
      : [entry, ...notes];
    const ok = await persistValue('notes', next);
    if (!ok) {
      showToast('Uè, nun c’è cchiù spazio pe’ salvà sta nota!');
      return false;
    }
    setNotes(next);
    return true;
  };

  const handleDeleteNote = async (id: number) => {
    const next = notes.filter((x) => x.id !== id);
    await persistValue('notes', next);
    setNotes(next);
  };

  // Gallery
  const handleAddPhotos = async (added: GalleryPhoto[]): Promise<boolean> => {
    const next = [...added, ...photos];
    const ok = await persistValue('photos', next);
    if (!ok) {
      showToast('Uè, nun c’è cchiù spazio pe’ salvà ste fote!');
      return false;
    }
    setPhotos(next);
    return true;
  };

  const handleRenamePhoto = async (id: number, newName: string) => {
    const next = photos.map((p) => (p.id === id ? { ...p, name: newName } : p));
    await persistValue('photos', next);
    setPhotos(next);
  };

  const handleDeletePhoto = async (id: number) => {
    const next = photos.filter((p) => p.id !== id);
    await persistValue('photos', next);
    setPhotos(next);
  };

  const handleSendToStudio = (photo: GalleryPhoto) => {
    const src = safeImgSrc(photo.data);
    if (!src) return;
    studioSeqRef.current += 1;
    setIncomingStudioPhoto({ seq: studioSeqRef.current, data: src });
    navigate('studio');
    showToast('Fota messa dinto ’o laboratorio, bell’e buono!');
  };

  // CV
  const handleSaveCV = async (next: CVData): Promise<boolean> => {
    const ok = await persistValue('cv', next);
    if (!ok) {
      showToast('Nun c’è cchiù spazio pe’ salvà ’o CV!');
      return false;
    }
    setCV(next);
    return true;
  };

  const handleResetCV = async () => {
    setCV({});
    await persistValue('cv', {});
  };

  // Backup Export / Import
  const handleExportBackup = async () => {
    const payload: BackupPayload = {
      app: 'son-univers',
      version: 1,
      exportedAt: new Date().toISOString(),
      recipes,
      notes,
      photos,
      cv,
    };
    const blob = new Blob([JSON.stringify(payload)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const day = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `o-munno-suo-salvataggio-${day}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);

    const stamp = new Date().toLocaleDateString('it-IT');
    setLastBackup(stamp);
    await persistValue('lastBackup', stamp);
    showToast('Salvataggio pronto, ja’!');
  };

  const handleImportBackupFile = async (file: File) => {
    try {
      const raw = await file.text();
      const data = JSON.parse(raw) as Partial<BackupPayload>;
      if (
        !data ||
        typeof data !== 'object' ||
        (!Array.isArray(data.recipes) &&
          !Array.isArray(data.notes) &&
          !Array.isArray(data.photos))
      ) {
        showToast('Stu file nun pare nu salvataggio buono, mammà!');
        return;
      }
      setPendingImport({
        recipes: Array.isArray(data.recipes)
          ? data.recipes.map((r) => ({ ...r, photo: safeImgSrc(r.photo) }))
          : [],
        notes: Array.isArray(data.notes) ? data.notes : [],
        photos: Array.isArray(data.photos)
          ? data.photos
              .filter((p) => Boolean(safeImgSrc(p.data)))
              .map((p) => ({ ...p, data: safeImgSrc(p.data) }))
          : [],
        cv: data.cv && typeof data.cv === 'object' ? data.cv : {},
      });
    } catch {
      showToast('Nun aggio potuto leggere stu file!');
    }
  };

  const confirmImport = async () => {
    if (!pendingImport) return;
    const data = pendingImport;
    setPendingImport(null);

    setRecipes(data.recipes);
    setNotes(data.notes);
    setPhotos(data.photos);
    setCV(data.cv);
    await Promise.all([
      persistValue('recipes', data.recipes),
      persistValue('notes', data.notes),
      persistValue('photos', data.photos),
      persistValue('cv', data.cv),
    ]);
    showToast('Tutto rimesso a posto, bell’e buono!');
  };

  return (
    <div className="grid min-h-screen grid-cols-1 lg:grid-cols-[248px_1fr]">
      {/* Sidebar / Mobile navigation */}
      <aside className="no-print border-b border-line bg-sidebar px-3 py-3 lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col lg:border-b-0 lg:border-r lg:px-4 lg:py-7">
        <div className="flex items-center justify-between gap-2 px-1 pb-2.5 lg:block lg:px-3 lg:pb-6">
          <div className="flex items-center gap-2 lg:block">
            <Flower2 className="h-6 w-6 text-rose lg:h-7 lg:w-7" aria-hidden="true" />
            <h1 className="font-display text-2xl font-medium italic leading-tight text-ink lg:mt-1.5 lg:text-3xl">
              ’O munno suo
            </h1>
            <p className="hidden text-[11px] tracking-[0.16em] text-muted lg:mt-0.5 lg:block">
              Nu giardino tutto suo
            </p>
          </div>
          <div className="lg:hidden">
            <PWAInstallButton />
          </div>
        </div>

        <nav
          aria-label="Navigazione principale"
          className="flex gap-1 overflow-x-auto pb-1 lg:grid lg:gap-1 lg:overflow-visible lg:pb-0"
        >
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = activePage === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => navigate(id)}
                aria-current={active ? 'page' : undefined}
                className={`flex shrink-0 cursor-pointer items-center gap-2.5 whitespace-nowrap rounded-xl px-3 py-2.5 text-left text-sm font-medium transition-colors ${
                  active
                    ? 'bg-paper text-sage-dark shadow-xs'
                    : 'text-[#5f6257] hover:bg-paper/70 hover:text-sage-dark'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {label}
              </button>
            );
          })}
        </nav>

        <div className="mt-auto hidden space-y-3 px-3 pt-4 lg:block">
          <PWAInstallButton />
          <p className="font-display text-sm italic text-muted">« Coltivà ’e penziere, cu ’o core »</p>
        </div>
      </aside>

      {/* Main content */}
      <main className="print-main mx-auto w-full max-w-[1280px] px-4 py-5 sm:px-7 md:py-7 lg:px-12 lg:pb-16">
        <header className="no-print mb-6 flex items-center justify-between gap-4 border-b border-line/70 pb-4">
          <p className="whitespace-nowrap text-xs font-semibold tracking-wide text-sage">
            ’O spazio mio personale
          </p>
          <p className="whitespace-nowrap text-xs capitalize text-muted sm:text-sm">
            {todayLabel}
          </p>
        </header>

        {activePage === 'home' && (
          <HomePage
            recipeCount={recipes.length}
            noteCount={notes.length}
            photoCount={photos.length}
            usingIndexedDB={usingIndexedDB}
            lastBackup={lastBackup}
            onNavigate={navigate}
            onExportBackup={handleExportBackup}
            onImportBackupFile={handleImportBackupFile}
          />
        )}

        {activePage === 'kitchen' && (
          <KitchenPage
            recipes={recipes}
            onSaveRecipe={handleSaveRecipe}
            onDeleteRecipe={handleDeleteRecipe}
            onToast={showToast}
          />
        )}

        {activePage === 'notes' && (
          <NotesPage
            notes={notes}
            onSaveNote={handleSaveNote}
            onDeleteNote={handleDeleteNote}
            onToast={showToast}
          />
        )}

        {/* Keep StudioPage mounted so the canvas collage is preserved across tab switches */}
        <div className={activePage === 'studio' ? 'block' : 'hidden'}>
          <StudioPage
            galleryPhotos={photos}
            incomingPhoto={incomingStudioPhoto}
            onToast={showToast}
          />
        </div>

        {activePage === 'gallery' && (
          <GalleryPage
            photos={photos}
            onAddPhotos={handleAddPhotos}
            onRenamePhoto={handleRenamePhoto}
            onDeletePhoto={handleDeletePhoto}
            onSendToStudio={handleSendToStudio}
            onToast={showToast}
          />
        )}

        {activePage === 'cv' && (
          <CVPage
            cv={cv}
            onChangeCV={setCV}
            onSaveCV={handleSaveCV}
            onResetCV={handleResetCV}
            onToast={showToast}
          />
        )}

        {activePage === 'assistant' && <AssistantPage cv={cv} onToast={showToast} />}
      </main>

      {!isOnline && (
        <div className="no-print fixed bottom-5 left-5 z-50 inline-flex items-center gap-2 rounded-xl bg-sand px-3.5 py-2 text-xs font-semibold text-sand-ink shadow-md border border-line">
          <WifiOff className="h-3.5 w-3.5" />
          Senza linea — tutto è salvato ccà!
        </div>
      )}

      <ConfirmModal
        open={Boolean(pendingImport)}
        title="Mett’ dinto stu salvataggio?"
        message={
          pendingImport
            ? `Vuo’ importà ${pendingImport.recipes.length} ricett${pendingImport.recipes.length === 1 ? 'a' : 'e'}, ${pendingImport.notes.length} not${pendingImport.notes.length === 1 ? 'a' : 'e'}, ${pendingImport.photos.length} fote e ’o CV?\nChillo che sta mò ncopp’ a stu telefono se ne va.`
            : ''
        }
        confirmLabel="Ripristina, ja’"
        onCancel={() => setPendingImport(null)}
        onConfirm={confirmImport}
      />

      <Toast message={toastMsg} />
    </div>
  );
}
