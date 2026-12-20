import { useRef, useState } from 'react';
import { Download, Palette, Pencil, Trash2, Upload } from 'lucide-react';
import { compressImage, downloadDataUrl, safeImgSrc, sanitizeFilename } from '../lib/storage';
import type { GalleryPhoto } from '../types';
import { ConfirmModal, Modal, TextPromptModal } from './Modal';

interface GalleryPageProps {
  photos: GalleryPhoto[];
  onAddPhotos: (newPhotos: GalleryPhoto[]) => Promise<boolean>;
  onRenamePhoto: (id: number, newName: string) => Promise<void>;
  onDeletePhoto: (id: number) => Promise<void>;
  onSendToStudio: (photo: GalleryPhoto) => void;
  onToast: (msg: string) => void;
}

export function GalleryPage({
  photos,
  onAddPhotos,
  onRenamePhoto,
  onDeletePhoto,
  onSendToStudio,
  onToast,
}: GalleryPageProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [viewing, setViewing] = useState<GalleryPhoto | null>(null);
  const [renaming, setRenaming] = useState<GalleryPhoto | null>(null);
  const [pendingDelete, setPendingDelete] = useState<GalleryPhoto | null>(null);
  const [busy, setBusy] = useState(false);

  const handleFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []).filter((f) => f.type.startsWith('image/'));
    e.target.value = '';
    if (!files.length) return;
    setBusy(true);
    try {
      const added: GalleryPhoto[] = [];
      for (const f of files) {
        try {
          const data = await compressImage(f, 1400, 0.82);
          const cleanName = f.name.replace(/\.[^.]+$/, '') || f.name;
          added.push({
            id: Date.now() + Math.floor(Math.random() * 100_000),
            name: cleanName,
            data,
            date: new Date().toLocaleDateString('fr-FR'),
          });
        } catch {
          // Skip unreadable image file
        }
      }
      if (added.length && (await onAddPhotos(added))) {
        onToast(`${added.length} photo${added.length > 1 ? 's' : ''} ajoutée${added.length > 1 ? 's' : ''}.`);
      } else if (!added.length) {
        onToast('Aucune image n’a pu être importée.');
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs font-semibold tracking-wide text-sage">La mémoire en images</p>
        <h2 className="font-display mt-1 text-4xl font-medium italic text-ink">Mes photos</h2>
        <p className="mt-1 text-sm text-muted">
          Un album personnel pour retrouver les images qui comptent.
        </p>
      </div>

      <section className="flex flex-col justify-between gap-4 rounded-xl border border-line bg-paper p-5 sm:flex-row sm:items-center md:p-6">
        <div>
          <h3 className="font-display text-2xl font-medium italic text-ink">
            Ajouter à ma galerie
          </h3>
          <p className="mt-1 text-sm text-muted">
            Les photos sont automatiquement redimensionnées pour rester fluides dans le navigateur.
          </p>
        </div>
        <button
          type="button"
          disabled={busy}
          onClick={() => inputRef.current?.click()}
          className="inline-flex shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap rounded-lg bg-sage-soft px-4 py-2.5 text-sm font-semibold text-sage-dark transition-colors hover:bg-sage/20 disabled:opacity-50"
        >
          <Upload className="h-4 w-4" />
          {busy ? 'Importation…' : 'Choisir des photos'}
        </button>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple
          hidden
          onChange={handleFiles}
        />
      </section>

      <section className="space-y-4">
        <div>
          <h2 className="font-display text-3xl font-medium italic text-ink">Ma collection</h2>
          <p className="tabular-nums text-sm text-muted">
            {photos.length
              ? `${photos.length} photo${photos.length > 1 ? 's' : ''} dans ta galerie.`
              : 'Aucune photo pour le moment.'}
          </p>
        </div>

        {photos.length ? (
          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-4">
            {photos.map((p) => {
              const src = safeImgSrc(p.data);
              if (!src) return null;
              return (
                <figure
                  key={p.id}
                  className="flex flex-col overflow-hidden rounded-xl border border-line bg-paper p-2"
                >
                  <button
                    type="button"
                    onClick={() => setViewing(p)}
                    aria-label={`Agrandir ${p.name}`}
                    className="group relative aspect-[4/3] w-full cursor-zoom-in overflow-hidden rounded-lg bg-rose-soft"
                  >
                    <img
                      src={src}
                      alt={p.name}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  </button>
                  <figcaption className="mt-2 truncate px-1 text-xs font-medium text-ink" title={p.name}>
                    {p.name}
                  </figcaption>
                  <div className="mt-2 flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => onSendToStudio(p)}
                      className="flex-1 cursor-pointer whitespace-nowrap rounded-md bg-sage-soft px-2.5 py-1.5 text-xs font-semibold text-sage-dark transition-colors hover:bg-sage/20"
                    >
                      Atelier
                    </button>
                    <button
                      type="button"
                      onClick={() => setPendingDelete(p)}
                      className="cursor-pointer whitespace-nowrap rounded-md border border-line px-2.5 py-1.5 text-xs font-medium text-muted transition-colors hover:bg-danger-soft hover:text-danger"
                    >
                      Retirer
                    </button>
                  </div>
                </figure>
              );
            })}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-line bg-paper/60 px-6 py-10 text-center text-sm text-muted">
            Aucune photo pour le moment. Ajoute tes propres images pour commencer ton album.
          </div>
        )}
      </section>

      {/* Lightbox */}
      <Modal
        open={Boolean(viewing)}
        onClose={() => setViewing(null)}
        title={viewing?.name}
        eyebrow={viewing?.date}
        maxWidth="2xl"
      >
        {viewing && safeImgSrc(viewing.data) && (
          <div className="space-y-4">
            <img
              src={safeImgSrc(viewing.data)}
              alt={viewing.name}
              referrerPolicy="no-referrer"
              className="max-h-[68vh] w-full rounded-xl bg-linen object-contain"
            />
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setRenaming(viewing)}
                className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg bg-sage-soft px-3.5 py-2 text-xs font-semibold text-sage-dark hover:bg-sage/20"
              >
                <Pencil className="h-3.5 w-3.5" />
                Renommer
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = viewing;
                  setViewing(null);
                  onSendToStudio(target);
                }}
                className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg bg-sage-soft px-3.5 py-2 text-xs font-semibold text-sage-dark hover:bg-sage/20"
              >
                <Palette className="h-3.5 w-3.5" />
                Utiliser dans l’atelier
              </button>
              <button
                type="button"
                onClick={() => {
                  downloadDataUrl(
                    safeImgSrc(viewing.data),
                    `${sanitizeFilename(viewing.name)}.jpg`
                  );
                }}
                className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-line px-3.5 py-2 text-xs font-medium text-ink hover:bg-linen"
              >
                <Download className="h-3.5 w-3.5" />
                Télécharger
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = viewing;
                  setViewing(null);
                  setPendingDelete(target);
                }}
                className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg bg-danger-soft px-3.5 py-2 text-xs font-semibold text-danger hover:opacity-90"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Retirer
              </button>
            </div>
          </div>
        )}
      </Modal>

      <TextPromptModal
        open={Boolean(renaming)}
        title="Renommer la photo"
        label="Nouvelle légende"
        initialValue={renaming?.name ?? ''}
        submitLabel="Enregistrer"
        onCancel={() => setRenaming(null)}
        onSubmit={async (newName) => {
          if (!renaming) return;
          const id = renaming.id;
          setRenaming(null);
          await onRenamePhoto(id, newName);
          setViewing((prev) => (prev && prev.id === id ? { ...prev, name: newName } : prev));
          onToast('Légende mise à jour.');
        }}
      />

      <ConfirmModal
        open={Boolean(pendingDelete)}
        title="Retirer cette photo ?"
        message={
          pendingDelete
            ? `La photo « ${pendingDelete.name} » sera retirée de ta galerie.`
            : ''
        }
        confirmLabel="Retirer"
        destructive
        onCancel={() => setPendingDelete(null)}
        onConfirm={async () => {
          if (!pendingDelete) return;
          const id = pendingDelete.id;
          setPendingDelete(null);
          await onDeletePhoto(id);
          onToast('Photo retirée.');
        }}
      />
    </div>
  );
}
