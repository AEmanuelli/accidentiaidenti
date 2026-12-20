import { useMemo, useRef, useState } from 'react';
import { ChefHat, Copy, Plus, RotateCcw, Search, X } from 'lucide-react';
import { LIMITS } from '../lib/firebaseConstants';
import {
  formatFactor,
  formatScaledIngredientLine,
  formatScaledQty,
  parseIngredients,
} from '../lib/recipeScale';
import { compressImage, parseFrNum, safeImgSrc } from '../lib/storage';
import { RECIPE_CATEGORIES, type Recipe } from '../types';
import { ConfirmModal, Modal } from './Modal';

interface KitchenPageProps {
  recipes: Recipe[];
  onSaveRecipe: (recipe: Recipe, isEdit: boolean) => Promise<boolean>;
  onDeleteRecipe: (id: number) => Promise<void>;
  onToast: (msg: string) => void;
}

export function KitchenPage({
  recipes,
  onSaveRecipe,
  onDeleteRecipe,
  onToast,
}: KitchenPageProps) {
  const [editingId, setEditingId] = useState<number | null>(null);
  const [name, setName] = useState('');
  const [category, setCategory] = useState<string>('Antipasto');
  const [servings, setServings] = useState('4');
  const [ingredients, setIngredients] = useState('');
  const [steps, setSteps] = useState('');
  const [tip, setTip] = useState('');
  const [removePhoto, setRemovePhoto] = useState(false);
  const [existingPhoto, setExistingPhoto] = useState('');
  const photoInputRef = useRef<HTMLInputElement>(null);

  // Filters
  const [catFilter, setCatFilter] = useState('');
  const [search, setSearch] = useState('');

  // Converter
  const [calcMode, setCalcMode] = useState<'ingredient' | 'servings'>('ingredient');
  const [cQty, setCQty] = useState('200');
  const [cUnit, setCUnit] = useState('g');
  const [cFrom, setCFrom] = useState('4');
  const [cTo, setCTo] = useState('6');
  const [convertMessage, setConvertMessage] = useState<string | null>(null);

  // Ingredient scaler (calculator card)
  const [calcRecipeId, setCalcRecipeId] = useState<string>('');
  const [calcRefIdx, setCalcRefIdx] = useState<number>(0);
  const [calcHaveQty, setCalcHaveQty] = useState<string>('');
  const [showCalcAddIng, setShowCalcAddIng] = useState(false);
  const [calcNewIng, setCalcNewIng] = useState('');
  // Manual quick mode inside ingredient tab
  const [mReq, setMReq] = useState('250');
  const [mUnit, setMUnit] = useState('g');
  const [mHave, setMHave] = useState('100');
  const [mOther, setMOther] = useState('400');
  const [mOtherUnit, setMOtherUnit] = useState('g');

  // Modals
  const [viewingRecipe, setViewingRecipe] = useState<Recipe | null>(null);
  const [modalRefIdx, setModalRefIdx] = useState<number>(0);
  const [modalHaveQty, setModalHaveQty] = useState<string>('');
  const [showModalAddIng, setShowModalAddIng] = useState(false);
  const [modalNewIng, setModalNewIng] = useState('');
  const [pendingDelete, setPendingDelete] = useState<Recipe | null>(null);

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setCategory('Antipasto');
    setServings('4');
    setIngredients('');
    setSteps('');
    setTip('');
    setRemovePhoto(false);
    setExistingPhoto('');
    if (photoInputRef.current) photoInputRef.current.value = '';
  };

  const startEdit = (r: Recipe) => {
    setViewingRecipe(null);
    setEditingId(r.id);
    setName(r.name);
    setCategory(r.category || 'Primmo / Seconno');
    setServings(String(r.servings || 4));
    setIngredients(r.ingredients || '');
    setSteps(r.steps || '');
    setTip(r.tip || '');
    setExistingPhoto(safeImgSrc(r.photo));
    setRemovePhoto(false);
    if (photoInputRef.current) photoInputRef.current.value = '';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      onToast('Mett’ nu nomme a sta ricetta, ja’!');
      return;
    }

    let photo = removePhoto ? '' : existingPhoto;
    const file = photoInputRef.current?.files?.[0];
    if (file) {
      try {
        let compressed = await compressImage(file, 800, 0.72);
        if (compressed.length > LIMITS.RECIPE_PHOTO_MAX) {
          compressed = await compressImage(file, 640, 0.58);
        }
        photo = compressed.length <= LIMITS.RECIPE_PHOTO_MAX ? compressed : '';
        if (!photo) {
          onToast('’A fota era troppo pesante pe’ ’o cloud.');
          return;
        }
      } catch {
        onToast('Nun aggio potuto leggere ’a fota!');
        return;
      }
    }

    const entry: Recipe = {
      id: editingId ?? Date.now(),
      name: trimmed,
      category,
      servings: Math.max(1, parseInt(servings, 10) || 1),
      ingredients: ingredients.trim(),
      steps: steps.trim(),
      tip: tip.trim(),
      photo,
    };

    const ok = await onSaveRecipe(entry, editingId !== null);
    if (ok) {
      onToast(editingId !== null ? 'Ricetta aggiustata, che bontà!' : 'Ricetta stipata, uè che profumo!');
      resetForm();
    }
  };

  const handleConvert = (e: React.FormEvent) => {
    e.preventDefault();
    const q = parseFrNum(cQty);
    const from = parseFrNum(cFrom);
    const to = parseFrNum(cTo);
    if (!Number.isFinite(q) || !(from > 0) || !(to > 0)) {
      onToast('Mett’ nummere buone, nun fà ’o scemo!');
      return;
    }
    const val = (q * to) / from;
    const formatted = Number(val.toFixed(2)).toLocaleString('it-IT');
    setConvertMessage(
      `Ce vò: ${formatted} ${cUnit} (pe’ ${to.toLocaleString('it-IT')} person${to === 1 ? 'a' : 'e'}).`
    );
  };

  const calcRecipe = useMemo(
    () => recipes.find((r) => String(r.id) === calcRecipeId) ?? null,
    [recipes, calcRecipeId]
  );

  const calcParsedIngredients = useMemo(
    () => (calcRecipe ? parseIngredients(calcRecipe.ingredients) : []),
    [calcRecipe]
  );

  const calcQuantified = useMemo(
    () => calcParsedIngredients.filter((item) => item.hasQty),
    [calcParsedIngredients]
  );

  const calcRefItem = useMemo(
    () => calcQuantified.find((item) => item.index === calcRefIdx) ?? calcQuantified[0] ?? null,
    [calcQuantified, calcRefIdx]
  );

  const calcFactor = useMemo(() => {
    if (!calcRefItem || !calcHaveQty.trim()) return 1;
    const have = parseFrNum(calcHaveQty);
    if (!Number.isFinite(have) || have <= 0 || calcRefItem.qty <= 0) return 1;
    return have / calcRefItem.qty;
  }, [calcRefItem, calcHaveQty]);

  const manualScale = useMemo(() => {
    const req = parseFrNum(mReq);
    const have = parseFrNum(mHave);
    const other = parseFrNum(mOther);
    if (!Number.isFinite(req) || req <= 0 || !Number.isFinite(have) || have <= 0) {
      return null;
    }
    const factor = have / req;
    const result = Number.isFinite(other) && other >= 0 ? other * factor : null;
    return { factor, result };
  }, [mReq, mHave, mOther]);

  const modalParsedIngredients = useMemo(
    () => (viewingRecipe ? parseIngredients(viewingRecipe.ingredients) : []),
    [viewingRecipe]
  );

  const modalQuantified = useMemo(
    () => modalParsedIngredients.filter((item) => item.hasQty),
    [modalParsedIngredients]
  );

  const modalRefItem = useMemo(
    () => modalQuantified.find((item) => item.index === modalRefIdx) ?? modalQuantified[0] ?? null,
    [modalQuantified, modalRefIdx]
  );

  const modalFactor = useMemo(() => {
    if (!modalRefItem || !modalHaveQty.trim()) return 1;
    const have = parseFrNum(modalHaveQty);
    if (!Number.isFinite(have) || have <= 0 || modalRefItem.qty <= 0) return 1;
    return have / modalRefItem.qty;
  }, [modalRefItem, modalHaveQty]);

  const openRecipeModal = (r: Recipe) => {
    const parsed = parseIngredients(r.ingredients).filter((item) => item.hasQty);
    setModalRefIdx(parsed[0]?.index ?? 0);
    setModalHaveQty('');
    setShowModalAddIng(false);
    setModalNewIng('');
    setViewingRecipe(r);
  };

  const handleAppendIngredient = async (
    target: Recipe,
    rawLine: string,
    onDone: () => void
  ) => {
    const line = rawLine.trim();
    if (!line) {
      onToast('Scrive primma l’ingrediente!');
      return;
    }
    const updatedIngredients = target.ingredients.trim()
      ? `${target.ingredients.trim()}\n${line}`
      : line;
    const updated: Recipe = {
      ...target,
      ingredients: updatedIngredients,
    };
    const ok = await onSaveRecipe(updated, true);
    if (ok) {
      setViewingRecipe((prev) => (prev && prev.id === target.id ? updated : prev));
      onDone();
      onToast('Ingrediente aggiunto e salvato!');
    }
  };

  const copyScaledIngredients = async (
    items: ReturnType<typeof parseIngredients>,
    factor: number
  ) => {
    const text = items.map((item) => formatScaledIngredientLine(item, factor)).join('\n');
    try {
      await navigator.clipboard.writeText(text);
      onToast('Dosi copiate, bell’e buono!');
    } catch {
      onToast('Nun aggio potuto copià ’e dosi.');
    }
  };

  const filtered = recipes.filter((r) => {
    if (catFilter && r.category !== catFilter) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return `${r.name} ${r.category} ${r.ingredients} ${r.steps}`.toLowerCase().includes(q);
  });

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs font-semibold tracking-wide text-sage">’O libbro d’ ’e bontà</p>
        <h2 className="font-display mt-1 text-4xl font-medium italic text-ink">’A cucina mia</h2>
        <p className="mt-1 text-sm text-muted">
          ’E ricette d’ ’a nonna, ’o ragù ca pippèa e tutti ’e segreti tuoje.
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.1fr_0.9fr]">
        {/* Modulo ricetta */}
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-xl border border-line bg-paper p-5 md:p-6"
        >
          <h3 className="font-display text-2xl font-medium italic text-ink">
            {editingId !== null ? 'Aggiusta ’a ricetta' : 'Scrive na ricetta'}
          </h3>

          <div>
            <label htmlFor="rName" className="mb-1.5 block text-xs font-semibold text-muted">
              Comme se chiamma?
            </label>
            <input
              id="rName"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Es. Pasta e patate d’ ’a nonna"
              className="w-full rounded-lg border border-line bg-white px-3.5 py-2.5 text-sm text-ink outline-none focus:border-sage"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="rCategory" className="mb-1.5 block text-xs font-semibold text-muted">
                Che piatto è?
              </label>
              <select
                id="rCategory"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-lg border border-line bg-white px-3.5 py-2.5 text-sm text-ink outline-none focus:border-sage"
              >
                {RECIPE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="rServings" className="mb-1.5 block text-xs font-semibold text-muted">
                Pe’ quanta gente?
              </label>
              <input
                id="rServings"
                type="number"
                min={1}
                value={servings}
                onChange={(e) => setServings(e.target.value)}
                className="tabular-nums w-full rounded-lg border border-line bg-white px-3.5 py-2.5 text-sm text-ink outline-none focus:border-sage"
              />
            </div>
          </div>

          <div>
            <label htmlFor="rIngredients" className="mb-1.5 block text-xs font-semibold text-muted">
              Che ce vò (ingredienti)
            </label>
            <textarea
              id="rIngredients"
              rows={4}
              value={ingredients}
              onChange={(e) => setIngredients(e.target.value)}
              placeholder={'400 g ’e pasta\n300 g ’e patane\nna scorza ’e parmigiano'}
              className="w-full resize-y rounded-lg border border-line bg-white px-3.5 py-2.5 text-sm text-ink outline-none focus:border-sage"
            />
          </div>

          <div>
            <label htmlFor="rSteps" className="mb-1.5 block text-xs font-semibold text-muted">
              Comme se fà
            </label>
            <textarea
              id="rSteps"
              rows={4}
              value={steps}
              onChange={(e) => setSteps(e.target.value)}
              placeholder="Conta tutto passo pe’ passo, cu calma..."
              className="w-full resize-y rounded-lg border border-line bg-white px-3.5 py-2.5 text-sm text-ink outline-none focus:border-sage"
            />
          </div>

          <div>
            <label htmlFor="rTip" className="mb-1.5 block text-xs font-semibold text-muted">
              ’O segreto tuo
            </label>
            <input
              id="rTip"
              type="text"
              value={tip}
              onChange={(e) => setTip(e.target.value)}
              placeholder="Nu pizzico ’e passione e vasenicola..."
              className="w-full rounded-lg border border-line bg-white px-3.5 py-2.5 text-sm text-ink outline-none focus:border-sage"
            />
          </div>

          <div>
            <label htmlFor="rPhoto" className="mb-1.5 block text-xs font-semibold text-muted">
              Fota (si tiene ’a voglia)
            </label>
            <input
              ref={photoInputRef}
              id="rPhoto"
              type="file"
              accept="image/*"
              className="w-full cursor-pointer rounded-lg border border-line bg-white px-3 py-2 text-sm text-muted file:mr-3 file:cursor-pointer file:rounded-md file:border-0 file:bg-sage-soft file:px-3 file:py-1 file:text-xs file:font-semibold file:text-sage-dark"
            />
            {existingPhoto && (
              <label className="mt-2 inline-flex cursor-pointer items-center gap-2 text-xs text-muted">
                <input
                  type="checkbox"
                  checked={removePhoto}
                  onChange={(e) => setRemovePhoto(e.target.checked)}
                />
                Leva ’a fota ca sta mò
              </label>
            )}
          </div>

          <div className="flex flex-wrap gap-2.5 pt-1">
            <button
              type="submit"
              className="cursor-pointer whitespace-nowrap rounded-lg bg-sage px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-sage-dark"
            >
              {editingId !== null ? 'Aggiorna' : 'Salva ’a ricetta'}
            </button>
            {editingId !== null && (
              <button
                type="button"
                onClick={resetForm}
                className="cursor-pointer whitespace-nowrap rounded-lg border border-line px-4 py-2.5 text-sm font-medium text-ink transition-colors hover:bg-linen"
              >
                Lassa perdere
              </button>
            )}
          </div>
        </form>

        {/* Convertitore & adattatore dosi */}
        <div className="h-fit space-y-4 rounded-xl border border-line bg-paper p-5 md:p-6">
          <div>
            <h3 className="font-display text-2xl font-medium italic text-ink">
              Adatta ’e dosi a chello ca tiene
            </h3>
            <p className="mt-1 text-sm text-muted">
              Si tiene meno (o cchiù) ’e n’ingrediente, ’o cunto aggiusta tutto ’o riesto da sulo.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Tipo ’e cunto"
            className="inline-flex w-full rounded-lg border border-line bg-linen/60 p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={calcMode === 'ingredient'}
              onClick={() => setCalcMode('ingredient')}
              className={`flex-1 cursor-pointer rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                calcMode === 'ingredient'
                  ? 'bg-paper text-sage-dark shadow-xs'
                  : 'text-muted hover:text-ink'
              }`}
            >
              Pe’ ingrediente
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={calcMode === 'servings'}
              onClick={() => setCalcMode('servings')}
              className={`flex-1 cursor-pointer rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                calcMode === 'servings'
                  ? 'bg-paper text-sage-dark shadow-xs'
                  : 'text-muted hover:text-ink'
              }`}
            >
              Pe’ persone
            </button>
          </div>

          {calcMode === 'ingredient' ? (
            <div className="space-y-3.5">
              <div>
                <label
                  htmlFor="calcRecipe"
                  className="mb-1.5 block text-xs font-semibold text-muted"
                >
                  Sceglie na ricetta (o fà nu cunto veloce)
                </label>
                <select
                  id="calcRecipe"
                  value={calcRecipeId}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    setCalcRecipeId(nextId);
                    const nextRecipe = recipes.find((r) => String(r.id) === nextId);
                    const firstQty = nextRecipe
                      ? parseIngredients(nextRecipe.ingredients).find((item) => item.hasQty)
                      : null;
                    setCalcRefIdx(firstQty?.index ?? 0);
                    setCalcHaveQty('');
                  }}
                  className="w-full rounded-lg border border-line bg-white px-3.5 py-2.5 text-sm text-ink outline-none focus:border-sage"
                >
                  <option value="">Cunto veloce a mano</option>
                  {recipes.map((r) => (
                    <option key={r.id} value={String(r.id)}>
                      {r.name}
                    </option>
                  ))}
                </select>
              </div>

              {calcRecipe ? (
                calcQuantified.length > 0 && calcRefItem ? (
                  <div className="space-y-3.5">
                    <div>
                      <label
                        htmlFor="calcRefIng"
                        className="mb-1.5 block text-xs font-semibold text-muted"
                      >
                        ’O fatto: ’a ricetta chiede…
                      </label>
                      <select
                        id="calcRefIng"
                        value={calcRefItem.index}
                        onChange={(e) => {
                          setCalcRefIdx(Number(e.target.value));
                          setCalcHaveQty('');
                        }}
                        className="w-full rounded-lg border border-line bg-white px-3.5 py-2.5 text-sm text-ink outline-none focus:border-sage"
                      >
                        {calcQuantified.map((item) => (
                          <option key={item.index} value={item.index}>
                            {item.originalPrefix} — {item.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex flex-wrap items-end gap-2.5">
                      <div className="min-w-[140px] flex-1">
                        <label
                          htmlFor="calcHave"
                          className="mb-1.5 block text-xs font-semibold text-muted"
                        >
                          Ma io tengo sulamente
                          {calcRefItem.unit ? ` (${calcRefItem.unit})` : ''}
                        </label>
                        <input
                          id="calcHave"
                          type="text"
                          inputMode="decimal"
                          value={calcHaveQty}
                          onChange={(e) => setCalcHaveQty(e.target.value)}
                          placeholder={formatScaledQty(calcRefItem.qty)}
                          className="tabular-nums w-full rounded-lg border border-line bg-white px-3.5 py-2.5 text-sm text-ink outline-none focus:border-sage"
                        />
                      </div>
                      {calcHaveQty.trim() && Math.abs(calcFactor - 1) > 0.001 && (
                        <button
                          type="button"
                          onClick={() => setCalcHaveQty('')}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-line px-3 py-2.5 text-xs font-medium text-ink hover:bg-linen"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          Originale
                        </button>
                      )}
                    </div>

                    <div className="space-y-2 rounded-lg border border-line/80 bg-linen/45 p-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="tabular-nums text-xs font-semibold text-sage-dark">
                          {Math.abs(calcFactor - 1) > 0.001
                            ? `Proporzione ${formatFactor(calcFactor)} · pe’ ~${formatScaledQty(calcRecipe.servings * calcFactor)} persone`
                            : `Dosi originali · pe’ ${calcRecipe.servings} persone`}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            copyScaledIngredients(calcParsedIngredients, calcFactor)
                          }
                          className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-sage-dark hover:underline"
                        >
                          <Copy className="h-3.5 w-3.5" />
                          Copia
                        </button>
                      </div>
                      <ul className="max-h-60 space-y-1.5 overflow-y-auto pr-1 text-xs leading-relaxed text-ink">
                        {calcParsedIngredients.map((item) => {
                          const scaled = Math.abs(calcFactor - 1) > 0.001 && item.hasQty;
                          return (
                            <li key={item.index} className="flex items-baseline gap-1.5">
                              {item.hasQty ? (
                                <>
                                  <span
                                    className={`tabular-nums shrink-0 ${
                                      scaled
                                        ? 'font-semibold text-sage-dark'
                                        : 'font-medium text-ink'
                                    }`}
                                  >
                                    {formatScaledQty(item.qty * calcFactor)}
                                    {item.unit ? ` ${item.unit}` : ''}
                                  </span>
                                  <span>
                                    {item.rest}
                                    {scaled && (
                                      <span className="tabular-nums ml-1.5 text-[11px] text-muted">
                                        (primma {item.originalPrefix})
                                      </span>
                                    )}
                                  </span>
                                </>
                              ) : (
                                <span className="text-muted">{item.raw}</span>
                              )}
                            </li>
                          );
                        })}
                      </ul>
                    </div>

                    {/* Quick + button to add an ingredient under the scaler */}
                    <div className="pt-0.5">
                      {showCalcAddIng ? (
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            void handleAppendIngredient(calcRecipe, calcNewIng, () => {
                              setCalcNewIng('');
                              setShowCalcAddIng(false);
                            });
                          }}
                          className="flex items-center gap-2"
                        >
                          <input
                            type="text"
                            value={calcNewIng}
                            onChange={(e) => setCalcNewIng(e.target.value)}
                            placeholder="Es. 50 g ’e parmigiano"
                            autoFocus
                            className="min-w-0 flex-1 rounded-lg border border-line bg-white px-3 py-2 text-xs text-ink outline-none focus:border-sage"
                          />
                          <button
                            type="submit"
                            className="shrink-0 cursor-pointer rounded-lg bg-sage px-3 py-2 text-xs font-semibold text-white hover:bg-sage-dark"
                          >
                            Miette
                          </button>
                          <button
                            type="button"
                            aria-label="Chiude"
                            onClick={() => {
                              setShowCalcAddIng(false);
                              setCalcNewIng('');
                            }}
                            className="shrink-0 cursor-pointer rounded-lg border border-line p-2 text-muted hover:bg-linen hover:text-ink"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </form>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setShowCalcAddIng(true)}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-dashed border-sage/50 bg-paper px-3 py-1.5 text-xs font-semibold text-sage-dark transition-colors hover:bg-sage-soft"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          Aggiugne ingrediente
                        </button>
                      )}
                    </div>
                  </div>
                ) : (
                  <p className="rounded-lg bg-sand px-4 py-3 text-xs text-sand-ink">
                    Sta ricetta nun tene quantità cu ’e nummere all’inizio d’ ’e righe.
                  </p>
                )
              ) : (
                <div className="space-y-3.5">
                  <div className="grid grid-cols-[1fr_92px] gap-2.5">
                    <div>
                      <label htmlFor="mReq" className="mb-1.5 block text-xs font-semibold text-muted">
                        ’A ricetta chiede
                      </label>
                      <input
                        id="mReq"
                        type="text"
                        inputMode="decimal"
                        value={mReq}
                        onChange={(e) => setMReq(e.target.value)}
                        className="tabular-nums w-full rounded-lg border border-line bg-white px-3.5 py-2.5 text-sm text-ink outline-none focus:border-sage"
                      />
                    </div>
                    <div>
                      <label htmlFor="mUnit" className="mb-1.5 block text-xs font-semibold text-muted">
                        Unità
                      </label>
                      <select
                        id="mUnit"
                        value={mUnit}
                        onChange={(e) => setMUnit(e.target.value)}
                        className="w-full rounded-lg border border-line bg-white px-2.5 py-2.5 text-sm text-ink outline-none focus:border-sage"
                      >
                        {['g', 'kg', 'ml', 'cl', 'l', 'pz'].map((u) => (
                          <option key={u} value={u}>{u}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label htmlFor="mHave" className="mb-1.5 block text-xs font-semibold text-muted">
                      Io tengo sulamente ({mUnit})
                    </label>
                    <input
                      id="mHave"
                      type="text"
                      inputMode="decimal"
                      value={mHave}
                      onChange={(e) => setMHave(e.target.value)}
                      className="tabular-nums w-full rounded-lg border border-line bg-white px-3.5 py-2.5 text-sm text-ink outline-none focus:border-sage"
                    />
                  </div>

                  <div className="grid grid-cols-[1fr_92px] gap-2.5">
                    <div>
                      <label htmlFor="mOther" className="mb-1.5 block text-xs font-semibold text-muted">
                        N’ato ingrediente chiede
                      </label>
                      <input
                        id="mOther"
                        type="text"
                        inputMode="decimal"
                        value={mOther}
                        onChange={(e) => setMOther(e.target.value)}
                        className="tabular-nums w-full rounded-lg border border-line bg-white px-3.5 py-2.5 text-sm text-ink outline-none focus:border-sage"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="mOtherUnit"
                        className="mb-1.5 block text-xs font-semibold text-muted"
                      >
                        Unità
                      </label>
                      <select
                        id="mOtherUnit"
                        value={mOtherUnit}
                        onChange={(e) => setMOtherUnit(e.target.value)}
                        className="w-full rounded-lg border border-line bg-white px-2.5 py-2.5 text-sm text-ink outline-none focus:border-sage"
                      >
                        {['g', 'kg', 'ml', 'cl', 'l', 'pz'].map((u) => (
                          <option key={u} value={u}>{u}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {manualScale ? (
                    <div className="tabular-nums rounded-lg bg-sage-soft px-4 py-3 text-sm font-medium text-sage-dark">
                      <span>Moltiplica tutto pe’ <strong>{formatFactor(manualScale.factor)}</strong></span>
                      {manualScale.result !== null && (
                        <>
                          {' · '}
                          <span>
                            Ce vò <strong>{formatScaledQty(manualScale.result)} {mOtherUnit}</strong>
                          </span>
                        </>
                      )}
                    </div>
                  ) : (
                    <p className="rounded-lg bg-sand px-4 py-3 text-xs text-sand-ink">
                      Mett’ nummere maggiure ’e zero pe’ vedè ’a proporzione.
                    </p>
                  )}
                </div>
              )}
            </div>
          ) : (
            <>
              <form onSubmit={handleConvert} className="space-y-3.5">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="cQty" className="mb-1.5 block text-xs font-semibold text-muted">
                      Quanta robba
                    </label>
                    <input
                      id="cQty"
                      type="text"
                      inputMode="decimal"
                      value={cQty}
                      onChange={(e) => setCQty(e.target.value)}
                      className="tabular-nums w-full rounded-lg border border-line bg-white px-3.5 py-2.5 text-sm text-ink outline-none focus:border-sage"
                    />
                  </div>
                  <div>
                    <label htmlFor="cUnit" className="mb-1.5 block text-xs font-semibold text-muted">
                      Unità
                    </label>
                    <select
                      id="cUnit"
                      value={cUnit}
                      onChange={(e) => setCUnit(e.target.value)}
                      className="w-full rounded-lg border border-line bg-white px-3.5 py-2.5 text-sm text-ink outline-none focus:border-sage"
                    >
                      {['g', 'kg', 'ml', 'cl', 'l', 'cucchiaio', 'cucchiaino', 'piezzo/e'].map((u) => (
                        <option key={u} value={u}>{u}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="cFrom" className="mb-1.5 block text-xs font-semibold text-muted">
                      Pe’ quanta persone?
                    </label>
                    <input
                      id="cFrom"
                      type="text"
                      inputMode="decimal"
                      value={cFrom}
                      onChange={(e) => setCFrom(e.target.value)}
                      className="tabular-nums w-full rounded-lg border border-line bg-white px-3.5 py-2.5 text-sm text-ink outline-none focus:border-sage"
                    />
                  </div>
                  <div>
                    <label htmlFor="cTo" className="mb-1.5 block text-xs font-semibold text-muted">
                      Quanta site mò?
                    </label>
                    <input
                      id="cTo"
                      type="text"
                      inputMode="decimal"
                      value={cTo}
                      onChange={(e) => setCTo(e.target.value)}
                      className="tabular-nums w-full rounded-lg border border-line bg-white px-3.5 py-2.5 text-sm text-ink outline-none focus:border-sage"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="cursor-pointer whitespace-nowrap rounded-lg bg-sage-soft px-4 py-2 text-sm font-semibold text-sage-dark transition-colors hover:bg-sage/20"
                >
                  Fà ’o cunto
                </button>
              </form>

              {convertMessage && (
                <div className="tabular-nums rounded-lg bg-sage-soft px-4 py-3 text-sm font-medium text-sage-dark">
                  {convertMessage}
                </div>
              )}
            </>
          )}

          <p className="rounded-lg bg-sand px-4 py-3 text-xs leading-relaxed text-sand-ink">
            ’O cunto aggiusta ’e proporzioni (virgola o punto vanno buono). E po’ fallo sempe pure a uocchio, comme se fà a Napule!
          </p>
        </div>
      </div>

      {/* Elenco ricette */}
      <section className="space-y-4">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <h2 className="font-display text-3xl font-medium italic text-ink">
              ’E ricette d’ ’a casa
            </h2>
            <p className="text-sm text-muted">Trova, leggi e aggiusta tutte ’e bontà.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <select
              aria-label="Filtra pe’ categoria"
              value={catFilter}
              onChange={(e) => setCatFilter(e.target.value)}
              className="rounded-lg border border-line bg-paper px-3 py-2 text-sm text-ink outline-none focus:border-sage"
            >
              <option value="">Tutte ’e categorie</option>
              {RECIPE_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input
                type="search"
                aria-label="Cerca na ricetta"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cerca..."
                className="w-48 rounded-lg border border-line bg-paper py-2 pl-9 pr-3 text-sm text-ink outline-none focus:border-sage"
              />
            </div>
          </div>
        </div>

        {filtered.length ? (
          <div className="grid gap-3 md:grid-cols-2">
            {filtered.map((r) => {
              const img = safeImgSrc(r.photo);
              return (
                <article
                  key={r.id}
                  className="flex items-start gap-4 rounded-xl border border-line bg-paper p-4"
                >
                  {img ? (
                    <img
                      src={img}
                      alt={r.name}
                      referrerPolicy="no-referrer"
                      className="h-20 w-20 shrink-0 rounded-lg object-cover bg-rose-soft"
                    />
                  ) : (
                    <div
                      aria-hidden="true"
                      className="flex h-20 w-20 shrink-0 items-center justify-center rounded-lg bg-rose-soft text-rose"
                    >
                      <ChefHat className="h-7 w-7" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="tabular-nums text-xs font-medium text-sage">
                      {r.category} · {r.servings} person{r.servings === 1 ? 'a' : 'e'}
                    </p>
                    <h4 className="mt-0.5 truncate text-base font-semibold text-ink">
                      {r.name}
                    </h4>
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted">
                      {r.ingredients || r.steps || 'Nisciun dettaglio miso ancora.'}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => openRecipeModal(r)}
                        className="cursor-pointer whitespace-nowrap rounded-md bg-sage-soft px-3 py-1.5 text-xs font-semibold text-sage-dark hover:bg-sage/20"
                      >
                        Legge
                      </button>
                      <button
                        type="button"
                        onClick={() => startEdit(r)}
                        className="cursor-pointer whitespace-nowrap rounded-md border border-line px-3 py-1.5 text-xs font-medium text-ink hover:bg-linen"
                      >
                        Aggiusta
                      </button>
                      <button
                        type="button"
                        onClick={() => setPendingDelete(r)}
                        className="cursor-pointer whitespace-nowrap rounded-md border border-line px-3 py-1.5 text-xs font-medium text-danger hover:bg-danger-soft"
                      >
                        Leva
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-line bg-paper/60 px-6 py-10 text-center text-sm text-muted">
            Ccà nun c’è ancora nisciuna ricetta. Miettice ’a primma, ja’!
          </div>
        )}
      </section>

      {/* Finestra di consultazione */}
      <Modal
        open={Boolean(viewingRecipe)}
        onClose={() => {
          setViewingRecipe(null);
          setModalHaveQty('');
        }}
        title={viewingRecipe?.name}
        eyebrow={
          viewingRecipe
            ? Math.abs(modalFactor - 1) > 0.001
              ? `${viewingRecipe.category} · ~${formatScaledQty(viewingRecipe.servings * modalFactor)} persone (${formatFactor(modalFactor)})`
              : `${viewingRecipe.category} · ${viewingRecipe.servings} person${viewingRecipe.servings === 1 ? 'a' : 'e'}`
            : undefined
        }
      >
        {viewingRecipe && (
          <div className="space-y-4">
            {safeImgSrc(viewingRecipe.photo) && (
              <img
                src={safeImgSrc(viewingRecipe.photo)}
                alt={viewingRecipe.name}
                referrerPolicy="no-referrer"
                className="max-h-72 w-full rounded-xl object-cover"
              />
            )}

            {modalQuantified.length > 0 && modalRefItem && (
              <div className="space-y-3 rounded-xl border border-line bg-linen/50 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-sage-dark">
                    Tiene meno o cchiù ’e n’ingrediente? Adatta tutte ’e dosi
                  </p>
                  {modalHaveQty.trim() && Math.abs(modalFactor - 1) > 0.001 && (
                    <button
                      type="button"
                      onClick={() => setModalHaveQty('')}
                      className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-muted hover:text-ink"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Originale
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-[1fr_140px]">
                  <div>
                    <label
                      htmlFor="modalRefIng"
                      className="mb-1 block text-[11px] font-semibold text-muted"
                    >
                      ’A ricetta chiede…
                    </label>
                    <select
                      id="modalRefIng"
                      value={modalRefItem.index}
                      onChange={(e) => {
                        setModalRefIdx(Number(e.target.value));
                        setModalHaveQty('');
                      }}
                      className="w-full rounded-lg border border-line bg-white px-3 py-2 text-xs text-ink outline-none focus:border-sage"
                    >
                      {modalQuantified.map((item) => (
                        <option key={item.index} value={item.index}>
                          {item.originalPrefix} — {item.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label
                      htmlFor="modalHaveQty"
                      className="mb-1 block text-[11px] font-semibold text-muted"
                    >
                      Ma io tengo{modalRefItem.unit ? ` (${modalRefItem.unit})` : ''}
                    </label>
                    <input
                      id="modalHaveQty"
                      type="text"
                      inputMode="decimal"
                      value={modalHaveQty}
                      onChange={(e) => setModalHaveQty(e.target.value)}
                      placeholder={formatScaledQty(modalRefItem.qty)}
                      className="tabular-nums w-full rounded-lg border border-line bg-white px-3 py-2 text-xs text-ink outline-none focus:border-sage"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Quick + button directly under the scaler inside recipe modal */}
            <div>
              {showModalAddIng ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void handleAppendIngredient(viewingRecipe, modalNewIng, () => {
                      setModalNewIng('');
                      setShowModalAddIng(false);
                    });
                  }}
                  className="flex items-center gap-2"
                >
                  <input
                    type="text"
                    value={modalNewIng}
                    onChange={(e) => setModalNewIng(e.target.value)}
                    placeholder="Es. 50 g ’e parmigiano"
                    autoFocus
                    className="min-w-0 flex-1 rounded-lg border border-line bg-white px-3 py-2 text-xs text-ink outline-none focus:border-sage"
                  />
                  <button
                    type="submit"
                    className="shrink-0 cursor-pointer rounded-lg bg-sage px-3 py-2 text-xs font-semibold text-white hover:bg-sage-dark"
                  >
                    Miette
                  </button>
                  <button
                    type="button"
                    aria-label="Chiude"
                    onClick={() => {
                      setShowModalAddIng(false);
                      setModalNewIng('');
                    }}
                    className="shrink-0 cursor-pointer rounded-lg border border-line p-2 text-muted hover:bg-linen hover:text-ink"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </form>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowModalAddIng(true)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-dashed border-sage/50 bg-paper px-3 py-1.5 text-xs font-semibold text-sage-dark transition-colors hover:bg-sage-soft"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Aggiugne ingrediente
                </button>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-xs font-semibold text-sage-dark">Che ce vò</h4>
                {modalParsedIngredients.length > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      copyScaledIngredients(modalParsedIngredients, modalFactor)
                    }
                    className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-sage-dark hover:underline"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    Copia ’e dosi
                  </button>
                )}
              </div>
              {modalParsedIngredients.length > 0 ? (
                <ul className="mt-1.5 space-y-1.5 text-sm leading-relaxed text-ink">
                  {modalParsedIngredients.map((item) => {
                    const scaled = Math.abs(modalFactor - 1) > 0.001 && item.hasQty;
                    return (
                      <li key={item.index} className="flex items-baseline gap-1.5">
                        {item.hasQty ? (
                          <>
                            <span
                              className={`tabular-nums shrink-0 ${
                                scaled ? 'font-semibold text-sage-dark' : 'font-medium text-ink'
                              }`}
                            >
                              {formatScaledQty(item.qty * modalFactor)}
                              {item.unit ? ` ${item.unit}` : ''}
                            </span>
                            <span>
                              {item.rest}
                              {scaled && (
                                <span className="tabular-nums ml-1.5 text-xs text-muted">
                                  (primma {item.originalPrefix})
                                </span>
                              )}
                            </span>
                          </>
                        ) : (
                          <span>{item.raw}</span>
                        )}
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-ink">—</p>
              )}
            </div>
            <div>
              <h4 className="text-xs font-semibold text-sage-dark">Comme se fà</h4>
              <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-ink">
                {viewingRecipe.steps || '—'}
              </p>
            </div>
            {viewingRecipe.tip && (
              <div className="rounded-lg bg-sand px-4 py-3 text-sm text-sand-ink">
                <strong>’O segreto:</strong> {viewingRecipe.tip}
              </div>
            )}
            <div className="flex flex-wrap gap-2 pt-2">
              <button
                type="button"
                onClick={() => startEdit(viewingRecipe)}
                className="cursor-pointer rounded-lg bg-sage-soft px-4 py-2 text-xs font-semibold text-sage-dark hover:bg-sage/20"
              >
                Aggiusta
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = viewingRecipe;
                  setViewingRecipe(null);
                  setPendingDelete(target);
                }}
                className="cursor-pointer rounded-lg bg-danger-soft px-4 py-2 text-xs font-semibold text-danger hover:opacity-90"
              >
                Leva
              </button>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmModal
        open={Boolean(pendingDelete)}
        title="Vuò levà sta ricetta?"
        message={
          pendingDelete
            ? `’A ricetta «${pendingDelete.name}» se ne va pe’ sempe d’ ’o libbro tuo.`
            : ''
        }
        confirmLabel="Leva"
        destructive
        onCancel={() => setPendingDelete(null)}
        onConfirm={async () => {
          if (!pendingDelete) return;
          const id = pendingDelete.id;
          setPendingDelete(null);
          if (editingId === id) resetForm();
          await onDeleteRecipe(id);
          onToast('Ricetta levata.');
        }}
      />
    </div>
  );
}
