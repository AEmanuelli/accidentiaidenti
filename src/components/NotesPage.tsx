import { useState } from 'react';
import { Search } from 'lucide-react';
import { NOTE_TAGS, type Note } from '../types';
import { ConfirmModal } from './Modal';

interface NotesPageProps {
  notes: Note[];
  onSaveNote: (note: Note, isEdit: boolean) => Promise<boolean>;
  onDeleteNote: (id: number) => Promise<void>;
  onToast: (msg: string) => void;
}

export function NotesPage({
  notes,
  onSaveNote,
  onDeleteNote,
  onToast,
}: NotesPageProps) {
  const [editingId, setEditingId] = useState<number | null>(null);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [tag, setTag] = useState<string>('Idée');

  const [tagFilter, setTagFilter] = useState('');
  const [search, setSearch] = useState('');
  const [pendingDelete, setPendingDelete] = useState<Note | null>(null);

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setBody('');
    setTag('Idée');
  };

  const startEdit = (n: Note) => {
    setEditingId(n.id);
    setTitle(n.title === 'Sans titre' ? '' : n.title);
    setBody(n.body);
    setTag(n.tag || 'Idée');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedBody = body.trim();
    if (!trimmedBody) {
      onToast('Écris d’abord ta fulgurance.');
      return;
    }

    const existing = editingId !== null ? notes.find((x) => x.id === editingId) : undefined;
    const entry: Note = {
      id: editingId ?? Date.now(),
      title: title.trim() || 'Sans titre',
      body: trimmedBody,
      tag,
      date: existing ? existing.date : new Date().toLocaleDateString('fr-FR'),
    };

    const ok = await onSaveNote(entry, editingId !== null);
    if (ok) {
      onToast(editingId !== null ? 'Note mise à jour.' : 'Fulgurance gardée.');
      resetForm();
    }
  };

  const copyNote = async (n: Note) => {
    try {
      await navigator.clipboard.writeText(`${n.title}\n\n${n.body}`);
      onToast('Note copiée.');
    } catch {
      onToast('Copie automatique impossible sur ce navigateur.');
    }
  };

  const filtered = notes.filter((n) => {
    if (tagFilter && n.tag !== tagFilter) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return `${n.title} ${n.body} ${n.tag}`.toLowerCase().includes(q);
  });

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs font-semibold tracking-wide text-sage">Le jardin des idées</p>
        <h2 className="font-display mt-1 text-4xl font-medium italic text-ink">
          Mes fulgurances
        </h2>
        <p className="mt-1 text-sm text-muted">
          Une pensée, une phrase, une envie : dépose-la ici avant qu’elle ne s’envole.
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.1fr_0.9fr]">
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-xl border border-line bg-paper p-5 md:p-6"
        >
          <h3 className="font-display text-2xl font-medium italic text-ink">
            {editingId !== null ? 'Modifier la note' : 'Capturer une idée'}
          </h3>

          <div>
            <label htmlFor="nTitle" className="mb-1.5 block text-xs font-semibold text-muted">
              Un titre (facultatif)
            </label>
            <input
              id="nTitle"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Une idée qui vient de germer..."
              className="w-full rounded-lg border border-line bg-white px-3.5 py-2.5 text-sm text-ink outline-none focus:border-sage"
            />
          </div>

          <div>
            <label htmlFor="nBody" className="mb-1.5 block text-xs font-semibold text-muted">
              Ta note
            </label>
            <textarea
              id="nBody"
              rows={7}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Écris librement ici..."
              className="w-full resize-y rounded-lg border border-line bg-white px-3.5 py-2.5 text-sm leading-relaxed text-ink outline-none focus:border-sage"
            />
          </div>

          <div>
            <label htmlFor="nTag" className="mb-1.5 block text-xs font-semibold text-muted">
              Thème
            </label>
            <select
              id="nTag"
              value={tag}
              onChange={(e) => setTag(e.target.value)}
              className="w-full rounded-lg border border-line bg-white px-3.5 py-2.5 text-sm text-ink outline-none focus:border-sage"
            >
              {NOTE_TAGS.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap gap-2.5 pt-1">
            <button
              type="submit"
              className="cursor-pointer whitespace-nowrap rounded-lg bg-sage px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-sage-dark"
            >
              {editingId !== null ? 'Mettre à jour' : 'Garder cette fulgurance'}
            </button>
            {editingId !== null && (
              <button
                type="button"
                onClick={resetForm}
                className="cursor-pointer whitespace-nowrap rounded-lg border border-line px-4 py-2.5 text-sm font-medium text-ink transition-colors hover:bg-linen"
              >
                Annuler
              </button>
            )}
          </div>
        </form>

        <div className="flex h-fit flex-col justify-between gap-6 rounded-xl border border-line bg-paper p-5 md:p-6">
          <div>
            <h3 className="font-display text-2xl font-medium italic text-ink">
              Un petit rappel
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              Les idées n’ont pas besoin d’être bien rangées pour être précieuses. Tu peux revenir les relire, les modifier, les copier ou les supprimer à tout moment.
            </p>
          </div>
          <blockquote className="font-display text-2xl italic leading-snug text-rose">
            « Les grandes choses commencent souvent par une petite pensée. »
          </blockquote>
        </div>
      </div>

      <section className="space-y-4">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <h2 className="font-display text-3xl font-medium italic text-ink">Mes notes</h2>
            <p className="text-sm text-muted">Tes pensées conservées.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <select
              aria-label="Filtrer par thème"
              value={tagFilter}
              onChange={(e) => setTagFilter(e.target.value)}
              className="rounded-lg border border-line bg-paper px-3 py-2 text-sm text-ink outline-none focus:border-sage"
            >
              <option value="">Tous thèmes</option>
              {NOTE_TAGS.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input
                type="search"
                aria-label="Rechercher une note"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Rechercher..."
                className="w-48 rounded-lg border border-line bg-paper py-2 pl-9 pr-3 text-sm text-ink outline-none focus:border-sage"
              />
            </div>
          </div>
        </div>

        {filtered.length ? (
          <div className="grid gap-3 md:grid-cols-2">
            {filtered.map((n) => (
              <article
                key={n.id}
                className="flex flex-col rounded-xl border border-line bg-paper p-5"
              >
                <p className="tabular-nums text-xs font-medium text-sage">
                  {n.tag} · {n.date}
                </p>
                <h4 className="mt-1 text-base font-semibold text-ink">{n.title}</h4>
                <p className="mt-1.5 flex-1 whitespace-pre-wrap break-words text-sm leading-relaxed text-muted">
                  {n.body}
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => startEdit(n)}
                    className="cursor-pointer whitespace-nowrap rounded-md bg-sage-soft px-3 py-1.5 text-xs font-semibold text-sage-dark hover:bg-sage/20"
                  >
                    Modifier
                  </button>
                  <button
                    type="button"
                    onClick={() => copyNote(n)}
                    className="cursor-pointer whitespace-nowrap rounded-md border border-line px-3 py-1.5 text-xs font-medium text-ink hover:bg-linen"
                  >
                    Copier
                  </button>
                  <button
                    type="button"
                    onClick={() => setPendingDelete(n)}
                    className="cursor-pointer whitespace-nowrap rounded-md border border-line px-3 py-1.5 text-xs font-medium text-danger hover:bg-danger-soft"
                  >
                    Supprimer
                  </button>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-line bg-paper/60 px-6 py-10 text-center text-sm text-muted">
            Les idées que tu déposeras ici apparaîtront dans ce carnet.
          </div>
        )}
      </section>

      <ConfirmModal
        open={Boolean(pendingDelete)}
        title="Supprimer cette note ?"
        message={
          pendingDelete
            ? `La fulgurance « ${pendingDelete.title} » sera définitivement supprimée.`
            : ''
        }
        confirmLabel="Supprimer"
        destructive
        onCancel={() => setPendingDelete(null)}
        onConfirm={async () => {
          if (!pendingDelete) return;
          const id = pendingDelete.id;
          setPendingDelete(null);
          if (editingId === id) resetForm();
          await onDeleteNote(id);
          onToast('Note supprimée.');
        }}
      />
    </div>
  );
}
