import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Download,
  ImagePlus,
  Images,
  Pencil,
  Trash2,
  Type,
  Undo2,
} from 'lucide-react';
import { compressImage, downloadDataUrl, loadImage, safeImgSrc } from '../lib/storage';
import type { GalleryPhoto } from '../types';
import { ConfirmModal, Modal, TextPromptModal } from './Modal';

type CanvasElement =
  | {
      type: 'img';
      img: HTMLImageElement;
      x: number;
      y: number;
      w: number;
      h: number;
      aspect: number;
    }
  | {
      type: 'text';
      text: string;
      x: number;
      y: number;
      size: number;
      color: string;
    };

interface DragState {
  mode: 'move' | 'resize';
  dx: number;
  dy: number;
  startX: number;
  startY: number;
  origW: number;
  origH: number;
  origSize: number;
}

const CANVAS_W = 1100;
const CANVAS_H = 650;
const HANDLE_RADIUS = 14;

interface StudioPageProps {
  galleryPhotos: GalleryPhoto[];
  incomingPhoto: { seq: number; data: string } | null;
  onToast: (msg: string) => void;
}

export function StudioPage({
  galleryPhotos,
  incomingPhoto,
  onToast,
}: StudioPageProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const elementsRef = useRef<CanvasElement[]>([]);
  const undoStackRef = useRef<CanvasElement[][]>([]);
  const selectedRef = useRef<number>(-1);
  const dragRef = useRef<DragState | null>(null);
  const bgRef = useRef<string>('#fffdf9');
  const lastIncomingSeq = useRef<number>(0);

  const [bgColor, setBgColor] = useState('#fffdf9');
  const [undoCount, setUndoCount] = useState(0);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const [selectedType, setSelectedType] = useState<'img' | 'text' | null>(null);
  const [textColor, setTextColor] = useState('#5d6e54');

  const [galleryPickerOpen, setGalleryPickerOpen] = useState(false);
  const [addTextOpen, setAddTextOpen] = useState(false);
  const [editTextValue, setEditTextValue] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  const getElementBox = (ctx: CanvasRenderingContext2D, el: CanvasElement) => {
    if (el.type === 'img') {
      return { x: el.x, y: el.y, w: el.w, h: el.h };
    }
    ctx.font = `italic ${el.size}px "Cormorant Garamond", Georgia, serif`;
    const w = Math.max(40, ctx.measureText(el.text).width);
    const h = Math.max(24, el.size * 1.05);
    return { x: el.x, y: el.y - h * 0.85, w, h };
  };

  const syncSelectionUI = useCallback(() => {
    const idx = selectedRef.current;
    const el = idx >= 0 ? elementsRef.current[idx] : undefined;
    setSelectedIndex(el ? idx : -1);
    setSelectedType(el ? el.type : null);
    if (el && el.type === 'text') {
      setTextColor(el.color || '#5d6e54');
    }
  }, []);

  const drawCanvas = useCallback((forExport = false) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    ctx.fillStyle = bgRef.current;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    elementsRef.current.forEach((el, i) => {
      if (el.type === 'img') {
        ctx.drawImage(el.img, el.x, el.y, el.w, el.h);
      } else {
        ctx.fillStyle = el.color || '#485741';
        ctx.font = `italic ${el.size}px "Cormorant Garamond", Georgia, serif`;
        ctx.fillText(el.text, el.x, el.y);
      }

      if (!forExport && i === selectedRef.current) {
        const b = getElementBox(ctx, el);
        ctx.save();
        ctx.strokeStyle = '#a86c70';
        ctx.lineWidth = 3;
        ctx.setLineDash([8, 5]);
        ctx.strokeRect(b.x - 4, b.y - 4, b.w + 8, b.h + 8);
        ctx.setLineDash([]);

        // Poignée de redimensionnement
        ctx.fillStyle = '#a86c70';
        ctx.strokeStyle = '#fffdf9';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(b.x + b.w + 4, b.y + b.h + 4, HANDLE_RADIUS - 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    });
  }, []);

  const pushUndo = useCallback(() => {
    const snapshot = elementsRef.current.map((el) => ({ ...el }));
    undoStackRef.current.push(snapshot);
    if (undoStackRef.current.length > 15) undoStackRef.current.shift();
    setUndoCount(undoStackRef.current.length);
  }, []);

  useEffect(() => {
    drawCanvas();
  }, [drawCanvas]);

  const addImageFromSrc = useCallback(
    async (src: string) => {
      try {
        const img = await loadImage(src);
        pushUndo();
        const ratio = Math.min(340 / img.width, 280 / img.height, 1);
        const w = Math.max(60, img.width * ratio);
        const h = Math.max(60, img.height * ratio);
        const count = elementsRef.current.length;
        elementsRef.current.push({
          type: 'img',
          img,
          x: 40 + (count % 3) * 310,
          y: 40 + (count % 2) * 250,
          w,
          h,
          aspect: img.width / img.height,
        });
        selectedRef.current = elementsRef.current.length - 1;
        syncSelectionUI();
        drawCanvas();
      } catch {
        onToast('Impossible d’ajouter cette image.');
      }
    },
    [drawCanvas, onToast, pushUndo, syncSelectionUI]
  );

  // Receive photo sent from gallery
  useEffect(() => {
    if (!incomingPhoto || incomingPhoto.seq === lastIncomingSeq.current) return;
    lastIncomingSeq.current = incomingPhoto.seq;
    void addImageFromSrc(incomingPhoto.data);
  }, [addImageFromSrc, incomingPhoto]);

  const handleUploadFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []).filter((f) => f.type.startsWith('image/'));
    e.target.value = '';
    for (const f of files) {
      try {
        const src = await compressImage(f, 1200, 0.85);
        await addImageFromSrc(src);
      } catch {
        onToast('Impossible de lire une des images.');
      }
    }
  };

  const handleUndo = () => {
    const prev = undoStackRef.current.pop();
    if (!prev) return;
    elementsRef.current = prev;
    selectedRef.current = -1;
    setUndoCount(undoStackRef.current.length);
    syncSelectionUI();
    drawCanvas();
  };

  const handleMoveLayer = (dir: 1 | -1) => {
    const idx = selectedRef.current;
    if (idx < 0) return;
    const target = idx + dir;
    if (target < 0 || target >= elementsRef.current.length) return;
    pushUndo();
    const [item] = elementsRef.current.splice(idx, 1);
    elementsRef.current.splice(target, 0, item);
    selectedRef.current = target;
    syncSelectionUI();
    drawCanvas();
  };

  const handleDeleteSelected = () => {
    const idx = selectedRef.current;
    if (idx < 0) return;
    pushUndo();
    elementsRef.current.splice(idx, 1);
    selectedRef.current = -1;
    syncSelectionUI();
    drawCanvas();
  };

  const handleClear = () => {
    pushUndo();
    elementsRef.current = [];
    selectedRef.current = -1;
    syncSelectionUI();
    drawCanvas();
    onToast('Toile effacée.');
  };

  const handleDownload = () => {
    drawCanvas(true);
    const canvas = canvasRef.current;
    if (canvas) {
      downloadDataUrl(canvas.toDataURL('image/png'), 'ma-fresque.png');
      onToast('Fresque exportée en PNG.');
    }
    drawCanvas(false);
  };

  const getCanvasPos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) * canvas.width) / rect.width,
      y: ((e.clientY - rect.top) * canvas.height) / rect.height,
    };
  };

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const p = getCanvasPos(e);
    const currentIdx = selectedRef.current;

    // Resize handle check first
    if (currentIdx >= 0 && elementsRef.current[currentIdx]) {
      const el = elementsRef.current[currentIdx];
      const b = getElementBox(ctx, el);
      const hx = b.x + b.w + 4;
      const hy = b.y + b.h + 4;
      if (Math.hypot(p.x - hx, p.y - hy) <= HANDLE_RADIUS + 10) {
        pushUndo();
        dragRef.current = {
          mode: 'resize',
          dx: 0,
          dy: 0,
          startX: p.x,
          startY: p.y,
          origW: el.type === 'img' ? el.w : b.w,
          origH: el.type === 'img' ? el.h : b.h,
          origSize: el.type === 'text' ? el.size : 48,
        };
        canvas.setPointerCapture(e.pointerId);
        return;
      }
    }

    // Hit-test elements top-to-bottom
    let found = -1;
    for (let i = elementsRef.current.length - 1; i >= 0; i--) {
      const b = getElementBox(ctx, elementsRef.current[i]);
      if (
        p.x >= b.x - 6 &&
        p.x <= b.x + b.w + 6 &&
        p.y >= b.y - 6 &&
        p.y <= b.y + b.h + 6
      ) {
        found = i;
        break;
      }
    }

    selectedRef.current = found;
    if (found >= 0) {
      const el = elementsRef.current[found];
      pushUndo();
      dragRef.current = {
        mode: 'move',
        dx: p.x - el.x,
        dy: p.y - el.y,
        startX: p.x,
        startY: p.y,
        origW: 0,
        origH: 0,
        origSize: 48,
      };
      canvas.setPointerCapture(e.pointerId);
    }

    syncSelectionUI();
    drawCanvas();
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const drag = dragRef.current;
    const idx = selectedRef.current;
    if (!drag || idx < 0 || !elementsRef.current[idx]) return;

    const p = getCanvasPos(e);
    const el = elementsRef.current[idx];
    if (drag.mode === 'move') {
      el.x = p.x - drag.dx;
      el.y = p.y - drag.dy;
    } else if (el.type === 'img') {
      const newW = Math.max(45, drag.origW + (p.x - drag.startX));
      el.w = newW;
      el.h = newW / (el.aspect || 1);
    } else {
      const delta = p.x - drag.startX + (p.y - drag.startY) * 0.5;
      el.size = Math.max(18, Math.min(180, drag.origSize + delta * 0.35));
    }
    drawCanvas();
  };

  const stopDrag = () => {
    dragRef.current = null;
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold tracking-wide text-sage">L’atelier créatif</p>
        <h2 className="font-display mt-1 text-4xl font-medium italic text-ink">
          Mon atelier de fresques
        </h2>
        <p className="mt-1 text-sm text-muted">
          Compose une planche de souvenirs avec tes photos et tes mots.
        </p>
        <p className="mt-3 rounded-lg bg-sand px-4 py-3 text-xs leading-relaxed text-sand-ink">
          Tes photos restent sur ton appareil pendant la création. Elles ne sont envoyées nulle part.
        </p>
      </div>

      <section className="overflow-hidden rounded-xl border border-line bg-paper">
        {/* Barre d'outils principale */}
        <div className="flex flex-wrap items-center gap-2 border-b border-line bg-[#f6f2ea] p-3">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg bg-sage-soft px-3 py-2 text-xs font-semibold text-sage-dark hover:bg-sage/20"
          >
            <ImagePlus className="h-3.5 w-3.5" />
            Ajouter des photos
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            hidden
            onChange={handleUploadFiles}
          />

          <button
            type="button"
            onClick={() => {
              if (!galleryPhotos.length) {
                onToast('Ta galerie est encore vide.');
                return;
              }
              setGalleryPickerOpen(true);
            }}
            className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg bg-sage-soft px-3 py-2 text-xs font-semibold text-sage-dark hover:bg-sage/20"
          >
            <Images className="h-3.5 w-3.5" />
            Depuis ma galerie
          </button>

          <button
            type="button"
            onClick={() => setAddTextOpen(true)}
            className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg bg-sage-soft px-3 py-2 text-xs font-semibold text-sage-dark hover:bg-sage/20"
          >
            <Type className="h-3.5 w-3.5" />
            Ajouter un texte
          </button>

          <button
            type="button"
            disabled={undoCount === 0}
            onClick={handleUndo}
            className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-line bg-paper px-3 py-2 text-xs font-medium text-ink hover:bg-linen disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Undo2 className="h-3.5 w-3.5" />
            Annuler
          </button>

          <button
            type="button"
            onClick={() => {
              if (!elementsRef.current.length) return;
              setConfirmClear(true);
            }}
            className="cursor-pointer whitespace-nowrap rounded-lg border border-line bg-paper px-3 py-2 text-xs font-medium text-ink hover:bg-linen"
          >
            Effacer
          </button>

          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg bg-sage px-3.5 py-2 text-xs font-semibold text-white hover:bg-sage-dark"
          >
            <Download className="h-3.5 w-3.5" />
            Exporter PNG
          </button>

          <label className="ml-auto inline-flex items-center gap-2 text-xs font-medium text-muted">
            Fond
            <input
              type="color"
              value={bgColor}
              onChange={(e) => {
                setBgColor(e.target.value);
                bgRef.current = e.target.value;
                drawCanvas();
              }}
              className="h-7 w-8 cursor-pointer rounded border border-line bg-transparent p-0.5"
            />
          </label>
        </div>

        {/* Barre contextuelle de sélection */}
        <div className="flex min-h-[48px] flex-wrap items-center gap-2 border-b border-line bg-[#fbf9f5] px-3 py-2">
          {selectedIndex >= 0 ? (
            <>
              <button
                type="button"
                onClick={() => handleMoveLayer(1)}
                className="inline-flex cursor-pointer items-center gap-1 whitespace-nowrap rounded-md bg-sage-soft px-2.5 py-1.5 text-xs font-semibold text-sage-dark hover:bg-sage/20"
              >
                <ArrowUp className="h-3.5 w-3.5" />
                Mettre devant
              </button>
              <button
                type="button"
                onClick={() => handleMoveLayer(-1)}
                className="inline-flex cursor-pointer items-center gap-1 whitespace-nowrap rounded-md bg-sage-soft px-2.5 py-1.5 text-xs font-semibold text-sage-dark hover:bg-sage/20"
              >
                <ArrowDown className="h-3.5 w-3.5" />
                Mettre derrière
              </button>
              {selectedType === 'text' && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      const el = elementsRef.current[selectedRef.current];
                      if (el && el.type === 'text') setEditTextValue(el.text);
                    }}
                    className="inline-flex cursor-pointer items-center gap-1 whitespace-nowrap rounded-md bg-sage-soft px-2.5 py-1.5 text-xs font-semibold text-sage-dark hover:bg-sage/20"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Modifier le texte
                  </button>
                  <label className="inline-flex items-center gap-1.5 text-xs font-medium text-muted">
                    Couleur
                    <input
                      type="color"
                      value={textColor}
                      onChange={(e) => {
                        setTextColor(e.target.value);
                        const el = elementsRef.current[selectedRef.current];
                        if (el && el.type === 'text') {
                          el.color = e.target.value;
                          drawCanvas();
                        }
                      }}
                      className="h-6 w-7 cursor-pointer rounded border border-line bg-transparent p-0.5"
                    />
                  </label>
                </>
              )}
              <button
                type="button"
                onClick={handleDeleteSelected}
                className="inline-flex cursor-pointer items-center gap-1 whitespace-nowrap rounded-md bg-danger-soft px-2.5 py-1.5 text-xs font-semibold text-danger hover:opacity-90"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Supprimer
              </button>
            </>
          ) : (
            <span className="text-xs text-muted">
              Sélectionne un élément sur la toile pour le déplacer, le redimensionner ou le réorganiser.
            </span>
          )}
        </div>

        {/* Toile */}
        <div className="bg-white">
          <canvas
            ref={canvasRef}
            width={CANVAS_W}
            height={CANVAS_H}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={stopDrag}
            onPointerCancel={stopDrag}
            className="block h-auto w-full touch-none select-none"
          />
        </div>
      </section>

      <p className="text-xs text-muted">
        Astuce : clique ou touche un élément pour le sélectionner, fais-le glisser pour le déplacer, et tire le petit rond en bas à droite pour le redimensionner.
      </p>

      {/* Sélecteur depuis la galerie */}
      <Modal
        open={galleryPickerOpen}
        onClose={() => setGalleryPickerOpen(false)}
        title="Choisir une photo de ma galerie"
        maxWidth="2xl"
      >
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
          {galleryPhotos.map((p) => {
            const src = safeImgSrc(p.data);
            if (!src) return null;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  setGalleryPickerOpen(false);
                  void addImageFromSrc(src);
                }}
                className="cursor-pointer overflow-hidden rounded-xl border border-line bg-white p-1.5 text-left transition-colors hover:border-sage"
              >
                <img
                  src={src}
                  alt={p.name}
                  referrerPolicy="no-referrer"
                  className="aspect-[4/3] w-full rounded-lg object-cover"
                />
                <p className="mt-1.5 truncate px-0.5 text-xs font-medium text-ink">
                  {p.name}
                </p>
              </button>
            );
          })}
        </div>
      </Modal>

      {/* Ajout de texte */}
      <TextPromptModal
        open={addTextOpen}
        title="Ajouter un texte"
        label="Texte à afficher sur la fresque"
        placeholder="Un mot, une date, un souvenir..."
        submitLabel="Ajouter"
        onCancel={() => setAddTextOpen(false)}
        onSubmit={(text) => {
          setAddTextOpen(false);
          pushUndo();
          const count = elementsRef.current.length;
          elementsRef.current.push({
            type: 'text',
            text,
            x: 70,
            y: 120 + (count % 6) * 70,
            size: 52,
            color: '#5d6e54',
          });
          selectedRef.current = elementsRef.current.length - 1;
          syncSelectionUI();
          drawCanvas();
        }}
      />

      {/* Modification de texte */}
      <TextPromptModal
        open={editTextValue !== null}
        title="Modifier le texte"
        label="Nouveau texte"
        initialValue={editTextValue ?? ''}
        submitLabel="Mettre à jour"
        onCancel={() => setEditTextValue(null)}
        onSubmit={(next) => {
          setEditTextValue(null);
          const el = elementsRef.current[selectedRef.current];
          if (el && el.type === 'text') {
            pushUndo();
            el.text = next;
            drawCanvas();
          }
        }}
      />

      <ConfirmModal
        open={confirmClear}
        title="Effacer la fresque en cours ?"
        message="Tous les éléments seront retirés de la toile (tu pourras toujours cliquer sur Annuler)."
        confirmLabel="Effacer"
        destructive
        onCancel={() => setConfirmClear(false)}
        onConfirm={() => {
          setConfirmClear(false);
          handleClear();
        }}
      />
    </div>
  );
}
