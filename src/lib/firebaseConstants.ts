export const ID_PATTERN = '^[a-zA-Z0-9_\\-]+$';

export const LIMITS = {
  ID_MAX: 128,
  NAME_MAX: 160,
  CATEGORY_MAX: 60,
  TITLE_MAX: 200,
  CONTACT_MAX: 300,
  DATE_MAX: 60,
  SHORT_TEXT_MAX: 1000,
  PROFILE_MAX: 5000,
  LIST_TEXT_MAX: 10000,
  LONG_TEXT_MAX: 15000,
  RAW_CV_MAX: 30000,
  RECIPE_PHOTO_MAX: 500000,
  CV_PHOTO_MAX: 400000,
  GALLERY_PHOTO_MAX: 750000,
  SERVINGS_MIN: 1,
  SERVINGS_MAX: 500,
} as const;

export function truncateStr(val: unknown, max: number): string {
  return String(val ?? '').slice(0, max);
}
