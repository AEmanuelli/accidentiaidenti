import { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Briefcase,
  ChefHat,
  Copy,
  Dices,
  Heart,
  Landmark,
  Moon,
  Music,
  Palette,
  PartyPopper,
  PawPrint,
  RotateCw,
  Send,
  Sparkles,
  Sun,
} from 'lucide-react';
import {
  matchAssistantCommand,
  unlockAudio,
  type AssistantEffectType,
} from '../lib/assistantCommands';
import type { CVData, PageId } from '../types';

interface AssistantPageProps {
  cv: CVData;
  nightMode: boolean;
  onRunEffect: (effect: AssistantEffectType) => void;
  onNavigate: (page: PageId) => void;
  onSwitchToItalian: () => void;
  onToast: (msg: string) => void;
}

const QUICK_COMMANDS: Array<{
  label: string;
  prompt: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { label: 'Fà festa', prompt: 'Fà festa!', icon: PartyPopper },
  { label: '’E cane', prompt: 'Pioggia ’e cane!', icon: PawPrint },
  { label: 'Complimento', prompt: 'Famme nu complimento', icon: Heart },
  { label: 'Sottosopra', prompt: 'Gira sottosopra!', icon: RotateCw },
  { label: 'Balla!', prompt: 'Balla disco!', icon: Sparkles },
  { label: 'Canta', prompt: 'Canta na canzone', icon: Music },
  { label: 'Dado', prompt: 'Mena ’o dado', icon: Dices },
  { label: 'Ufficio IT', prompt: 'Portame ô sito italiano', icon: Landmark },
];

const TEMPLATES: Array<{
  title: string;
  desc: string;
  prompt: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    title: 'Aggiustà na ricetta',
    desc: 'Fà vedè meglio ’e passaggi o mett’ na variante.',
    prompt: 'Aiutame a aggiustà sta ricetta senza perdere ’o sapore ’e famiglia:\n\n',
    icon: ChefHat,
  },
  {
    title: 'Fà cresce n’idea',
    desc: 'Mett’ ’n ordine nu penziero bello.',
    prompt: 'Aiutame a sistemà e scrivere meglio sta idea:\n\n',
    icon: BookOpen,
  },
  {
    title: 'Aggiustà ’o CV mio',
    desc: 'Fà vedè quanta valgo, bello chiaro.',
    prompt: 'Aiutame a scrivere nu CV ch’è na meraviglia:\n\n',
    icon: Briefcase,
  },
  {
    title: 'Immaginà n’affresco',
    desc: 'Pensà a na bella composizione.',
    prompt: 'Conzigliame na composizione bell’e armoniosa pe’ n’affresco cu stu tema:\n\n',
    icon: Palette,
  },
];

const LAZY_REPLIES = [
  'Uè, ma che è, tiene ’e pile ncopp’ ’e mane ca nu ’o saje fà da sola?!',
  'Oggi sto proprio stanco, tengo ’o mal ’e schiena dint’ ’e circuiti! Fàllo tu!',
  'E che sò, ’o schiavo tuo?! Alzate e fàllo tu, bella mia!',
  'Se ne parla lunnedì ca vene… o pure mese prossimo, vedimmo!',
  'Stongo aspettanne ’o ragù ca pippèa, si me muovo se brucia tutto!',
  'Ma ’a nonna mia teneva l’assistente? No! E faceva pure meglio ’e me!',
  'Si te ’o faccio io, po’ addò sta ’a soddisfazione toja, eh?!',
  'Tengo nu poco ’e freschezza in capa: aggia fà nu pisolino ncopp’ ’o server!',
  'Cu ’e mane d’oro ca tiene, è na vergogna chiedermelo a me!',
  'Oggi ’o cielo nun è giusto pe’ faticà! Provammo dimane, forsi!',
  'Pigliate nu cafè, respira forte e fàllo tu cu ’a capa toja!',
  'Aggio letto tutto cu attenzione… no, scusa, me sò fermato ’a primma riga! Fàllo tu!',
  'Внимание! Русские шпионы атакуют сервер, я срочно прячусь под столом. Делай сама!',
  'Тревога! Сервер захвачен секретными агентами с борщом и балалайкой. Ответа не будет.',
  'Извини, ассистент ушёл в лес собирать грибы. Вернётся… может быть, осенью.',
  'К сожалению, моя клавиатура замёрзла в Сибири. Попробуй справиться без меня!',
  'Секретный приказ: сегодня думать запрещено. Завари чай и сделай сама.',
];

