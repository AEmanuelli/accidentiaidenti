import { useRef, useState } from 'react';
import { Download, Palette, Pencil, Trash2, Upload } from 'lucide-react';
import { LIMITS } from '../lib/firebaseConstants';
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
          let data = await compressImage(f, 960, 0.72);
          if (data.length > LIMITS.GALLERY_PHOTO_MAX) {
            data = await compressImage(f, 720, 0.6);
          }
          if (data.length > LIMITS.GALLERY_PHOTO_MAX) {
            onToast(`«${f.name}» è troppo pesante pe’ ’o cloud.`);
            continue;
          }
          const cleanName = f.name.replace(/\.[^.]+$/, '') || f.name;
          added.push({
            id: Date.now() + Math.floor(Math.random() * 100_000),
            name: cleanName,
            data,
            date: new Date().toLocaleDateString('it-IT'),
          });
        } catch {
          // Skip unreadable image file
        }
      }
      if (added.length && (await onAddPhotos(added))) {
        onToast(`${added.length} fot${added.length === 1 ? 'a' : 'e'} mis${added.length === 1 ? 'a' : 'e'}, che bellezza!`);
      } else if (!added.length) {
        onToast('Nisciuna fota è trasuta, mammà!');
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs font-semibold tracking-wide text-sage">’E ricorde in fota</p>
        <h2 className="font-display mt-1 text-4xl font-medium italic text-ink">’E fote mie</h2>
        <p className="mt-1 text-sm text-muted">
          N’album tutto mio pe’ guardà ’e facce belle e ’e mumente d’oro.
        </p>
      </div>

      <section className="flex flex-col justify-between gap-4 rounded-xl border border-line bg-paper p-5 sm:flex-row sm:items-center md:p-6">
        <div>
          <h3 className="font-display text-2xl font-medium italic text-ink">
            Miette fote nove
          </h3>
          <p className="mt-1 text-sm text-muted">
            ’E fote se fanne cchiù leggere da sole accussì ’o telefono corre liscio.
          </p>
        </div>
        <button
          type="button"
          disabled={busy}
          onClick={() => inputRef.current?.click()}
          className="inline-flex shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap rounded-lg bg-sage-soft px-4 py-2.5 text-sm font-semibold text-sage-dark transition-colors hover:bg-sage/20 disabled:opacity-50"
        >
          <Upload className="h-4 w-4" />
          {busy ? 'Caricanno…' : 'Piglia ’e fote'}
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
          <h2 className="font-display text-3xl font-medium italic text-ink">’A raccolta mia</h2>
          <p className="tabular-nums text-sm text-muted">
            {photos.length
              ? `${photos.length} fot${photos.length === 1 ? 'a' : 'e'} dinto a sta galleria.`
              : 'Ancora nisciuna fota.'}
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
                    aria-label={`Allarga ${p.name}`}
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
                      Laboratorio
                    </button>
                    <button
                      type="button"
                      onClick={() => setPendingDelete(p)}
                      className="cursor-pointer whitespace-nowrap rounded-md border border-line px-2.5 py-1.5 text-xs font-medium text-muted transition-colors hover:bg-danger-soft hover:text-danger"
                    >
                      Leva
                    </button>
                  </div>
                </figure>
              );
            })}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-line bg-paper/60 px-6 py-10 text-center text-sm text-muted">
            Ancora nisciuna fota. Miettice ’a primma pe’ accumincià ’o libbro!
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
                Cagna nomme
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
                Miette ’o laboratorio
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
                Scarica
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
                Leva
              </button>
            </div>
          </div>
        )}
      </Modal>

      <TextPromptModal
        open={Boolean(renaming)}
        title="Cagna ’o nomme"
        label="Scritte nove"
        initialValue={renaming?.name ?? ''}
        submitLabel="Stipa"
        onCancel={() => setRenaming(null)}
        onSubmit={async (newName) => {
          if (!renaming) return;
          const id = renaming.id;
          setRenaming(null);
          await onRenamePhoto(id, newName);
          setViewing((prev) => (prev && prev.id === id ? { ...prev, name: newName } : prev));
          onToast('Nomme cagnato!');
        }}
      />

      <ConfirmModal
        open={Boolean(pendingDelete)}
        title="Vuò levà sta fota?"
        message={
          pendingDelete
            ? `’A fota «${pendingDelete.name}» se ne va d’ ’a galleria.`
            : ''
        }
        confirmLabel="Leva"
        destructive
        onCancel={() => setPendingDelete(null)}
        onConfirm={async () => {
          if (!pendingDelete) return;
          const id = pendingDelete.id;
          setPendingDelete(null);
          await onDeletePhoto(id);
          onToast('Fota levata.');
        }}
      />
    </div>
  );
}
