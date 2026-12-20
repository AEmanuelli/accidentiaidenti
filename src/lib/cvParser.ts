import type { CVData } from '../types';
import { LIMITS, truncateStr } from './firebaseConstants';

type TextField = Exclude<keyof CVData, 'cvPhoto'>;

function stripDiacritics(str: string): string {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function cleanHeaderCandidate(line: string): string {
  return stripDiacritics(line)
    .replace(/^[\s•·▪▸►◦●○\-–—*#_=|[\]()]+/, '')
    .replace(/[:;,.!?–—\-_=|*#\s]+$/, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function isNoiseLine(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed) return true;
  // Pure horizontal dividers or bullets
  if (/^[\s\-–—_=*•·.]+$/.test(trimmed)) return true;
  // PDF page numbers like "Page 1/2", "1 / 2", "1 sur 2", "- 1 -"
  if (/^(page\s*)?\d+\s*(\/|sur|of)\s*\d+$/i.test(trimmed)) return true;
  if (/^[-–—\s]*\d{1,2}[-–—\s]*$/.test(trimmed)) return true;
  // Generic standalone CV document titles
  const norm = cleanHeaderCandidate(trimmed);
  if (norm === 'cv' || norm === 'curriculum vitae' || norm === 'curriculum') return true;
  return false;
}

function detectSectionHeader(
  line: string
): { section: TextField; inlineContent?: string; preserveLabel?: string } | null {
  const trimmed = line.trim();
  if (trimmed.length > 90) return null;

  // Handle "Header : inline content" pattern (e.g. "Langues : Français, Italien")
  const colonIdx = trimmed.indexOf(':');
  const hasInline = colonIdx > 0 && colonIdx < trimmed.length - 1;
  const headerPart = hasInline ? trimmed.slice(0, colonIdx) : trimmed;
  const inlinePart = hasInline ? trimmed.slice(colonIdx + 1).trim() : undefined;

  const h = cleanHeaderCandidate(headerPart);
  if (!h || h.length > 48) return null;

  const isExactOrPrefix = (patterns: RegExp[]): boolean =>
    patterns.some((re) => re.test(h));

  // Contact / Coordonnées
  if (
    isExactOrPrefix([
      /^(coordonnees?|contacts?|infos? personnelles?|informations? personnelles?|etat civil|contatti|recapiti)$/,
    ])
  ) {
    return { section: 'cvContact', inlineContent: inlinePart };
  }

  // Expériences (French-first, plus IT/EN/Nap)
  if (
    isExactOrPrefix([
      /^experiences?(\s+(professionnelles?|pro|de travail|significatives?|recentes?|anterieures?))?$/,
      /^parcours(\s+(professionnel|pro))?$/,
      /^(emplois?|postes?)\s*(occupes?|precedents?)?$/,
      /^(activites? professionnelles?|carrieres?|missions?( cles)?|stages?( et alternance)?|alternances?)$/,
      /^(esperienz[ae]|lavoro|fatiche|fatiche & mestiere|work experience|employment|professional experience)$/,
    ])
  ) {
    return { section: 'cvExperience', inlineContent: inlinePart };
  }

  // Formation / Diplômes (French-first, plus IT/EN/Nap)
  if (
    isExactOrPrefix([
      /^formations?(\s+(initiale|continue|academique|professionnelle|et diplomes?|diplomantes?))?$/,
      /^diplomes?(\s+et\s+(formations?|certifications?|etudes?))?$/,
      /^(etudes?|scolarite|cursus(\s+academique)?|parcours scolaire|certifications?|habilitations?|titres? professionnels?)$/,
      /^(formazion[ei]|istruzione|scole|scole & diplome|education|studies|corsi)$/,
    ])
  ) {
    return { section: 'cvEducation', inlineContent: inlinePart };
  }

  // Compétences / Savoir-faire / Langues / Informatique / Outils / Intérêts
  if (
    isExactOrPrefix([
      /^competences?(\s+(cles?|techniques?|professionnelles?|metiers?|transversales?|et savoir[- ]faire|relationnelles?|linguistiques?|informatiques?))?$/,
      /^(savoir[- ]faire|savoir[- ]etre|atouts?|qualites?|domaines? de competences?|aptitudes?|points forts)$/,
      /^(competenze|skills|capacita|che saje fa|che saccio fa( buono)?)$/,
    ])
  ) {
    return { section: 'cvSkills', inlineContent: inlinePart };
  }

  // Sub-sections mapped into Skills while preserving their French label
  if (
    isExactOrPrefix([
      /^(langues?(\s+(parlees?|etrangeres?|vivantes?))?|lingue|languages)$/,
      /^(informatique|bureautique|logiciels?|outils?(\s+maitrises?)?|technologies?|maitrise informatique)$/,
      /^(centres?\s+d['’]interet|interets?|loisirs?|hobbies?|activites? extra[- ]?professionnelles?|benevolat)$/,
    ])
  ) {
    const label = headerPart.replace(/^[\s•·▪\-–—*]+/, '').trim();
    return {
      section: 'cvSkills',
      inlineContent: inlinePart,
      preserveLabel: label,
    };
  }

  // Profil / Présentation / Objectif
  if (
    isExactOrPrefix([
      /^(profil(\s+professionnel)?|presentation|a propos(\s+de moi)?|qui suis[- ]je)$/,
      /^(objectif(\s+professionnel)?|resume(\s+professionnel)?|accroche|synthese|en quelques mots)$/,
      /^(profilo|chi si|chi so|summary|about( me)?|obiettiv[io])$/,
    ])
  ) {
    return { section: 'cvProfile', inlineContent: inlinePart };
  }

  return null;
}

function isContactLine(line: string): boolean {
  const norm = stripDiacritics(line);
  // Email or URL
  if (/@[a-z0-9.-]+\.[a-z]{2,}/i.test(line)) return true;
  if (/(linkedin\.com|github\.com|www\.|https?:\/\/)/i.test(line)) return true;
  // French phone formats: 06 12 34 56 78, +33 6 12 34 56 78, 01.23.45.67.89
  if (/(\+33|0033|\b0[1-9])([\s.\-/]?\d{2}){4}\b/.test(line)) return true;
  // International phone fallback
  if (/^\+?\d[\d\s.\-()]{8,}$/.test(line.trim())) return true;
  // Explicit French contact prefixes
  if (/^(tel|telephone|mob|mobile|portable|email|e-mail|mail|courriel|adresse|adr|linkedin|permis|ne\(e\) le|nee le|ne le|age|nationalite|vehiculee?)\s*[:\-]/i.test(norm)) {
    return true;
  }
  // Short French postal address line (e.g. "12 rue des Lilas, 75011 Paris" or "69003 Lyon")
  if (
    line.length <= 95 &&
    /\b\d{5}\b/.test(line) &&
    !/\b(19|20)\d{2}\b/.test(line.replace(/\b\d{5}\b/, ''))
  ) {
    return true;
  }
  if (
    line.length <= 80 &&
    /\b(rue|avenue|av\.|boulevard|bd|impasse|allee|place|chemin|route|lotissement|cedex|appt)\b/.test(norm)
  ) {
    return true;
  }
  return false;
}

function looksLikePersonName(line: string): boolean {
  const cleaned = line
    .replace(/^(cv|curriculum vitae)\s*(de|d['’]|[-–—:])\s*/i, '')
    .replace(/^nom(\s*&\s*prenom|\s+et\s+prenom)?\s*:\s*/i, '')
    .trim();
  if (!cleaned || cleaned.length < 3 || cleaned.length > 52) return false;
  if (/\d|@|\//.test(cleaned)) return false;
  const words = cleaned.split(/\s+/).filter(Boolean);
  if (words.length < 2 || words.length > 4) return false;
  const norm = stripDiacritics(cleaned);
  // Avoid common French job titles mistaken as names
  if (
    /\b(assistante?|responsable|directrice|directeur|chargee?|technicien|ingenieur|vendeuse|vendeur|secretaire|infirmiere?|comptable|chef|manager|consultant|developpeur|auxiliaire|agent|employe|commercial|stagiaire|alternant|coordinateur|educatrice|educateur|cuisinier|serveuse|serveur|aide[- ]soignante?|secretaire|gestionnaire|professeur|formatrice|formateur)\b/.test(
      norm
    )
  ) {
    return false;
  }
  return true;
}

function looksLikeJobTitle(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed || trimmed.length > 85) return false;
  if (/@|\b\d{5}\b/.test(trimmed)) return false;
  if (/(\+33|\b0[1-9])([\s.\-/]?\d{2}){4}\b/.test(trimmed)) return false;
  return true;
}

function cleanLinePrefix(line: string): string {
  return line.replace(/^[•·▪▸►◦●○]+\s*/, '• ').trim();
}

/**
 * French-optimized client-side CV parser (also handles Italian, English, and Neapolitan headers).
 * Handles accented French uppercase headings, inline `Label : value` lines, French phone/postal formats,
 * PDF noise lines, and preserves structured line breaks for merging and editing.
 */
export function parseRawCVText(rawText: string): CVData {
  const rawLines = rawText
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .map((l) => l.replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim());

  const sections: Record<TextField, string[]> = {
    cvName: [],
    cvTitle: [],
    cvContact: [],
    cvProfile: [],
    cvExperience: [],
    cvEducation: [],
    cvSkills: [],
  };

  let currentSection: TextField | null = null;
  let seenAnySection = false;
  let nameFound = false;
  let titleFound = false;
  let headerBudget = 0;

  for (const rawLine of rawLines) {
    if (isNoiseLine(rawLine)) continue;

    // Strip leading "CV de Marie Dupont" prefix when right at the top
    let line = rawLine;
    if (!seenAnySection && headerBudget < 2) {
      const cvPrefixMatch = line.match(/^(?:cv|curriculum\s+vitae)\s*(?:de|d['’]|[-–—:])\s*(.+)$/i);
      if (cvPrefixMatch?.[1]?.trim()) {
        line = cvPrefixMatch[1].trim();
      }
    }

    const detected = detectSectionHeader(line);
    if (detected) {
      currentSection = detected.section;
      seenAnySection = true;
      if (detected.inlineContent) {
        const value = detected.preserveLabel
          ? `${detected.preserveLabel} : ${detected.inlineContent}`
          : detected.inlineContent;
        sections[currentSection].push(cleanLinePrefix(value));
      } else if (detected.preserveLabel) {
        sections[currentSection].push(`${detected.preserveLabel} :`);
      }
      continue;
    }

    // Contact lines in header zone (or while explicitly inside Coordonnées)
    if (currentSection === 'cvContact' || (!seenAnySection && headerBudget < 8 && isContactLine(line))) {
      // Remove redundant "Contact :" prefixes inside contact lines
      const contactCleaned = line
        .replace(/^(coordonnees?|contacts?|adresse)\s*:\s*/i, '')
        .trim();
      if (contactCleaned) sections.cvContact.push(contactCleaned);
      headerBudget += 1;
      continue;
    }

    // Also catch stray email/French phone lines inside the first few lines even after Profil header
    if (headerBudget < 6 && isContactLine(line) && currentSection !== 'cvExperience' && currentSection !== 'cvEducation') {
      sections.cvContact.push(line);
      headerBudget += 1;
      continue;
    }

    // Header zone before first major section: identify Name & Job Title
    if (!seenAnySection && headerBudget < 6) {
      if (!nameFound && looksLikePersonName(line)) {
        const cleanName = line
          .replace(/^nom(\s*&\s*prenom|\s+et\s+prenom)?\s*:\s*/i, '')
          .trim();
        sections.cvName.push(cleanName);
        nameFound = true;
        headerBudget += 1;
        continue;
      }
      if (!titleFound && looksLikeJobTitle(line) && !line.endsWith('.')) {
        sections.cvTitle.push(line);
        titleFound = true;
        headerBudget += 1;
        continue;
      }
      // Anything else before first section goes into profile summary
      sections.cvProfile.push(cleanLinePrefix(line));
      headerBudget += 1;
      continue;
    }

    // Inside a known section (default to profile if still none)
    const target: TextField = currentSection ?? 'cvProfile';
    sections[target].push(cleanLinePrefix(line));
  }

  // Fallback if name wasn't matched cleanly (e.g. single-word or title placed first)
  if (!sections.cvName.length && sections.cvTitle.length) {
    sections.cvName.push(sections.cvTitle.shift()!);
  }

  // Deduplicate contact entries while preserving order
  const uniqueContacts: string[] = [];
  const seenContacts = new Set<string>();
  for (const c of sections.cvContact) {
    const key = stripDiacritics(c);
    if (key && !seenContacts.has(key)) {
      seenContacts.add(key);
      uniqueContacts.push(c);
    }
  }

  return {
    cvName: truncateStr(sections.cvName.join(' ').trim(), LIMITS.NAME_MAX),
    cvTitle: truncateStr(sections.cvTitle.join(' · ').trim(), LIMITS.TITLE_MAX),
    cvContact: truncateStr(uniqueContacts.join(' · ').trim(), LIMITS.CONTACT_MAX),
    cvProfile: truncateStr(sections.cvProfile.join('\n').trim(), LIMITS.PROFILE_MAX),
    cvExperience: truncateStr(sections.cvExperience.join('\n').trim(), LIMITS.LONG_TEXT_MAX),
    cvEducation: truncateStr(sections.cvEducation.join('\n').trim(), LIMITS.LIST_TEXT_MAX),
    cvSkills: truncateStr(sections.cvSkills.join('\n').trim(), LIMITS.PROFILE_MAX),
  };
}