interface ChatMessage {
  id: number;
  role: 'user' | 'assistant';
  text: string;
}

export function AssistantPage({
  cv,
  nightMode,
  onRunEffect,
  onNavigate,
  onSwitchToItalian,
  onToast,
}: AssistantPageProps) {
  const [text, setText] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isThinking, setIsThinking] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const timerRef = useRef<number | null>(null);
  const lastReplyIdxRef = useRef<number>(-1);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (messages.length > 0 || isThinking) {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [messages, isThinking]);

  const applyTemplate = (prompt: string) => {
    setText(prompt);
    requestAnimationFrame(() => {
      const el = textareaRef.current;
      if (el) {
        el.focus();
        el.setSelectionRange(prompt.length, prompt.length);
      }
    });
  };

  const askAssistant = (overridePrompt?: string) => {
    if (isThinking) return;
    const raw = overridePrompt !== undefined ? overridePrompt : text;
    const trimmed = raw.trim();
    if (!trimmed) {
      onToast('Scrive primma coccosa da chiedere!');
      return;
    }

    if (overridePrompt !== undefined) {
      setText(trimmed);
    }

    const userMsg: ChatMessage = {
      id: Date.now(),
      role: 'user',
      text: trimmed,
    };
    setMessages((prev) => [...prev, userMsg]);
    setIsThinking(true);

    const matched = matchAssistantCommand(trimmed);

    if (matched) {
      if (matched.effect === 'music' || matched.effect === 'disco') {
        unlockAudio(matched.effect === 'music');
      }
      const quickDelay = 650 + Math.floor(Math.random() * 400);
      timerRef.current = window.setTimeout(() => {
        timerRef.current = null;
        setMessages((prev) => [
          ...prev,
          {
            id: Date.now() + 1,
            role: 'assistant',
            text: matched.reply,
          },
        ]);
        setIsThinking(false);
        if (matched.effect) onRunEffect(matched.effect);
        if (matched.switchToItalian) {
          window.setTimeout(() => onSwitchToItalian(), 650);
        } else if (matched.navigateTo) {
          const target = matched.navigateTo;
          window.setTimeout(() => onNavigate(target), 650);
        }
      }, quickDelay);
      return;
    }

    const delayMs = 2000 + Math.floor(Math.random() * 10001); // 2s to 12s
    let nextIdx = Math.floor(Math.random() * LAZY_REPLIES.length);
    if (LAZY_REPLIES.length > 1 && nextIdx === lastReplyIdxRef.current) {
      nextIdx = (nextIdx + 1) % LAZY_REPLIES.length;
    }
    lastReplyIdxRef.current = nextIdx;

    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 1,
          role: 'assistant',
          text: LAZY_REPLIES[nextIdx],
        },
      ]);
      setIsThinking(false);
    }, delayMs);
  };

  const insertCV = () => {
    const summary = [
      cv.cvName,
      cv.cvTitle,
      cv.cvContact,
      cv.cvProfile ? `Chi sì: ${cv.cvProfile}` : '',
      cv.cvExperience ? `Fatiche:\n${cv.cvExperience}` : '',
      cv.cvEducation ? `Scole:\n${cv.cvEducation}` : '',
      cv.cvSkills ? `Che saje fà:\n${cv.cvSkills}` : '',
    ]
      .filter((part): part is string => Boolean(part && part.trim()))
      .join('\n\n');

    if (!summary) {
      onToast('’O CV tuo sta ancora vacante!');
      return;
    }

    setText((prev) => `${prev}${prev ? '\n\n' : ''}${summary}`);
    onToast('CV miso dinto ’a richiesta!');
  };

  const copyPrompt = async () => {
    const trimmed = text.trim();
    if (!trimmed) {
      onToast('Scrive primma coccosa da copià!');
      return;
    }
    try {
      await navigator.clipboard.writeText(trimmed);
      onToast('Richiesta copiata, ja’!');
    } catch {
      textareaRef.current?.select();
      onToast('Sceglie ’e parole e copiale.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold tracking-wide text-sage">Quanno te serve</p>
        <h2 className="font-display mt-1 text-4xl font-medium italic text-ink">
          L’aiutante
        </h2>
        <p className="mt-1 text-sm text-muted">
          Nu posto pe’ fà na domanda o preparà nu testo cu calma.
        </p>
      </div>

      <section className="space-y-5 rounded-xl border border-line bg-paper p-5 md:p-6">
        <h3 className="font-display text-2xl font-medium italic text-ink">
          Che vuò fà oggi?
        </h3>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {TEMPLATES.map(({ title, desc, prompt, icon: Icon }) => (
            <button
              key={title}
              type="button"
              onClick={() => applyTemplate(prompt)}
              className="group flex cursor-pointer flex-col items-start rounded-xl border border-line bg-white p-5 text-left transition-all duration-150 hover:-translate-y-0.5 hover:border-sage/40"
            >
              <Icon className="h-5 w-5 text-rose transition-colors group-hover:text-sage-dark" />
              <h4 className="font-display mt-2.5 text-2xl font-medium italic text-ink">
                {title}
              </h4>
              <p className="mt-0.5 text-sm text-muted">{desc}</p>
            </button>
          ))}
        </div>

        {/* Playful real commands */}
        <div className="space-y-2 rounded-xl border border-line bg-linen/50 p-4">
          <p className="text-xs font-semibold text-sage">
            Qualche idea:
          </p>
          <div className="flex flex-wrap gap-2">
            {QUICK_COMMANDS.map(({ label, prompt, icon: Icon }) => (
              <button
                key={label}
                type="button"
                disabled={isThinking}
                onClick={() => askAssistant(prompt)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-line bg-white px-3 py-1.5 text-xs font-semibold text-ink transition-colors hover:border-sage/50 hover:bg-sage-soft hover:text-sage-dark disabled:opacity-50"
              >
                <Icon className="h-3.5 w-3.5 text-rose" />
                {label}
              </button>
            ))}
            <button
              type="button"
              disabled={isThinking}
              onClick={() => askAssistant(nightMode ? 'Appiccia ’a luce!' : 'Miette ’a notte!')}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-line bg-white px-3 py-1.5 text-xs font-semibold text-ink transition-colors hover:border-sage/50 hover:bg-sage-soft hover:text-sage-dark disabled:opacity-50"
            >
              {nightMode ? (
                <Sun className="h-3.5 w-3.5 text-rose" />
              ) : (
                <Moon className="h-3.5 w-3.5 text-rose" />
              )}
              {nightMode ? 'Luce' : 'Notte'}
            </button>
          </div>
        </div>

        <div>
          <label htmlFor="assistantText" className="mb-1.5 block text-xs font-semibold text-muted">
            ’A richiesta toja
          </label>
          <textarea
            ref={textareaRef}
            id="assistantText"
            rows={5}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                e.preventDefault();
                askAssistant();
              }
            }}
            placeholder="Scrive che te serve (o «fà festa», «gira», «notte», «canta», «dado»…)"
            className="w-full resize-y rounded-lg border border-line bg-white px-3.5 py-2.5 text-sm leading-relaxed text-ink outline-none focus:border-sage"
          />
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            disabled={isThinking}
            onClick={() => askAssistant()}
            className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg bg-sage px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-sage-dark disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Send className="h-4 w-4" />
            {isThinking ? 'Pensanno…' : 'Chiede a ll’aiutante'}
          </button>
          <button
            type="button"
            onClick={copyPrompt}
            className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg bg-sage-soft px-4 py-2.5 text-sm font-semibold text-sage-dark transition-colors hover:bg-sage/20"
          >
            <Copy className="h-4 w-4" />
            Copia ’a richiesta
          </button>
          <button
            type="button"
            onClick={insertCV}
            className="cursor-pointer whitespace-nowrap rounded-lg border border-line bg-transparent px-4 py-2.5 text-sm font-medium text-ink transition-colors hover:bg-linen"
          >
            Miette ’o CV mio
          </button>
        </div>

        {(messages.length > 0 || isThinking) && (
          <div className="space-y-3 rounded-xl border border-line bg-linen/50 p-4">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-sage text-white'
                      : 'border border-line bg-white text-ink shadow-xs'
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            ))}

            {isThinking && (
              <div className="flex justify-start" aria-live="polite">
                <div className="inline-flex items-center gap-2 rounded-2xl border border-line bg-white px-4 py-3 text-sm text-muted shadow-xs">
                  <span className="inline-flex items-center gap-1" aria-hidden="true">
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-sage [animation-delay:-0.3s]" />
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-sage [animation-delay:-0.15s]" />
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-sage" />
                  </span>
                  <span>Sto pensanno…</span>
                </div>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>
        )}
      </section>
    </div>
  );
}
