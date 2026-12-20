import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import type { CVData, CVVersion, GalleryPhoto, Note, Recipe } from '../types';
import { OperationType, db, handleFirestoreError } from './firebase';
import { LIMITS, truncateStr } from './firebaseConstants';
import { safeImgSrc } from './storage';

const DOC_LIMIT = 200;

function docIdFromNumber(id: number): string {
  const safe = Math.abs(Math.floor(Number.isFinite(id) ? id : Date.now()));
  return String(safe);
}

function sanitizeCVFields(cv: CVData) {
  const safePhoto = safeImgSrc(cv.cvPhoto);
  return {
    cvName: truncateStr(cv.cvName, LIMITS.NAME_MAX),
    cvTitle: truncateStr(cv.cvTitle, LIMITS.TITLE_MAX),
    cvContact: truncateStr(cv.cvContact, LIMITS.CONTACT_MAX),
    cvProfile: truncateStr(cv.cvProfile, LIMITS.PROFILE_MAX),
    cvExperience: truncateStr(cv.cvExperience, LIMITS.LONG_TEXT_MAX),
    cvEducation: truncateStr(cv.cvEducation, LIMITS.LIST_TEXT_MAX),
    cvSkills: truncateStr(cv.cvSkills, LIMITS.PROFILE_MAX),
    cvPhoto: safePhoto.length <= LIMITS.CV_PHOTO_MAX ? safePhoto : '',
  };
}

export interface CloudLoadedData {
  recipes: Recipe[];
  notes: Note[];
  photos: GalleryPhoto[];
  cv: CVData;
  cvVersions: CVVersion[];
  hasCVDoc: boolean;
  hasMetaDoc: boolean;
  recipesExampleSeededV1: boolean;
  lastBackup: string | null;
}

