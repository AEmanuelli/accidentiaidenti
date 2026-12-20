import type { PageId } from '../types';

export type AssistantEffectType =
  | 'confetti'
  | 'dogs'
  | 'hearts'
  | 'music'
  | 'flip'
  | 'disco'
  | 'night'
  | 'light'
  | 'reset';

export interface CommandResult {
  reply: string;
  effect?: AssistantEffectType;
  navigateTo?: PageId;
  switchToItalian?: boolean;
}

const COMPLIMENTS = [
  'Uè, si ’a cchiù brava, ’a cchiù bella e pure ’a cchiù paziente ’e tutt’ ’o quartiere!',
  'Cu ’o core ca tiene, pure ’o sole se ferma a guardatte!',
  'Na femmena comme a tte se fà nu monumento dint’ ’a piazza — e cu ’o caffè pagato a vita!',
  'Oggi sì ufficialmente dichiarata Regina Assoluta d’ ’a Serenità. Approvato da me!',
];

function normalize(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[’']/g, ' ')
    .trim();
}

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

const SEPTEMBER_AUDIO_URL = './assets/aistudio/08_Earth__Wind___Fire_-_September_2e324f39.mp3';

let sharedAudioCtx: AudioContext | null = null;
let septemberAudio: HTMLAudioElement | null = null;
let septemberOnEnded: (() => void) | null = null;
let septemberActive = false;

function getAudioContext(): AudioContext | null {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!sharedAudioCtx || sharedAudioCtx.state === 'closed') {
      sharedAudioCtx = new AudioCtx();
    }
    if (sharedAudioCtx.state === 'suspended') {
      void sharedAudioCtx.resume();
    }
    return sharedAudioCtx;
  } catch {
    return null;
  }
}

function getSeptemberAudio(): HTMLAudioElement | null {
  if (typeof Audio === 'undefined') return null;
  if (!septemberAudio) {
    septemberAudio = new Audio(SEPTEMBER_AUDIO_URL);
    septemberAudio.preload = 'auto';
    septemberAudio.addEventListener('ended', () => {
      septemberActive = false;
      const cb = septemberOnEnded;
      septemberOnEnded = null;
      if (cb) cb();
    });
  }
  return septemberAudio;
}

export function primeSeptemberAudio(): void {
  const audio = getSeptemberAudio();
  if (!audio || septemberActive) return;
  try {
    const prevMuted = audio.muted;
    audio.muted = true;
    const p = audio.play();
    if (p && typeof p.then === 'function') {
      p.then(() => {
        if (!septemberActive) {
          audio.pause();
          audio.currentTime = 0;
        }
        audio.muted = prevMuted;
      }).catch(() => {
        audio.muted = prevMuted;
      });
    } else {
      audio.muted = prevMuted;
    }
  } catch {
    // Ignore autoplay priming errors
  }
}

export function playSeptemberTrack(onEnded?: () => void): void {
  const audio = getSeptemberAudio();
  if (!audio) {
    playCheerfulMelody('melody');
    if (onEnded) window.setTimeout(onEnded, 3500);
    return;
  }
  septemberActive = true;
  septemberOnEnded = onEnded ?? null;
  try {
    audio.muted = false;
    audio.currentTime = 0;
    const p = audio.play();
    if (p && typeof p.catch === 'function') {
      p.catch(() => {
        septemberActive = false;
        septemberOnEnded = null;
        playCheerfulMelody('melody');
        if (onEnded) window.setTimeout(onEnded, 3500);
      });
    }
  } catch {
    septemberActive = false;
    septemberOnEnded = null;
    playCheerfulMelody('melody');
    if (onEnded) window.setTimeout(onEnded, 3500);
  }
}

export function stopSeptemberTrack(): void {
  septemberActive = false;
  septemberOnEnded = null;
  if (!septemberAudio) return;
  try {
    septemberAudio.pause();
    septemberAudio.currentTime = 0;
  } catch {
    // Ignore pause errors
  }
}

export function unlockAudio(primeTrack = false): void {
  if (primeTrack) {
    primeSeptemberAudio();
  }
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const buf = ctx.createBuffer(1, 1, 22050);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.connect(ctx.destination);
    src.start(0);
  } catch {
    // Ignore autoplay restrictions
  }
}

