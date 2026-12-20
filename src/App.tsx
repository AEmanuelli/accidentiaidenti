import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  BookOpen,
  Briefcase,
  ChefHat,
  Cloud,
  CloudOff,
  Flower2,
  Home,
  Image as ImageIcon,
  LogIn,
  LogOut,
  Palette,
  Sparkles,
  WifiOff,
} from 'lucide-react';
import { AssistantEffectsOverlay, type ActiveBurst } from './components/AssistantEffectsOverlay';
import { AssistantPage } from './components/AssistantPage';
import { CVPage, DEFAULT_CV_NAME } from './components/CVPage';
import { GalleryPage } from './components/GalleryPage';
import { HomePage } from './components/HomePage';
import { ItalianSite } from './components/ItalianSite';
import { KitchenPage } from './components/KitchenPage';
import { ConfirmModal } from './components/Modal';
import { NotesPage } from './components/NotesPage';
import { PWAInstallButton } from './components/PWAInstallButton';
import { StudioPage } from './components/StudioPage';
import { Toast } from './components/Toast';
import { useOnlineStatus } from './hooks/usePWAInstall';
import {
  playCheerfulMelody,
  playSeptemberTrack,
  stopSeptemberTrack,
  type AssistantEffectType,
} from './lib/assistantCommands';
import {
  deleteCVVersionCloud,
  deleteNoteCloud,
  deletePhotoCloud,
  deleteRecipeCloud,
  loadUserCloudData,
  saveCVCloud,
  saveCVVersionCloud,
  saveNoteCloud,
  savePhotoCloud,
  saveRecipeCloud,
  saveUserMetaCloud,
} from './lib/cloudStore';
import { auth, googleProvider } from './lib/firebase';
import { LIMITS } from './lib/firebaseConstants';
import { formatFrenchDate, loadAllData, persistValue, safeImgSrc } from './lib/storage';
import type {
  BackupPayload,
  CVData,
  CVVersion,
  GalleryPhoto,
  Note,
  PageId,
  Recipe,
} from './types';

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
  cvVersions: CVVersion[];
}

function hasAnyCVContent(cv: CVData): boolean {
  return Object.values(cv).some((v) => typeof v === 'string' && v.trim().length > 0);
}

function withDefaultCVName(cv: CVData): CVData {
  return cv.cvName?.trim() ? cv : { ...cv, cvName: DEFAULT_CV_NAME };
}

