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
    title: 'Améliorer une recette',
    desc: 'Clarifier les étapes ou proposer des variantes.',
    prompt: 'Aide-moi à améliorer cette recette sans perdre son esprit familial :\n\n',
    icon: ChefHat,
  },
  {
    title: 'Faire mûrir une idée',
    desc: 'Structurer une fulgurance.',
    prompt: 'Aide-moi à organiser et reformuler cette idée :\n\n',
    icon: BookOpen,
  },
  {
    title: 'Améliorer mon CV',
    desc: 'Rendre le parcours plus clair et convaincant.',
    prompt: 'Aide-moi à améliorer la rédaction de mon CV :\n\n',
    icon: Briefcase,
  },
  {
    title: 'Imaginer une fresque',
    desc: 'Préparer une composition visuelle.',
    prompt: 'Propose-moi une composition de fresque harmonieuse à partir de ce thème :\n\n',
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
      cv.cvProfile ? `Profil : ${cv.cvProfile}` : '',
      cv.cvExperience ? `Expériences :\n${cv.cvExperience}` : '',
      cv.cvEducation ? `Formation :\n${cv.cvEducation}` : '',
      cv.cvSkills ? `Compétences :\n${cv.cvSkills}` : '',
    ]
      .filter((part): part is string => Boolean(part && part.trim()))
      .join('\n\n');

    if (!summary) {
      onToast('Ton CV est encore vide.');
      return;
    }

    setText((prev) => `${prev}${prev ? '\n\n' : ''}${summary}`);
    onToast('CV inséré dans ta demande.');
  };

  const copyPrompt = async () => {
    const trimmed = text.trim();
    if (!trimmed) {
      onToast('Écris une demande à copier.');
      return;
    }
    try {
      await navigator.clipboard.writeText(trimmed);
      onToast('Demande copiée.');
    } catch {
      textareaRef.current?.select();
      onToast('Sélectionne puis copie le texte.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold tracking-wide text-sage">À la demande</p>
        <h2 className="font-display mt-1 text-4xl font-medium italic text-ink">
          Mon assistant
        </h2>
        <p className="mt-1 text-sm text-muted">
          Un espace pour préparer une demande d’aide quand tu en as envie, sans automatisme.
        </p>
      </div>

      <section className="space-y-5 rounded-xl border border-line bg-paper p-5 md:p-6">
        <h3 className="font-display text-2xl font-medium italic text-ink">
          Que souhaites-tu faire ?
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
          Aucun texte personnel n’est transmis à un service externe. Tu peux préparer ta demande ici puis la copier pour l’utiliser dans l’assistant de ton choix.
        </p>

        <div>
          <label htmlFor="assistantText" className="mb-1.5 block text-xs font-semibold text-muted">
            Ta demande
          </label>
          <textarea
            ref={textareaRef}
            id="assistantText"
            rows={7}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Écris ce dont tu as besoin..."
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
            Copier ma demande
          </button>
          <button
            type="button"
            onClick={insertCV}
            className="cursor-pointer whitespace-nowrap rounded-lg bg-sage-soft px-4 py-2.5 text-sm font-semibold text-sage-dark transition-colors hover:bg-sage/20"
          >
            Insérer mon CV
          </button>
        </div>
      </section>
    </div>
  );
}