export function playCheerfulMelody(kind: 'melody' | 'disco' | 'bell' = 'melody'): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    if (kind === 'bell') {
      const notes = [880, 1174.66];
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + i * 0.22);
        gain.gain.setValueAtTime(0.001, now + i * 0.22);
        gain.gain.exponentialRampToValueAtTime(0.14, now + i * 0.22 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.22 + 0.55);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + i * 0.22);
        osc.stop(now + i * 0.22 + 0.6);
      });
      return;
    }

    // Playful upbeat "September" chorus riff (Ba-de-ya!)
    const seq =
      kind === 'disco'
        ? [
            [329.63, 0.14],
            [392.0, 0.14],
            [493.88, 0.14],
            [587.33, 0.14],
            [659.25, 0.22],
            [587.33, 0.14],
            [659.25, 0.14],
            [783.99, 0.3],
          ]
        : [
            // "Do you re-mem-ber"
            [554.37, 0.14], // C#5
            [659.25, 0.14], // E5
            [739.99, 0.14], // F#5
            [880.0, 0.24],  // A5
            [739.99, 0.28], // F#5
            // pause via short rest frequency 0
            [0, 0.08],
            // "the twen-ty-first night of Sep-tem-ber"
            [554.37, 0.13], // C#5
            [659.25, 0.13], // E5
            [739.99, 0.14], // F#5
            [880.0, 0.2],   // A5
            [739.99, 0.15], // F#5
            [659.25, 0.15], // E5
            [554.37, 0.32], // C#5
            [0, 0.1],
            // "Ba-de-ya!"
            [880.0, 0.16],  // A5
            [739.99, 0.16], // F#5
            [880.0, 0.28],  // A5
            [0, 0.08],
            // "say do you re-mem-ber"
            [659.25, 0.14], // E5
            [739.99, 0.14], // F#5
            [880.0, 0.22],  // A5
            [987.77, 0.18], // B5
            [880.0, 0.36],  // A5
          ];

    let offset = 0;
    seq.forEach(([freq, dur]) => {
      if (freq > 0) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = kind === 'disco' ? 'square' : 'triangle';
        osc.frequency.setValueAtTime(freq, now + offset);
        gain.gain.setValueAtTime(0.001, now + offset);
        gain.gain.exponentialRampToValueAtTime(kind === 'disco' ? 0.055 : 0.12, now + offset + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, now + offset + dur);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + offset);
        osc.stop(now + offset + dur + 0.02);
      }
      offset += dur + 0.025;
    });
  } catch {
    // Ignore audio errors if blocked by browser policy
  }
}