export default function App() {
  const [activePage, setActivePage] = useState<PageId>('home');
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [photos, setPhotos] = useState<GalleryPhoto[]>([]);
  const [cv, setCV] = useState<CVData>({ cvName: DEFAULT_CV_NAME });
  const [cvVersions, setCVVersions] = useState<CVVersion[]>([]);
  const [lastBackup, setLastBackup] = useState<string | null>(null);
  const [usingIndexedDB, setUsingIndexedDB] = useState(true);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [incomingStudioPhoto, setIncomingStudioPhoto] = useState<{
    seq: number;
    data: string;
  } | null>(null);
  const [pendingImport, setPendingImport] = useState<PendingImport | null>(null);

  // Firebase Auth & permanent cloud sync
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [cloudSynced, setCloudSynced] = useState(false);
  const [cloudBusy, setCloudBusy] = useState(false);

  // Default site is always the Neapolitan app; 'it' opens the completely different Italian site
  const [siteMode, setSiteMode] = useState<'nap' | 'it'>('nap');

  // Real visual effects triggered by the Assistant
  const [burst, setBurst] = useState<ActiveBurst | null>(null);
  const [nightMode, setNightMode] = useState(false);
  const [flipped, setFlipped] = useState(false);
  const [flipOriginY, setFlipOriginY] = useState<number | null>(null);
  const [disco, setDisco] = useState(false);
  const [musicPlaying, setMusicPlaying] = useState(false);

  const burstSeqRef = useRef(0);
  const flipTimerRef = useRef<number | null>(null);
  const discoTimerRef = useRef<number | null>(null);
  const musicTimerRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const cvDebounceRef = useRef<number | null>(null);
  const studioSeqRef = useRef(0);
  const cvDocExistsRef = useRef(false);
  const metaDocExistsRef = useRef(false);
  const seededFlagRef = useRef(true);
  const localLoadedRef = useRef<{
    recipes: Recipe[];
    notes: Note[];
    photos: GalleryPhoto[];
    cv: CVData;
    cvVersions: CVVersion[];
    lastBackup: string | null;
  } | null>(null);
  const lastBackupRef = useRef<string | null>(null);

  const isOnline = useOnlineStatus();
  const todayLabel = useMemo(() => formatFrenchDate(), []);

  useEffect(() => {
    lastBackupRef.current = lastBackup;
  }, [lastBackup]);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMsg(null), 2800);
  }, []);

  // 1. Load local cache immediately so UI is never blank
  useEffect(() => {
    let active = true;
    loadAllData().then((loaded) => {
      if (!active) return;
      localLoadedRef.current = {
        recipes: loaded.recipes,
        notes: loaded.notes,
        photos: loaded.photos,
        cv: loaded.cv,
        cvVersions: loaded.cvVersions,
        lastBackup: loaded.lastBackup,
      };
      setRecipes(loaded.recipes);
      setNotes(loaded.notes);
      setPhotos(loaded.photos);
      setCV(withDefaultCVName(loaded.cv));
      setCVVersions(loaded.cvVersions);
      setLastBackup(loaded.lastBackup);
      setUsingIndexedDB(loaded.usingIndexedDB);
    });
    return () => {
      active = false;
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
      if (cvDebounceRef.current !== null) window.clearTimeout(cvDebounceRef.current);
      if (flipTimerRef.current !== null) window.clearTimeout(flipTimerRef.current);
      if (discoTimerRef.current !== null) window.clearTimeout(discoTimerRef.current);
      if (musicTimerRef.current !== null) window.clearTimeout(musicTimerRef.current);
      stopSeptemberTrack();
    };
  }, []);

  const handleRunAssistantEffect = useCallback((effect: AssistantEffectType) => {
    if (effect === 'reset') {
      setNightMode(false);
      setFlipped(false);
      setFlipOriginY(null);
      setDisco(false);
      setMusicPlaying(false);
      setBurst(null);
      stopSeptemberTrack();
      if (flipTimerRef.current !== null) window.clearTimeout(flipTimerRef.current);
      if (discoTimerRef.current !== null) window.clearTimeout(discoTimerRef.current);
      if (musicTimerRef.current !== null) window.clearTimeout(musicTimerRef.current);
      return;
    }

    if (effect === 'night') {
      setNightMode(true);
      return;
    }

    if (effect === 'light') {
      setNightMode(false);
      return;
    }

    if (effect === 'flip') {
      const originY = Math.round(window.scrollY + window.innerHeight / 2);
      setFlipOriginY(originY);
      setFlipped(true);
      if (flipTimerRef.current !== null) window.clearTimeout(flipTimerRef.current);
      flipTimerRef.current = window.setTimeout(() => {
        setFlipped(false);
        setFlipOriginY(null);
        flipTimerRef.current = null;
      }, 5000);
      return;
    }

    if (effect === 'disco') {
      setDisco(true);
      burstSeqRef.current += 1;
      setBurst({ id: burstSeqRef.current, kind: 'confetti' });
      playCheerfulMelody('disco');
      if (discoTimerRef.current !== null) window.clearTimeout(discoTimerRef.current);
      discoTimerRef.current = window.setTimeout(() => {
        setDisco(false);
        discoTimerRef.current = null;
      }, 5200);
      return;
    }

    if (effect === 'music') {
      if (musicTimerRef.current !== null) window.clearTimeout(musicTimerRef.current);
      musicTimerRef.current = window.setTimeout(() => {
        burstSeqRef.current += 1;
        setBurst({ id: burstSeqRef.current, kind: 'music' });
        setMusicPlaying(true);
        playSeptemberTrack(() => setMusicPlaying(false));
        musicTimerRef.current = null;
      }, 700);
      return;
    }

    // confetti | dogs | hearts
    burstSeqRef.current += 1;
    setBurst({ id: burstSeqRef.current, kind: effect });
  }, []);

  // 2. Listen to Google Auth and sync permanent cloud data
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);

      if (!nextUser) {
        setCloudSynced(false);
        cvDocExistsRef.current = false;
        metaDocExistsRef.current = false;
        return;
      }

      setCloudBusy(true);
      try {
        const cloud = await loadUserCloudData(nextUser.uid);
        const cloudEmpty =
          !cloud.hasMetaDoc &&
          !cloud.hasCVDoc &&
          cloud.recipes.length === 0 &&
          cloud.notes.length === 0 &&
          cloud.photos.length === 0 &&
          cloud.cvVersions.length === 0;

        if (cloudEmpty) {
          // One-time migration from local IndexedDB into permanent cloud storage
          const local = localLoadedRef.current ?? (await loadAllData());
          await Promise.all([
            ...local.recipes.map((r) => saveRecipeCloud(nextUser.uid, r, false)),
            ...local.notes.map((n) => saveNoteCloud(nextUser.uid, n, false)),
            ...local.photos
              .filter((p) => p.data.length <= LIMITS.GALLERY_PHOTO_MAX)
              .map((p) => savePhotoCloud(nextUser.uid, p, false)),
            ...local.cvVersions.map((v) => saveCVVersionCloud(nextUser.uid, v, false)),
            hasAnyCVContent(local.cv)
              ? saveCVCloud(nextUser.uid, local.cv, false)
              : Promise.resolve(),
            saveUserMetaCloud(
              nextUser.uid,
              { recipesExampleSeededV1: true, lastBackup: local.lastBackup },
              false
            ),
          ]);
          cvDocExistsRef.current = hasAnyCVContent(local.cv);
          metaDocExistsRef.current = true;
          seededFlagRef.current = true;
          setRecipes(local.recipes);
          setNotes(local.notes);
          setPhotos(local.photos);
          setCV(withDefaultCVName(local.cv));
          setCVVersions(local.cvVersions);
          setLastBackup(local.lastBackup);
          setCloudSynced(true);
          showToast('Tutto salvato pe’ sempe ncopp’ ’o cloud, Mamma!');
        } else {
          cvDocExistsRef.current = cloud.hasCVDoc;
          metaDocExistsRef.current = cloud.hasMetaDoc;
          seededFlagRef.current = cloud.recipesExampleSeededV1;
          setRecipes(cloud.recipes);
          setNotes(cloud.notes);
          setPhotos(cloud.photos);
          setCV(withDefaultCVName(cloud.cv));
          setCVVersions(cloud.cvVersions);
          setLastBackup(cloud.lastBackup);
          setCloudSynced(true);
          // Mirror cloud copy into IndexedDB cache
          await Promise.all([
            persistValue('recipes', cloud.recipes),
            persistValue('notes', cloud.notes),
            persistValue('photos', cloud.photos),
            persistValue('cv', cloud.cv),
            persistValue('cvVersions', cloud.cvVersions),
            persistValue('lastBackup', cloud.lastBackup),
            persistValue('recipesExampleSeededV1', true),
          ]);
        }
      } catch (err) {
        console.error('Cloud sync failed:', err);
        setCloudSynced(false);
        showToast('Nun aggio potuto collegà ’o cloud. Restammo in locale pe’ mò.');
      } finally {
        setCloudBusy(false);
      }
    });

    return unsubscribe;
  }, [showToast]);

  const handleSignIn = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      console.error('Google sign-in error:', err);
      showToast('Accesso cu Google nun riuscito.');
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      showToast('Sì asciuta d’ ’o cloud.');
    } catch (err) {
      console.error('Sign-out error:', err);
    }
  };

  const navigate = useCallback((page: PageId) => {
    setActivePage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const switchToItalianSite = useCallback(() => {
    if (musicTimerRef.current !== null) {
      window.clearTimeout(musicTimerRef.current);
      musicTimerRef.current = null;
    }
    stopSeptemberTrack();
    setMusicPlaying(false);
    setSiteMode('it');
  }, []);

  // Recipes
  const handleSaveRecipe = async (entry: Recipe, isEdit: boolean): Promise<boolean> => {
    const next = isEdit
      ? recipes.map((x) => (x.id === entry.id ? entry : x))
      : [entry, ...recipes];
    if (user && cloudSynced) {
      try {
        await saveRecipeCloud(user.uid, entry, isEdit);
      } catch {
        showToast('Nun aggio potuto salvà ncopp’ ’o cloud!');
        return false;
      }
    }
    const ok = await persistValue('recipes', next);
    if (!ok && !(user && cloudSynced)) {
      showToast('Uè, nun c’è cchiù spazio pe’ salvà sta ricetta!');
      return false;
    }
    setRecipes(next);
    return true;
  };

  const handleDeleteRecipe = async (id: number) => {
    const next = recipes.filter((x) => x.id !== id);
    if (user && cloudSynced) {
      try {
        await deleteRecipeCloud(user.uid, id);
      } catch {
        showToast('Nun aggio potuto levà d’ ’o cloud.');
      }
    }
    await persistValue('recipes', next);
    setRecipes(next);
  };

  // Notes
  const handleSaveNote = async (entry: Note, isEdit: boolean): Promise<boolean> => {
    const next = isEdit
      ? notes.map((x) => (x.id === entry.id ? entry : x))
      : [entry, ...notes];
    if (user && cloudSynced) {
      try {
        await saveNoteCloud(user.uid, entry, isEdit);
      } catch {
        showToast('Nun aggio potuto salvà sta nota ncopp’ ’o cloud!');
        return false;
      }
    }
    const ok = await persistValue('notes', next);
    if (!ok && !(user && cloudSynced)) {
      showToast('Uè, nun c’è cchiù spazio pe’ salvà sta nota!');
      return false;
    }
    setNotes(next);
    return true;
  };

  const handleDeleteNote = async (id: number) => {
    const next = notes.filter((x) => x.id !== id);
    if (user && cloudSynced) {
      try {
        await deleteNoteCloud(user.uid, id);
      } catch {
        showToast('Nun aggio potuto levà sta nota d’ ’o cloud.');
      }
    }
    await persistValue('notes', next);
    setNotes(next);
  };

  // Gallery
  const handleAddPhotos = async (added: GalleryPhoto[]): Promise<boolean> => {
    const next = [...added, ...photos];
    if (user && cloudSynced) {
      try {
        await Promise.all(added.map((p) => savePhotoCloud(user.uid, p, false)));
      } catch {
        showToast('Na fota era troppo grossa o ’o cloud nun ha risposto.');
        return false;
      }
    }
    const ok = await persistValue('photos', next);
    if (!ok && !(user && cloudSynced)) {
      showToast('Uè, nun c’è cchiù spazio pe’ salvà ste fote!');
      return false;
    }
    setPhotos(next);
    return true;
  };

  const handleRenamePhoto = async (id: number, newName: string) => {
    const target = photos.find((p) => p.id === id);
    const next = photos.map((p) => (p.id === id ? { ...p, name: newName } : p));
    if (user && cloudSynced && target) {
      try {
        await savePhotoCloud(user.uid, { ...target, name: newName }, true);
      } catch {
        showToast('Nun aggio potuto cagnà ’o nomme ncopp’ ’o cloud.');
      }
    }
    await persistValue('photos', next);
    setPhotos(next);
  };

  const handleDeletePhoto = async (id: number) => {
    const next = photos.filter((p) => p.id !== id);
    if (user && cloudSynced) {
      try {
        await deletePhotoCloud(user.uid, id);
      } catch {
        showToast('Nun aggio potuto levà ’a fota d’ ’o cloud.');
      }
    }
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

  // CV (with debounced auto-save so Mamma never loses an edit)
  const handleSaveCV = useCallback(
    async (next: CVData): Promise<boolean> => {
      if (cvDebounceRef.current !== null) {
        window.clearTimeout(cvDebounceRef.current);
        cvDebounceRef.current = null;
      }
      if (user && cloudSynced) {
        try {
          await saveCVCloud(user.uid, next, cvDocExistsRef.current);
          cvDocExistsRef.current = true;
        } catch {
          showToast('Nun aggio potuto salvà ’o CV ncopp’ ’o cloud!');
          return false;
        }
      }
      const ok = await persistValue('cv', next);
      if (!ok && !(user && cloudSynced)) {
        showToast('Nun c’è cchiù spazio pe’ salvà ’o CV!');
        return false;
      }
      setCV(next);
      return true;
    },
    [user, cloudSynced, showToast]
  );

  const handleChangeCV = useCallback(
    (next: CVData) => {
      setCV(next);
      void persistValue('cv', next);
      if (user && cloudSynced) {
        if (cvDebounceRef.current !== null) window.clearTimeout(cvDebounceRef.current);
        cvDebounceRef.current = window.setTimeout(async () => {
          try {
            await saveCVCloud(user.uid, next, cvDocExistsRef.current);
            cvDocExistsRef.current = true;
          } catch (err) {
            console.error('Auto-save CV failed:', err);
          }
        }, 1400);
      }
    },
    [user, cloudSynced]
  );

  const handleResetCV = async () => {
    if (cvDebounceRef.current !== null) {
      window.clearTimeout(cvDebounceRef.current);
      cvDebounceRef.current = null;
    }
    const resetData: CVData = { cvName: DEFAULT_CV_NAME };
    setCV(resetData);
    if (user && cloudSynced && cvDocExistsRef.current) {
      try {
        await saveCVCloud(user.uid, resetData, true);
      } catch {
        showToast('Nun aggio potuto pulì ’o CV ncopp’ ’o cloud.');
      }
    }
    await persistValue('cv', resetData);
  };

  // CV Versions (old & new archive)
  const handleSaveCVVersion = async (version: CVVersion, isEdit = false): Promise<boolean> => {
    const next = isEdit
      ? cvVersions.map((v) => (v.id === version.id ? version : v))
      : [version, ...cvVersions];
    if (user && cloudSynced) {
      try {
        await saveCVVersionCloud(user.uid, version, isEdit);
      } catch {
        showToast('Nun aggio potuto salvà stu CV ncopp’ ’o cloud!');
        return false;
      }
    }
    const ok = await persistValue('cvVersions', next);
    if (!ok && !(user && cloudSynced)) {
      showToast('Nun c’è cchiù spazio pe’ salvà stu CV!');
      return false;
    }
    setCVVersions(next);
    return true;
  };

  const handleDeleteCVVersion = async (id: number) => {
    const next = cvVersions.filter((v) => v.id !== id);
    if (user && cloudSynced) {
      try {
        await deleteCVVersionCloud(user.uid, id);
      } catch {
        showToast('Nun aggio potuto levà stu CV d’ ’o cloud.');
      }
    }
    await persistValue('cvVersions', next);
    setCVVersions(next);
  };

  // Backup Export / Import
  const handleExportBackup = async () => {
    const payload: BackupPayload = {
      app: 'son-univers',
      version: 2,
      exportedAt: new Date().toISOString(),
      recipes,
      notes,
      photos,
      cv,
      cvVersions,
    };
    const blob = new Blob([JSON.stringify(payload)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const day = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `accidenti-ai-denti-salvataggio-${day}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);

    const stamp = new Date().toLocaleDateString('it-IT');
    setLastBackup(stamp);
    await persistValue('lastBackup', stamp);
    if (user && cloudSynced) {
      try {
        await saveUserMetaCloud(
          user.uid,
          { recipesExampleSeededV1: seededFlagRef.current, lastBackup: stamp },
          metaDocExistsRef.current
        );
        metaDocExistsRef.current = true;
      } catch (err) {
        console.error('Meta backup save failed:', err);
      }
    }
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
          !Array.isArray(data.photos) &&
          !Array.isArray(data.cvVersions))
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
        cvVersions: Array.isArray(data.cvVersions) ? data.cvVersions : [],
      });
    } catch {
      showToast('Nun aggio potuto leggere stu file!');
    }
  };

  const confirmImport = async () => {
    if (!pendingImport) return;
    const data = pendingImport;
    setPendingImport(null);

    if (user && cloudSynced) {
      setCloudBusy(true);
      try {
        const oldRecipes = recipes;
        const oldNotes = notes;
        const oldPhotos = photos;
        const oldVersions = cvVersions;

        await Promise.all([
          ...oldRecipes.map((r) => deleteRecipeCloud(user.uid, r.id)),
          ...oldNotes.map((n) => deleteNoteCloud(user.uid, n.id)),
          ...oldPhotos.map((p) => deletePhotoCloud(user.uid, p.id)),
          ...oldVersions.map((v) => deleteCVVersionCloud(user.uid, v.id)),
        ]);
        await Promise.all([
          ...data.recipes.map((r) => saveRecipeCloud(user.uid, r, false)),
          ...data.notes.map((n) => saveNoteCloud(user.uid, n, false)),
          ...data.photos
            .filter((p) => p.data.length <= LIMITS.GALLERY_PHOTO_MAX)
            .map((p) => savePhotoCloud(user.uid, p, false)),
          ...data.cvVersions.map((v) => saveCVVersionCloud(user.uid, v, false)),
          saveCVCloud(user.uid, data.cv, cvDocExistsRef.current),
          saveUserMetaCloud(
            user.uid,
            { recipesExampleSeededV1: true, lastBackup: lastBackupRef.current },
            metaDocExistsRef.current
          ),
        ]);
        cvDocExistsRef.current = true;
        metaDocExistsRef.current = true;
        seededFlagRef.current = true;
      } catch (err) {
        console.error('Import cloud sync error:', err);
        showToast('Errore dinto ’o cloud durante ’o ripristino.');
      } finally {
        setCloudBusy(false);
      }
    }

    setRecipes(data.recipes);
    setNotes(data.notes);
    setPhotos(data.photos);
    setCV(withDefaultCVName(data.cv));
    setCVVersions(data.cvVersions);
    await Promise.all([
      persistValue('recipes', data.recipes),
      persistValue('notes', data.notes),
      persistValue('photos', data.photos),
      persistValue('cv', data.cv),
      persistValue('cvVersions', data.cvVersions),
    ]);
    showToast('Tutto rimesso a posto, bell’e buono!');
  };

  if (siteMode === 'it') {
    return (
      <>
        <ItalianSite
          onBackToMain={() => {
            setSiteMode('nap');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onToast={showToast}
        />
        <Toast message={toastMsg} />
      </>
    );
  }

  const stageClasses = [
    'app-stage grid min-h-screen grid-cols-1 lg:grid-cols-[248px_1fr]',
    nightMode ? 'app-night' : '',
    flipped ? 'app-flipped' : '',
    disco ? 'app-disco' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <>
      <div
        className={stageClasses}
        style={
          flipped && flipOriginY !== null
            ? { transformOrigin: `50% ${flipOriginY}px`, transform: 'rotate(180deg)' }
            : undefined
        }
      >
      {/* Sidebar / Mobile navigation */}
      <aside className="no-print border-b border-line bg-sidebar px-3 py-3 lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col lg:border-b-0 lg:border-r lg:px-4 lg:py-7">
        <div className="flex items-center justify-between gap-2 px-1 pb-2.5 lg:block lg:px-3 lg:pb-6">
          <div className="flex items-center gap-2 lg:block">
            <Flower2 className="h-6 w-6 text-rose lg:h-7 lg:w-7" aria-hidden="true" />
            <h1 className="font-display text-2xl font-medium italic leading-tight text-ink lg:mt-1.5 lg:text-3xl">
              Accidenti ai denti
            </h1>
            <p className="hidden text-[11px] tracking-[0.16em] text-muted lg:mt-0.5 lg:block">
              Nu giardino tutto suo
            </p>
          </div>
          <div className="flex items-center gap-1.5 lg:hidden">
            {authReady &&
              (user ? (
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-line bg-paper px-2.5 py-1.5 text-[11px] font-semibold text-sage-dark"
                  title={user.displayName || user.email || 'Account'}
                >
                  <Cloud className="h-3.5 w-3.5" />
                  Esce
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleSignIn}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-sage px-2.5 py-1.5 text-[11px] font-semibold text-white"
                >
                  <LogIn className="h-3.5 w-3.5" />
                  Salva
                </button>
              ))}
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
          {authReady && (
            <div className="rounded-xl border border-line bg-paper p-3">
              {user ? (
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-xs font-semibold text-sage-dark">
                    <Cloud className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">
                      {cloudBusy
                        ? 'Salvanno…'
                        : cloudSynced
                          ? 'Cloud attivo pe’ sempe'
                          : 'Cloud in attesa'}
                    </span>
                  </div>
                  <p className="truncate text-[11px] text-muted">
                    {user.displayName || user.email}
                  </p>
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-line px-2.5 py-1.5 text-xs font-medium text-ink hover:bg-linen"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Esce
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-ink">
                    <CloudOff className="h-3.5 w-3.5 text-muted" />
                    <span>Salvataggio locale</span>
                  </div>
                  <p className="text-[11px] leading-snug text-muted">
                    Trase cu Google pe’ nun perdere maje niente.
                  </p>
                  <button
                    type="button"
                    onClick={handleSignIn}
                    className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-sage px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-sage-dark"
                  >
                    <LogIn className="h-3.5 w-3.5" />
                    Trase cu Google
                  </button>
                </div>
              )}
            </div>
          )}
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
          <div className="flex items-center gap-3">
            <p className="hidden whitespace-nowrap text-xs capitalize text-muted sm:block sm:text-sm">
              {todayLabel}
            </p>
            <div
              role="group"
              aria-label="Versione sito"
              className="inline-flex overflow-hidden rounded-lg border border-line bg-paper text-[11px] font-bold"
            >
              <button
                type="button"
                aria-current="true"
                className="cursor-default bg-sage px-2.5 py-1 text-white"
              >
                NAP
              </button>
              <button
                type="button"
                onClick={switchToItalianSite}
                className="cursor-pointer px-2.5 py-1 text-muted transition-colors hover:bg-linen hover:text-ink"
              >
                IT
              </button>
            </div>
          </div>
        </header>

        {activePage === 'home' && (
          <HomePage
            recipeCount={recipes.length}
            noteCount={notes.length}
            photoCount={photos.length}
            usingIndexedDB={usingIndexedDB}
            lastBackup={lastBackup}
            user={user}
            cloudSynced={cloudSynced}
            cloudBusy={cloudBusy}
            onSignIn={handleSignIn}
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
            cvVersions={cvVersions}
            onChangeCV={handleChangeCV}
            onSaveCV={handleSaveCV}
            onResetCV={handleResetCV}
            onSaveCVVersion={handleSaveCVVersion}
            onDeleteCVVersion={handleDeleteCVVersion}
            onToast={showToast}
          />
        )}

        {activePage === 'assistant' && (
          <AssistantPage
            cv={cv}
            nightMode={nightMode}
            onRunEffect={handleRunAssistantEffect}
            onNavigate={navigate}
            onSwitchToItalian={switchToItalianSite}
            onToast={showToast}
          />
        )}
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
            ? `Vuo’ importà ${pendingImport.recipes.length} ricett${pendingImport.recipes.length === 1 ? 'a' : 'e'}, ${pendingImport.notes.length} not${pendingImport.notes.length === 1 ? 'a' : 'e'}, ${pendingImport.photos.length} fote, ’o CV e ${pendingImport.cvVersions.length} version${pendingImport.cvVersions.length === 1 ? 'a' : 'e'}?\nChillo che sta mò se ne va.`
            : ''
        }
        confirmLabel="Ripristina, ja’"
        onCancel={() => setPendingImport(null)}
        onConfirm={confirmImport}
      />

      </div>

      {(nightMode || flipped || disco || musicPlaying) && (
        <button
          type="button"
          onClick={() => handleRunAssistantEffect('reset')}
          className="no-print fixed bottom-5 right-5 z-[80] cursor-pointer rounded-xl border border-line bg-paper px-4 py-2 text-xs font-semibold text-ink shadow-lg transition-colors hover:bg-sage-soft hover:text-sage-dark"
        >
          {musicPlaying && !nightMode && !flipped && !disco ? 'Ferma musica' : 'Torna normale'}
        </button>
      )}

      <AssistantEffectsOverlay burst={burst} />
      <Toast message={toastMsg} />
    </>
  );
}
