import { BookOpen, Plus, Star, Tags, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { adminRequest } from '../../lib/adminApi';
import type { AdviceArticle, Brand } from '../../types';

export function AdminCatalogSection() {
  const [subTab, setSubTab] = useState<'brands' | 'advice'>('brands');
  const [brands, setBrands] = useState<Brand[]>([]);
  const [articles, setArticles] = useState<AdviceArticle[]>([]);
  const [brandName, setBrandName] = useState('');
  const [brandPopular, setBrandPopular] = useState(false);
  const [modelBrandId, setModelBrandId] = useState<number | ''>('');
  const [modelName, setModelName] = useState('');
  const [modelType, setModelType] = useState<'car' | 'pickup' | 'moto' | 'utility' | 'camper' | 'heavy_machinery'>('car');

  const [adviceForm, setAdviceForm] = useState({
    category: 'code_route',
    title: '',
    summary: '',
    content: '',
  });
  const [error, setError] = useState('');

  useEffect(() => {
    adminRequest<{ brands: Brand[] }>('/admin/brands').then((r) => setBrands(r.brands || [])).catch(() => {});
    adminRequest<{ articles: AdviceArticle[] }>('/admin/advice').then((r) => setArticles(r.articles || [])).catch(() => {});
  }, []);

  const addBrand = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const res = await adminRequest<{ brand: Brand }>('/admin/brands', {
        method: 'POST',
        body: JSON.stringify({ name: brandName, is_popular: brandPopular }),
      });
      setBrands((prev) => [res.brand, ...prev]);
      setBrandName('');
      setBrandPopular(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur création marque');
    }
  };

  const togglePopularBrand = async (b: Brand) => {
    const res = await adminRequest<{ brand: Brand }>(`/admin/brands/${b.id}`, {
      method: 'PUT',
      body: JSON.stringify({ is_popular: !b.is_popular }),
    });
    setBrands((prev) => prev.map((item) => (item.id === b.id ? res.brand : item)));
  };

  const deleteBrand = async (b: Brand) => {
    setError('');
    try {
      await adminRequest(`/admin/brands/${b.id}`, { method: 'DELETE' });
      setBrands((prev) => prev.filter((item) => item.id !== b.id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Suppression impossible');
    }
  };

  const addModel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!modelBrandId) return;
    setError('');
    try {
      const res = await adminRequest<{ model: { id: number; brand_id: number; name: string; slug: string; vehicle_type: 'car' | 'pickup' | 'moto' | 'utility' | 'camper' | 'heavy_machinery' } }>(
        `/admin/brands/${modelBrandId}/models`,
        {
          method: 'POST',
          body: JSON.stringify({ name: modelName, vehicle_type: modelType }),
        }
      );
      setBrands((prev) =>
        prev.map((b) =>
          b.id === Number(modelBrandId) ? { ...b, car_models: [...(b.car_models || []), res.model] } : b
        )
      );
      setModelName('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur ajout modèle');
    }
  };

  const addAdvice = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const res = await adminRequest<{ article: AdviceArticle }>('/admin/advice', {
        method: 'POST',
        body: JSON.stringify({ ...adviceForm, is_published: true }),
      });
      setArticles((prev) => [...prev, res.article]);
      setAdviceForm({ category: 'code_route', title: '', summary: '', content: '' });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur ajout conseil');
    }
  };

  const deleteAdvice = async (id: number) => {
    await adminRequest(`/admin/advice/${id}`, { method: 'DELETE' });
    setArticles((prev) => prev.filter((a) => a.id !== id));
  };

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-extrabold text-white sm:text-xl">Catalogue Marques, Modèles & Conseils</h2>
        <p className="text-xs text-gray-400">Gérez dynamiquement les marques, modèles et articles du Code de la route.</p>
      </div>

      {error && <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-2 text-xs text-red-300">{error}</div>}

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setSubTab('brands')}
          className={`inline-flex flex-1 items-center justify-center gap-2 rounded-lg px-3.5 py-2 text-xs font-bold sm:flex-initial ${
            subTab === 'brands' ? 'bg-[#FA3C00] text-white' : 'border border-[#2B2D35] bg-[#1C1D22] text-gray-300'
          }`}
        >
          <Tags className="h-4 w-4 shrink-0" /> <span>Marques & Modèles ({brands.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setSubTab('advice')}
          className={`inline-flex flex-1 items-center justify-center gap-2 rounded-lg px-3.5 py-2 text-xs font-bold sm:flex-initial ${
            subTab === 'advice' ? 'bg-[#FA3C00] text-white' : 'border border-[#2B2D35] bg-[#1C1D22] text-gray-300'
          }`}
        >
          <BookOpen className="h-4 w-4 shrink-0" /> <span>Conseils & Code ({articles.length})</span>
        </button>
      </div>

      {subTab === 'brands' ? (
        <div className="space-y-4">
          <div className="grid gap-4 lg:grid-cols-2">
            <form onSubmit={addBrand} className="space-y-3 rounded-xl border border-[#2B2D35] bg-[#1C1D22] p-4">
              <h3 className="text-sm font-bold text-white">Ajouter une marque</h3>
              <input
                type="text"
                required
                value={brandName}
                onChange={(e) => setBrandName(e.target.value)}
                placeholder="Ex: BYD, Jetour, Changan..."
                className="w-full rounded-lg border border-[#2B2D35] bg-[#121316] px-3 py-2 text-xs text-white"
              />
              <label className="flex items-center gap-2 text-xs text-gray-300">
                <input type="checkbox" checked={brandPopular} onChange={(e) => setBrandPopular(e.target.checked)} />
                Marque populaire (affichée sur l'accueil)
              </label>
              <button type="submit" className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#FA3C00] px-4 py-2 text-xs font-bold text-white sm:w-auto">
                <Plus className="h-3.5 w-3.5" /> Créer la marque
              </button>
            </form>

            <form onSubmit={addModel} className="space-y-3 rounded-xl border border-[#2B2D35] bg-[#1C1D22] p-4">
              <h3 className="text-sm font-bold text-white">Ajouter un modèle</h3>
              <div className="grid gap-2 sm:grid-cols-2">
                <select
                  required
                  value={modelBrandId}
                  onChange={(e) => setModelBrandId(e.target.value ? Number(e.target.value) : '')}
                  className="rounded-lg border border-[#2B2D35] bg-[#121316] px-3 py-2 text-xs text-white"
                >
                  <option value="">Choisir la marque...</option>
                  {brands.map((b) => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </select>
                <select
                  value={modelType}
                  onChange={(e) => setModelType(e.target.value as typeof modelType)}
                  className="rounded-lg border border-[#2B2D35] bg-[#121316] px-3 py-2 text-xs text-white"
                >
                  <option value="car">Voiture</option>
                  <option value="pickup">Pick-up</option>
                  <option value="moto">Moto</option>
                  <option value="utility">Utilitaire</option>
                  <option value="camper">Campeur</option>
                  <option value="heavy_machinery">Engin lourd</option>
                </select>
              </div>
              <input
                type="text"
                required
                value={modelName}
                onChange={(e) => setModelName(e.target.value)}
                placeholder="Nom du modèle"
                className="w-full rounded-lg border border-[#2B2D35] bg-[#121316] px-3 py-2 text-xs text-white"
              />
              <button type="submit" className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#6D28D9] px-4 py-2 text-xs font-bold text-white sm:w-auto">
                <Plus className="h-3.5 w-3.5" /> Ajouter le modèle
              </button>
            </form>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {brands.map((b) => (
              <div key={b.id} className="flex items-center justify-between gap-2 rounded-xl border border-[#2B2D35] bg-[#1C1D22] p-3.5 text-xs">
                <div className="min-w-0">
                  <p className="truncate font-bold text-white">{b.name}</p>
                  <p className="text-[11px] text-gray-400">
                    {b.car_models?.length ?? 0} modèles · {b.vehicles_count ?? 0} annonces
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => togglePopularBrand(b)}
                    title="Populaire"
                    className={`rounded p-1.5 ${b.is_popular ? 'bg-amber-500/20 text-amber-300' : 'text-gray-500 hover:bg-[#2B2D35]'}`}
                  >
                    <Star className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteBrand(b)}
                    title="Supprimer"
                    className="rounded p-1.5 text-gray-400 hover:bg-red-500/15 hover:text-red-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <form onSubmit={addAdvice} className="space-y-3 rounded-xl border border-[#2B2D35] bg-[#1C1D22] p-4">
            <h3 className="text-sm font-bold text-white">Publier un nouvel article</h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <select
                value={adviceForm.category}
                onChange={(e) => setAdviceForm((f) => ({ ...f, category: e.target.value }))}
                className="rounded-lg border border-[#2B2D35] bg-[#121316] px-3 py-2 text-xs text-white"
              >
                <option value="code_route">Code de la route</option>
                <option value="entretien">Entretien</option>
                <option value="securite">Sécurité</option>
                <option value="papiers_vehicule">Papiers véhicule</option>
              </select>
              <input
                type="text"
                required
                value={adviceForm.title}
                onChange={(e) => setAdviceForm((f) => ({ ...f, title: e.target.value }))}
                placeholder="Titre de l'article"
                className="rounded-lg border border-[#2B2D35] bg-[#121316] px-3 py-2 text-xs text-white"
              />
            </div>
            <input
              type="text"
              required
              value={adviceForm.summary}
              onChange={(e) => setAdviceForm((f) => ({ ...f, summary: e.target.value }))}
              placeholder="Résumé court"
              className="w-full rounded-lg border border-[#2B2D35] bg-[#121316] px-3 py-2 text-xs text-white"
            />
            <textarea
              required
              rows={3}
              value={adviceForm.content}
              onChange={(e) => setAdviceForm((f) => ({ ...f, content: e.target.value }))}
              placeholder="Contenu détaillé..."
              className="w-full rounded-lg border border-[#2B2D35] bg-[#121316] px-3 py-2 text-xs text-white"
            />
            <button type="submit" className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#FA3C00] px-4 py-2 text-xs font-bold text-white sm:w-auto">
              <Plus className="h-3.5 w-3.5" /> Publier l'article
            </button>
          </form>

          <div className="space-y-2.5">
            {articles.map((a) => (
              <div key={a.id} className="flex items-start justify-between gap-3 rounded-xl border border-[#2B2D35] bg-[#1C1D22] p-4 text-xs">
                <div className="min-w-0 flex-1">
                  <span className="rounded bg-[#2B2D35] px-2 py-0.5 text-[10px] font-bold uppercase text-[#FA3C00]">{a.category}</span>
                  <h4 className="mt-1.5 text-sm font-bold text-white">{a.title}</h4>
                  <p className="mt-0.5 text-gray-400">{a.summary}</p>
                </div>
                <button
                  type="button"
                  onClick={() => deleteAdvice(a.id)}
                  className="shrink-0 rounded p-1.5 text-gray-400 hover:bg-red-500/15 hover:text-red-400"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