export function matchAssistantCommand(rawInput: string): CommandResult | null {
  const q = normalize(rawInput);
  if (!q) return null;

  // Reset / Stop all effects
  if (/\b(basta|fermo|fermati|normale|stop|reset|tranquillo|basta cosi)\b/.test(q)) {
    return {
      effect: 'reset',
      reply: 'Va buò, aggio fermato tutto! Tutto è turnato bell’e quieto!',
    };
  }

  // Confetti / party
  if (/\b(festa|confetti|coriandoli|fete|party|evviva|brindisi|compleanno)\b/.test(q)) {
    return {
      effect: 'confetti',
      reply: 'Uè, e allora fammo festa overo!! Guarda ’e coriandoli ccà ncoppa!',
    };
  }

  // Dog cascade
  if (/\b(cane|cani|cucciolo|cuccioli|chien|chiens|bau|woof|wouf)\b/.test(q)) {
    return {
      effect: 'dogs',
      reply: 'Subito! Eccoti ’na pioggia ’e doje gioie mie cu tutto ’o core!',
    };
  }

  // Compliment + hearts
  if (/\b(complimento|complimenti|compliment|bella|amore|cuore|cuori|coeur|carino|gentile)\b/.test(q)) {
    return {
      effect: 'hearts',
      reply: pick(COMPLIMENTS),
    };
  }

  // Upside down / flip
  if (/\b(gira|sottosopra|capovolgi|ribalta|envers|retourne|flip|testa in giu)\b/.test(q)) {
    return {
      effect: 'flip',
      reply: 'Oplà!! T’aggio mis’ tutto ’o sito sottosopra — mò me gira ’a capa pure a me!',
    };
  }

  // Disco / dance
  if (/\b(balla|disco|danza|danse|festa disco|discoteca)\b/.test(q)) {
    return {
      effect: 'disco',
      reply: 'Uè, appiccia ’e luci!! Facimmo ballà tutta ’a pagina pe’ cinque seconde!',
    };
  }

  // Sing -> displays "Do you remember ? ………….SEPTEMBER", then plays September
  if (/\b(canta|suona|musica|canzone|chante|musique|tarantella|mandolino|remember|septembre|september|settembre)\b/.test(q)) {
    return {
      effect: 'music',
      reply: 'Do you remember ? ………….SEPTEMBER',
    };
  }

  // Night mode on
  if (/\b(notte|scuro|spegni|spegne|sera|nuit|sombre|eteins|buio)\b/.test(q)) {
    return {
      effect: 'night',
      reply: 'Va buò, aggio calato ’e luci! Mò è bell’e riposante p’ ’e uocchie!',
    };
  }

  // Lights back on
  if (/\b(luce|luci|giorno|accendi|accende|lumiere|allume|jour|chiaro)\b/.test(q)) {
    return {
      effect: 'light',
      reply: 'Ecco ’o sole! Luci appicciate n’ata vota!',
    };
  }

  // Coin flip
  if (/\b(moneta|testa o croce|pile ou face|lancia)\b/.test(q)) {
    const heads = Math.random() < 0.5;
    return {
      reply: heads
        ? 'Aggio menato ’a moneta… è asciuto TESTA! Oggi t’ ’a comanni tu!'
        : 'Aggio menato ’a moneta… è asciuto CROCE! Fà nu caffè e po’ vedimmo!',
    };
  }

  // Dice roll
  if (/\b(dado|dadi|numero a caso|sorte|hasard|lance un de|un de|jette un de)\b/.test(q)) {
    const n = 1 + Math.floor(Math.random() * 6);
    const comment =
      n === 6
        ? 'È asciuto ’o 6! Sì proprio fortunata oggi!'
        : n === 1
          ? 'È asciuto 1… meglio ripiglià nu cafè!'
          : `È asciuto ’o ${n}! Nun è male pe’ niente!`;
    return {
      reply: `Aggio menato ’o dado: ${comment}`,
    };
  }

  // Switch to the absurd Italian site
  if (/\b(italiano|ufficio|ministero|burocrazia|italien|scuse ufficiali|timbri)\b/.test(q)) {
    return {
      switchToItalian: true,
      reply: 'Va buò, te porto subito ô Ministero delle Pause Caffè! Arrevitè!',
    };
  }

  // Real navigation commands
  if (/\b(cucina|ricette|ricetta|cuisine|recette)\b/.test(q) && /\b(vai|va|porta|apri|mostra|aller|ouvre|montre|portame|vaj)\b/.test(q)) {
    return { navigateTo: 'kitchen', reply: 'Subito! Te porto dinto ’a cucina!' };
  }
  if (/\b(note|penziere|penziero|pensieri|notes)\b/.test(q) && /\b(vai|va|porta|apri|mostra|aller|ouvre|montre|portame|vaj)\b/.test(q)) {
    return { navigateTo: 'notes', reply: 'Eccomi! Te porto ê penziere tuoje!' };
  }
  if (/\b(fote|foto|album|galleria|photos|galerie)\b/.test(q) && /\b(vai|va|porta|apri|mostra|aller|ouvre|montre|portame|vaj)\b/.test(q)) {
    return { navigateTo: 'gallery', reply: 'Subito! Aprimmo ll’album d’ ’e fote!' };
  }
  if (/\b(cv|curriculum)\b/.test(q) && /\b(vai|va|porta|apri|mostra|aller|ouvre|montre|portame|vaj)\b/.test(q)) {
    return { navigateTo: 'cv', reply: 'Va buò! Eccomi, te porto ô CV tuo!' };
  }
  if (/\b(studio|laboratorio|collage)\b/.test(q) && /\b(vai|va|porta|apri|mostra|aller|ouvre|montre|portame|vaj)\b/.test(q)) {
    return { navigateTo: 'studio', reply: 'Subito! Trase dinto ’o laboratorio!' };
  }
  if (/\b(casa|home|accueil|inizio)\b/.test(q) && /\b(vai|va|porta|apri|mostra|aller|ouvre|montre|portame|vaj)\b/.test(q)) {
    return { navigateTo: 'home', reply: 'Turnammo a casa, bella mia!' };
  }

  return null;
}
