import { useRef, useState } from 'react';
import { BookOpen, Briefcase, ChefHat, Copy, Palette } from 'lucide-react';
import type { CVData } from '../types';

interface AssistantPageProps {
  cv: CVData;
  onToast: (msg: string) => void;
}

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

export function AssistantPage({ cv, onToast }: AssistantPageProps) {
  const [text, setText] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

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
          Nu posto pe’ preparà na domanda cu calma, senza nisciuno ca s’impiccia.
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

        <p className="rounded-lg bg-sand px-4 py-3 text-xs leading-relaxed text-sand-ink">
          Nisciuna parola toja parte pe’ fora. Pripara ’a domanda ccà e copiala addò te piace ’e cchiù.
        </p>

        <div>
          <label htmlFor="assistantText" className="mb-1.5 block text-xs font-semibold text-muted">
            ’A richiesta toja
          </label>
          <textarea
            ref={textareaRef}
            id="assistantText"
            rows={7}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Scrive che te serve, senza scuorno..."
            className="w-full resize-y rounded-lg border border-line bg-white px-3.5 py-2.5 text-sm leading-relaxed text-ink outline-none focus:border-sage"
          />
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={copyPrompt}
            className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg bg-sage px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-sage-dark"
          >
            <Copy className="h-4 w-4" />
            Copia ’a richiesta
          </button>
          <button
            type="button"
            onClick={insertCV}
            className="cursor-pointer whitespace-nowrap rounded-lg bg-sage-soft px-4 py-2.5 text-sm font-semibold text-sage-dark transition-colors hover:bg-sage/20"
          >
            Miette ’o CV mio
          </button>
        </div>
      </section>
    </div>
  );
}
