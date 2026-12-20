export type PageId =
  | 'home'
  | 'kitchen'
  | 'notes'
  | 'studio'
  | 'gallery'
  | 'cv'
  | 'assistant';

export const RECIPE_CATEGORIES = [
  'Antipasto',
  'Primmo / Seconno',
  'Doce',
  'Merenda',
  'Bevanda',
  'N’ata cosa',
] as const;

export const NOTE_TAGS = [
  'Idea',
  'Ricordo',
  'Da fà',
  'Scrittura',
  'Ispirazione',
  'Personale',
] as const;

export interface Recipe {
  id: number;
  name: string;
  category: string;
  servings: number;
  ingredients: string;
  steps: string;
  tip: string;
  photo: string;
}

export interface Note {
  id: number;
  title: string;
  body: string;
  tag: string;
  date: string;
}

export interface GalleryPhoto {
  id: number;
  name: string;
  data: string;
  date: string;
}

export interface CVData {
  cvName?: string;
  cvTitle?: string;
  cvContact?: string;
  cvProfile?: string;
  cvExperience?: string;
  cvEducation?: string;
  cvSkills?: string;
  cvPhoto?: string;
}

export type CVVersionKind = 'vecchio' | 'nuovo';

export interface CVVersion extends CVData {
  id: number;
  label: string;
  kind: CVVersionKind;
  rawText: string;
  savedAt: string;
}

export interface BackupPayload {
  app: string;
  version: number;
  exportedAt: string;
  recipes: Recipe[];
  notes: Note[];
  photos: GalleryPhoto[];
  cv: CVData;
  cvVersions?: CVVersion[];
}

export interface LoadedStoreData {
  recipes: Recipe[];
  notes: Note[];
  photos: GalleryPhoto[];
  cv: CVData;
  cvVersions: CVVersion[];
  lastBackup: string | null;
  usingIndexedDB: boolean;
}
