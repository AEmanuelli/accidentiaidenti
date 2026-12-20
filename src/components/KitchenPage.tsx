import { useRef, useState } from 'react';
import { ChefHat, Search } from 'lucide-react';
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
  const [category, setCategory] = useState<string>('Entrée');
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
  const [cQty, setCQty] = useState('200');
  const [cUnit, setCUnit] = useState('g');
  const [cFrom, setCFrom] = useState('4');
  const [cTo, setCTo] = useState('6');
  const [convertMessage, setConvertMessage] = useState<string | null>(null);

  // Modals
  const [viewingRecipe, setViewingRecipe] = useState<Recipe | null>(null);
  const [pendingDelete, setPendingDelete] = useState<Recipe | null>(null);

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setCategory('Entrée');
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
    setCategory(r.category || 'Plat');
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
      onToast('Ajoute un nom à ta recette.');
      return;
    }

    let photo = removePhoto ? '' : existingPhoto;
    const file = photoInputRef.current?.files?.[0];
    if (file) {
      try {
        photo = await compressImage(file, 1000, 0.82);
      } catch {
        onToast('Impossible de lire la photo.');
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
      onToast(editingId !== null ? 'Recette mise à jour.' : 'Recette enregistrée.');
      resetForm();
    }
  };

  const handleConvert = (e: React.FormEvent) => {
    e.preventDefault();
    const q = parseFrNum(cQty);
    const from = parseFrNum(cFrom);
    const to = parseFrNum(cTo);
    if (!Number.isFinite(q) || !(from > 0) || !(to > 0)) {
      onToast('Indique des valeurs numériques valides.');
      return;
    }
    const val = (q * to) / from;
    const formatted = Number(val.toFixed(2)).toLocaleString('fr-FR');
    setConvertMessage(
      `Nouvelle quantité : ${formatted} ${cUnit} (pour ${to.toLocaleString('fr-FR')} personne${to > 1 ? 's' : ''}).`
    );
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
        <p className="text-xs font-semibold tracking-wide text-sage">Le carnet gourmand</p>
        <h2 className="font-display mt-1 text-4xl font-medium italic text-ink">Ma cuisine</h2>
        <p className="mt-1 text-sm text-muted">
          Tes recettes de famille, tes essais et tes petits secrets.
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.1fr_0.9fr]">
        {/* Formulaire recette */}
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-xl border border-line bg-paper p-5 md:p-6"
        >
          <h3 className="font-display text-2xl font-medium italic text-ink">
            {editingId !== null ? 'Modifier la recette' : 'Ajouter une recette'}
          </h3>

          <div>
            <label htmlFor="rName" className="mb-1.5 block text-xs font-semibold text-muted">
              Nom de la recette
            </label>
            <input
              id="rName"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex. Tarte aux pommes de mamie"
              className="w-full rounded-lg border border-line bg-white px-3.5 py-2.5 text-sm text-ink outline-none focus:border-sage"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="rCategory" className="mb-1.5 block text-xs font-semibold text-muted">
                Catégorie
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
                Nombre de personnes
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
              Ingrédients et quantités
            </label>
            <textarea
              id="rIngredients"
              rows={4}
              value={ingredients}
              onChange={(e) => setIngredients(e.target.value)}
              placeholder={'200 g de farine\n3 œufs\n25 cl de lait'}
              className="w-full resize-y rounded-lg border border-line bg-white px-3.5 py-2.5 text-sm text-ink outline-none focus:border-sage"
            />
          </div>

          <div>
            <label htmlFor="rSteps" className="mb-1.5 block text-xs font-semibold text-muted">
              Préparation
            </label>
            <textarea
              id="rSteps"
              rows={4}
              value={steps}
              onChange={(e) => setSteps(e.target.value)}
              placeholder="Décrire les étapes..."
              className="w-full resize-y rounded-lg border border-line bg-white px-3.5 py-2.5 text-sm text-ink outline-none focus:border-sage"
            />
          </div>

          <div>
            <label htmlFor="rTip" className="mb-1.5 block text-xs font-semibold text-muted">
              Astuce personnelle
            </label>
            <input
              id="rTip"
              type="text"
              value={tip}
              onChange={(e) => setTip(e.target.value)}
              placeholder="Mon petit secret..."
              className="w-full rounded-lg border border-line bg-white px-3.5 py-2.5 text-sm text-ink outline-none focus:border-sage"
            />
          </div>

          <div>
            <label htmlFor="rPhoto" className="mb-1.5 block text-xs font-semibold text-muted">
              Photo (facultatif)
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
                Retirer la photo actuelle
              </label>
            )}
          </div>

          <div className="flex flex-wrap gap-2.5 pt-1">
            <button
              type="submit"
              className="cursor-pointer whitespace-nowrap rounded-lg bg-sage px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-sage-dark"
            >
              {editingId !== null ? 'Mettre à jour' : 'Enregistrer la recette'}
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

        {/* Convertisseur */}
        <div className="h-fit space-y-4 rounded-xl border border-line bg-paper p-5 md:p-6">
          <div>
            <h3 className="font-display text-2xl font-medium italic text-ink">
              Convertisseur de quantités
            </h3>
            <p className="mt-1 text-sm text-muted">
              Adapte les proportions selon le nombre de convives (virgule ou point acceptés).
            </p>
          </div>

          <form onSubmit={handleConvert} className="space-y-3.5">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="cQty" className="mb-1.5 block text-xs font-semibold text-muted">
                  Quantité initiale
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
                  Unité
                </label>
                <select
                  id="cUnit"
                  value={cUnit}
                  onChange={(e) => setCUnit(e.target.value)}
                  className="w-full rounded-lg border border-line bg-white px-3.5 py-2.5 text-sm text-ink outline-none focus:border-sage"
                >
                  {['g', 'kg', 'ml', 'cl', 'l', 'c. à soupe', 'c. à café', 'pièce(s)'].map((u) => (
                    <option key={u} value={u}>{u}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="cFrom" className="mb-1.5 block text-xs font-semibold text-muted">
                  Pour combien ?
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
                  Nouveau nombre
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
              Calculer
            </button>
          </form>

          {convertMessage && (
            <div className="tabular-nums rounded-lg bg-sage-soft px-4 py-3 text-sm font-medium text-sage-dark">
              {convertMessage}
            </div>
          )}

          <p className="rounded-lg bg-sand px-4 py-3 text-xs leading-relaxed text-sand-ink">
            Le convertisseur ajuste les proportions. La conversion poids / volume dépend de l’ingrédient (farine, sucre, huile…) : elle n’est pas automatiquement interchangeable.
          </p>
        </div>
      </div>

      {/* Liste des recettes */}
      <section className="space-y-4">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <h2 className="font-display text-3xl font-medium italic text-ink">
              Mon carnet de recettes
            </h2>
            <p className="text-sm text-muted">Retrouve, consulte et modifie tes préparations.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <select
              aria-label="Filtrer par catégorie"
              value={catFilter}
              onChange={(e) => setCatFilter(e.target.value)}
              className="rounded-lg border border-line bg-paper px-3 py-2 text-sm text-ink outline-none focus:border-sage"
            >
              <option value="">Toutes catégories</option>
              {RECIPE_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input
                type="search"
                aria-label="Rechercher une recette"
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
                      {r.category} · {r.servings} personne{r.servings > 1 ? 's' : ''}
                    </p>
                    <h4 className="mt-0.5 truncate text-base font-semibold text-ink">
                      {r.name}
                    </h4>
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted">
                      {r.ingredients || r.steps || 'Aucun détail ajouté.'}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => setViewingRecipe(r)}
                        className="cursor-pointer whitespace-nowrap rounded-md bg-sage-soft px-3 py-1.5 text-xs font-semibold text-sage-dark hover:bg-sage/20"
                      >
                        Consulter
                      </button>
                      <button
                        type="button"
                        onClick={() => startEdit(r)}
                        className="cursor-pointer whitespace-nowrap rounded-md border border-line px-3 py-1.5 text-xs font-medium text-ink hover:bg-linen"
                      >
                        Modifier
                      </button>
                      <button
                        type="button"
                        onClick={() => setPendingDelete(r)}
                        className="cursor-pointer whitespace-nowrap rounded-md border border-line px-3 py-1.5 text-xs font-medium text-danger hover:bg-danger-soft"
                      >
                        Supprimer
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-line bg-paper/60 px-6 py-10 text-center text-sm text-muted">
            Aucune recette à afficher pour le moment.
          </div>
        )}
      </section>

      {/* Modale consultation */}
      <Modal
        open={Boolean(viewingRecipe)}
        onClose={() => setViewingRecipe(null)}
        title={viewingRecipe?.name}
        eyebrow={
          viewingRecipe
            ? `${viewingRecipe.category} · ${viewingRecipe.servings} personne${viewingRecipe.servings > 1 ? 's' : ''}`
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
            <div>
              <h4 className="text-xs font-semibold text-sage-dark">Ingrédients</h4>
              <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-ink">
                {viewingRecipe.ingredients || '—'}
              </p>
            </div>
            <div>
              <h4 className="text-xs font-semibold text-sage-dark">Préparation</h4>
              <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-ink">
                {viewingRecipe.steps || '—'}
              </p>
            </div>
            {viewingRecipe.tip && (
              <div className="rounded-lg bg-sand px-4 py-3 text-sm text-sand-ink">
                <strong>Astuce :</strong> {viewingRecipe.tip}
              </div>
            )}
            <div className="flex flex-wrap gap-2 pt-2">
              <button
                type="button"
                onClick={() => startEdit(viewingRecipe)}
                className="cursor-pointer rounded-lg bg-sage-soft px-4 py-2 text-xs font-semibold text-sage-dark hover:bg-sage/20"
              >
                Modifier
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
                Supprimer
              </button>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmModal
        open={Boolean(pendingDelete)}
        title="Supprimer cette recette ?"
        message={
          pendingDelete
            ? `La recette « ${pendingDelete.name} » sera définitivement retirée de ton carnet.`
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
          await onDeleteRecipe(id);
          onToast('Recette supprimée.');
        }}
      />
    </div>
  );
}
