export type PageId =
  | 'home'
  | 'kitchen'
  | 'notes'
  | 'studio'
  | 'gallery'
  | 'cv'
  | 'assistant';

export const RECIPE_CATEGORIES = [
  'Entrée',
  'Plat',
  'Dessert',
  'Goûter',
  'Boisson',
  'Autre',
] as const;

export const NOTE_TAGS = [
  'Idée',
  'Souvenir',
  'À faire',
  'Écriture',
  'Inspiration',
  'Personnel',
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
}

export interface BackupPayload {
  app: string;
  version: number;
  exportedAt: string;
  recipes: Recipe[];
  notes: Note[];
  photos: GalleryPhoto[];
  cv: CVData;
}

export interface LoadedStoreData {
  recipes: Recipe[];
  notes: Note[];
  photos: GalleryPhoto[];
  cv: CVData;
  lastBackup: string | null;
  usingIndexedDB: boolean;
}