export async function loadUserCloudData(uid: string): Promise<CloudLoadedData> {
  const recipesPath = `users/${uid}/recipes`;
  const notesPath = `users/${uid}/notes`;
  const photosPath = `users/${uid}/photos`;
  const cvVersionsPath = `users/${uid}/cvVersions`;
  const cvPath = `users/${uid}/cv/current`;
  const metaPath = `users/${uid}/meta/state`;

  const [recipesSnap, notesSnap, photosSnap, versionsSnap, cvSnap, metaSnap] =
    await Promise.all([
      getDocs(
        query(collection(db, recipesPath), where('ownerId', '==', uid), limit(DOC_LIMIT))
      ).catch((err) => handleFirestoreError(err, OperationType.LIST, recipesPath)),
      getDocs(
        query(collection(db, notesPath), where('ownerId', '==', uid), limit(DOC_LIMIT))
      ).catch((err) => handleFirestoreError(err, OperationType.LIST, notesPath)),
      getDocs(
        query(collection(db, photosPath), where('ownerId', '==', uid), limit(DOC_LIMIT))
      ).catch((err) => handleFirestoreError(err, OperationType.LIST, photosPath)),
      getDocs(
        query(collection(db, cvVersionsPath), where('ownerId', '==', uid), limit(DOC_LIMIT))
      ).catch((err) => handleFirestoreError(err, OperationType.LIST, cvVersionsPath)),
      getDoc(doc(db, cvPath)).catch((err) =>
        handleFirestoreError(err, OperationType.GET, cvPath)
      ),
      getDoc(doc(db, metaPath)).catch((err) =>
        handleFirestoreError(err, OperationType.GET, metaPath)
      ),
    ]);

  const recipes: Recipe[] = recipesSnap.docs
    .map((d) => {
      const data = d.data();
      return {
        id: Number(data.id) || Number(d.id) || Date.now(),
        name: String(data.name ?? ''),
        category: String(data.category ?? 'Antipasto'),
        servings: Math.max(1, Number(data.servings) || 4),
        ingredients: String(data.ingredients ?? ''),
        steps: String(data.steps ?? ''),
        tip: String(data.tip ?? ''),
        photo: safeImgSrc(data.photo),
      };
    })
    .sort((a, b) => b.id - a.id);

  const notes: Note[] = notesSnap.docs
    .map((d) => {
      const data = d.data();
      return {
        id: Number(data.id) || Number(d.id) || Date.now(),
        title: String(data.title ?? ''),
        body: String(data.body ?? ''),
        tag: String(data.tag ?? 'Idea'),
        date: String(data.date ?? ''),
      };
    })
    .sort((a, b) => b.id - a.id);

  const photos: GalleryPhoto[] = photosSnap.docs
    .map((d) => {
      const data = d.data();
      return {
        id: Number(data.id) || Number(d.id) || Date.now(),
        name: String(data.name ?? 'Foto'),
        data: safeImgSrc(data.data),
        date: String(data.date ?? ''),
      };
    })
    .filter((p) => Boolean(p.data))
    .sort((a, b) => b.id - a.id);

  const cvVersions: CVVersion[] = versionsSnap.docs
    .map((d) => {
      const data = d.data();
      return {
        id: Number(data.id) || Number(d.id) || Date.now(),
        label: String(data.label ?? 'CV'),
        kind: data.kind === 'nuovo' ? ('nuovo' as const) : ('vecchio' as const),
        rawText: String(data.rawText ?? ''),
        savedAt: String(data.savedAt ?? ''),
        cvName: String(data.cvName ?? ''),
        cvTitle: String(data.cvTitle ?? ''),
        cvContact: String(data.cvContact ?? ''),
        cvProfile: String(data.cvProfile ?? ''),
        cvExperience: String(data.cvExperience ?? ''),
        cvEducation: String(data.cvEducation ?? ''),
        cvSkills: String(data.cvSkills ?? ''),
        cvPhoto: safeImgSrc(data.cvPhoto),
      };
    })
    .sort((a, b) => b.id - a.id);

  const cvData = cvSnap.exists() ? cvSnap.data() : null;
  const cv: CVData = cvData
    ? {
        cvName: String(cvData.cvName ?? ''),
        cvTitle: String(cvData.cvTitle ?? ''),
        cvContact: String(cvData.cvContact ?? ''),
        cvProfile: String(cvData.cvProfile ?? ''),
        cvExperience: String(cvData.cvExperience ?? ''),
        cvEducation: String(cvData.cvEducation ?? ''),
        cvSkills: String(cvData.cvSkills ?? ''),
        cvPhoto: safeImgSrc(cvData.cvPhoto),
      }
    : {};

  const metaData = metaSnap.exists() ? metaSnap.data() : null;

  return {
    recipes,
    notes,
    photos,
    cv,
    cvVersions,
    hasCVDoc: cvSnap.exists(),
    hasMetaDoc: metaSnap.exists(),
    recipesExampleSeededV1: Boolean(metaData?.recipesExampleSeededV1),
    lastBackup:
      typeof metaData?.lastBackup === 'string' && metaData.lastBackup
        ? metaData.lastBackup
        : null,
  };
}

export async function saveRecipeCloud(
  uid: string,
  recipe: Recipe,
  isUpdate: boolean
): Promise<void> {
  const id = docIdFromNumber(recipe.id);
  const path = `users/${uid}/recipes/${id}`;
  const ref = doc(db, path);
  const safePhoto = safeImgSrc(recipe.photo);
  const mutableFields = {
    name: truncateStr(recipe.name.trim() || 'Ricetta', LIMITS.NAME_MAX),
    category: truncateStr(recipe.category, LIMITS.CATEGORY_MAX),
    servings: Math.min(LIMITS.SERVINGS_MAX, Math.max(LIMITS.SERVINGS_MIN, Math.round(recipe.servings || 1))),
    ingredients: truncateStr(recipe.ingredients, LIMITS.LIST_TEXT_MAX),
    steps: truncateStr(recipe.steps, LIMITS.LONG_TEXT_MAX),
    tip: truncateStr(recipe.tip, LIMITS.SHORT_TEXT_MAX),
    photo: safePhoto.length <= LIMITS.RECIPE_PHOTO_MAX ? safePhoto : '',
  };

  try {
    if (isUpdate) {
      await updateDoc(ref, {
        ...mutableFields,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ownerId: uid,
        id: recipe.id,
        ...mutableFields,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, isUpdate ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteRecipeCloud(uid: string, id: number): Promise<void> {
  const path = `users/${uid}/recipes/${docIdFromNumber(id)}`;
  try {
    await deleteDoc(doc(db, path));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function saveNoteCloud(
  uid: string,
  note: Note,
  isUpdate: boolean
): Promise<void> {
  const id = docIdFromNumber(note.id);
  const path = `users/${uid}/notes/${id}`;
  const ref = doc(db, path);
  const mutableFields = {
    title: truncateStr(note.title, LIMITS.NAME_MAX),
    body: truncateStr(note.body, LIMITS.LONG_TEXT_MAX),
    tag: truncateStr(note.tag, LIMITS.CATEGORY_MAX),
    date: truncateStr(note.date, LIMITS.DATE_MAX),
  };

  try {
    if (isUpdate) {
      await updateDoc(ref, {
        ...mutableFields,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ownerId: uid,
        id: note.id,
        ...mutableFields,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, isUpdate ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteNoteCloud(uid: string, id: number): Promise<void> {
  const path = `users/${uid}/notes/${docIdFromNumber(id)}`;
  try {
    await deleteDoc(doc(db, path));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function savePhotoCloud(
  uid: string,
  photo: GalleryPhoto,
  isUpdate: boolean
): Promise<void> {
  const id = docIdFromNumber(photo.id);
  const path = `users/${uid}/photos/${id}`;
  const ref = doc(db, path);
  const safeData = safeImgSrc(photo.data);
  if (!safeData || safeData.length > LIMITS.GALLERY_PHOTO_MAX) {
    throw new Error('St’immagine è troppo grossa pe’ ’o cloud.');
  }
  const mutableFields = {
    name: truncateStr(photo.name, LIMITS.NAME_MAX),
    data: safeData,
    date: truncateStr(photo.date, LIMITS.DATE_MAX),
  };

  try {
    if (isUpdate) {
      await updateDoc(ref, {
        ...mutableFields,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ownerId: uid,
        id: photo.id,
        ...mutableFields,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, isUpdate ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deletePhotoCloud(uid: string, id: number): Promise<void> {
  const path = `users/${uid}/photos/${docIdFromNumber(id)}`;
  try {
    await deleteDoc(doc(db, path));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function saveCVCloud(
  uid: string,
  cv: CVData,
  exists: boolean
): Promise<void> {
  const path = `users/${uid}/cv/current`;
  const ref = doc(db, path);
  const fields = sanitizeCVFields(cv);

  try {
    if (exists) {
      await updateDoc(ref, {
        ...fields,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ownerId: uid,
        ...fields,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, exists ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function saveCVVersionCloud(
  uid: string,
  version: CVVersion,
  isUpdate: boolean
): Promise<void> {
  const id = docIdFromNumber(version.id);
  const path = `users/${uid}/cvVersions/${id}`;
  const ref = doc(db, path);
  const mutableFields = {
    label: truncateStr(version.label.trim() || 'CV', LIMITS.NAME_MAX),
    kind: version.kind === 'nuovo' ? 'nuovo' : 'vecchio',
    rawText: truncateStr(version.rawText, LIMITS.RAW_CV_MAX),
    savedAt: truncateStr(version.savedAt, LIMITS.DATE_MAX),
    ...sanitizeCVFields(version),
  };

  try {
    if (isUpdate) {
      await updateDoc(ref, {
        ...mutableFields,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ownerId: uid,
        id: version.id,
        ...mutableFields,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, isUpdate ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteCVVersionCloud(uid: string, id: number): Promise<void> {
  const path = `users/${uid}/cvVersions/${docIdFromNumber(id)}`;
  try {
    await deleteDoc(doc(db, path));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function saveUserMetaCloud(
  uid: string,
  meta: { recipesExampleSeededV1: boolean; lastBackup: string | null },
  exists: boolean
): Promise<void> {
  const path = `users/${uid}/meta/state`;
  const ref = doc(db, path);
  const mutableFields = {
    recipesExampleSeededV1: Boolean(meta.recipesExampleSeededV1),
    lastBackup: truncateStr(meta.lastBackup ?? '', LIMITS.DATE_MAX),
  };

  try {
    if (exists) {
      await updateDoc(ref, {
        ...mutableFields,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ownerId: uid,
        ...mutableFields,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, exists ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}
