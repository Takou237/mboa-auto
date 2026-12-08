import { Eye, EyeOff, LayoutTemplate, Plus, Save, Sparkles, Trash2, Upload } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { adminRequest } from '../../lib/adminApi';
import type { HomeCard, SiteSettingRow } from '../../types';

export function AdminSiteBuilderSection() {
  const { refreshSiteConfig } = useApp();
  const [settings, setSettings] = useState<SiteSettingRow[]>([]);
  const [values, setValues] = useState<Record<string, string | boolean>>({});
  const [heroFile, setHeroFile] = useState<File | null>(null);
  const [cards, setCards] = useState<HomeCard[]>([]);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState('');

  const [newCard, setNewCard] = useState({
    section: 'selected_category' as HomeCard['section'],
    title_fr: '',
    title_en: '',
    subtitle_fr: '',
    subtitle_en: '',
    query_url: '/recherche',
    image_url: '',
    icon_name: 'Star',
    tint_class: 'bg-[#1D2B53]',
  });

  const loadAll = async () => {
    const [sRes, cRes] = await Promise.all([
      adminRequest<{ settings: SiteSettingRow[] }>('/admin/settings'),
      adminRequest<{ cards: HomeCard[] }>('/admin/home-cards'),
    ]);
    setSettings(sRes.settings || []);
    const initial: Record<string, string | boolean> = {};
    for (const row of sRes.settings || []) {
      if (row.type === 'boolean') {
        initial[row.key] = row.value === '1' || row.value === 'true';
      } else if (row.type === 'json') {
        try {
          const parsed = JSON.parse(row.value || '[]');
          initial[row.key] = Array.isArray(parsed) ? parsed.join(', ') : (row.value || '');
        } catch {
          initial[row.key] = row.value || '';
        }
      } else {
        initial[row.key] = row.value || '';
      }
    }
    setValues(initial);
    setCards(cRes.cards || []);
  };

  useEffect(() => {
    loadAll();
  }, []);

  const saveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback('');
    try {
      const payload: Record<string, unknown> = {};
      for (const row of settings) {
        if (row.type === 'json') {
          payload[row.key] = String(values[row.key] || '')
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean);
        } else {
          payload[row.key] = values[row.key];
        }
      }

      const formData = new FormData();
      formData.append('settings', JSON.stringify(payload));
      if (heroFile) {
        formData.append('hero_image_file', heroFile);
      }

      await adminRequest('/admin/settings', {
        method: 'POST',
        body: formData,
      });

      setHeroFile(null);
      await loadAll();
      await refreshSiteConfig();
      setFeedback('Configuration dynamique enregistrée et publiée en direct sur le site !');
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Erreur lors de la sauvegarde.');
    } finally {
      setSaving(false);
    }
  };

  const addHomeCard = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback('');
    const res = await adminRequest<{ card: HomeCard }>('/admin/home-cards', {
      method: 'POST',
      body: JSON.stringify({
        ...newCard,
        sort_order: cards.length + 1,
        is_active: true,
      }),
    });
    setCards((prev) => [...prev, res.card]);
    setNewCard({
      section: 'selected_category',
      title_fr: '',
      title_en: '',
      subtitle_fr: '',
      subtitle_en: '',
      query_url: '/recherche',
      image_url: '',
      icon_name: 'Star',
      tint_class: 'bg-[#1D2B53]',
    });
    await refreshSiteConfig();
    setFeedback('Nouvelle carte ajoutée à la page d’accueil !');
  };

  const toggleCardActive = async (card: HomeCard) => {
    const res = await adminRequest<{ card: HomeCard }>(`/admin/home-cards/${card.id}`, {
      method: 'PUT',
      body: JSON.stringify({ is_active: !card.is_active }),
    });
    setCards((prev) => prev.map((c) => (c.id === card.id ? res.card : c)));
    await refreshSiteConfig();
  };

  const deleteCard = async (card: HomeCard) => {
    if (!window.confirm(`Supprimer la carte "${card.title_fr}" ?`)) return;
    await adminRequest(`/admin/home-cards/${card.id}`, { method: 'DELETE' });
    setCards((prev) => prev.filter((c) => c.id !== card.id));
    await refreshSiteConfig();
  };

  const groups: { key: SiteSettingRow['group']; title: string }[] = [
    { key: 'general', title: 'Identité, Header & Annonce globale' },
    { key: 'hero', title: 'Bannière Hero (Page d’accueil)' },
    { key: 'home', title: 'Visibilité des sections de l’accueil' },
    { key: 'footer', title: 'Pied de page (Footer)' },
    { key: 'contact', title: 'Coordonnées & Support' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="flex items-center gap-2 text-lg font-extrabold text-white sm:text-xl">
          <Sparkles className="h-5 w-5 shrink-0 text-[#FA3C00]" />
          <span>Constructeur Dynamique du Site (CMS)</span>
        </h2>
      </div>

      {feedback && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs font-semibold text-emerald-300">
          {feedback}
        </div>
      )}

      {/* Paramètres globaux */}
      <form onSubmit={saveSettings} className="space-y-5">
        {groups.map((grp) => {
          const rows = settings.filter((s) => s.group === grp.key);
          if (rows.length === 0) return null;
          return (
            <div key={grp.key} className="rounded-xl border border-[#2B2D35] bg-[#1C1D22] p-4 sm:p-5">
              <h3 className="mb-4 text-sm font-bold text-white">{grp.title}</h3>
              <div className="grid gap-4 sm:grid-cols-2">
                {rows.map((row) => (
                  <div key={row.key} className={row.type === 'textarea' || row.type === 'image' ? 'sm:col-span-2' : ''}>
                    <label className="mb-1.5 block text-xs font-semibold text-gray-300">{row.label}</label>
                    {row.type === 'boolean' ? (
                      <label className="inline-flex cursor-pointer items-center gap-2.5 rounded-lg border border-[#2B2D35] bg-[#121316] px-3 py-2 text-xs text-white">
                        <input
                          type="checkbox"
                          checked={Boolean(values[row.key])}
                          onChange={(e) => setValues((v) => ({ ...v, [row.key]: e.target.checked }))}
                          className="h-4 w-4 accent-[#FA3C00]"
                        />
                        <span>{values[row.key] ? 'Activé' : 'Désactivé'}</span>
                      </label>
                    ) : row.type === 'textarea' ? (
                      <textarea
                        rows={2}
                        value={String(values[row.key] ?? '')}
                        onChange={(e) => setValues((v) => ({ ...v, [row.key]: e.target.value }))}
                        className="w-full rounded-lg border border-[#2B2D35] bg-[#121316] px-3 py-2 text-xs text-white focus:border-[#FA3C00] focus:outline-none"
                      />
                    ) : row.type === 'image' ? (
                      <div className="space-y-2">
                        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                          <input
                            type="text"
                            value={String(values[row.key] ?? '')}
                            onChange={(e) => setValues((v) => ({ ...v, [row.key]: e.target.value }))}
                            placeholder="https://..."
                            className="w-full rounded-lg border border-[#2B2D35] bg-[#121316] px-3 py-2 text-xs text-white focus:border-[#FA3C00] focus:outline-none sm:min-w-[220px] sm:flex-1"
                          />
                          <label className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[#2B2D35] bg-[#121316] px-3 py-2 text-xs font-semibold text-gray-200 hover:border-[#FA3C00] sm:w-auto">
                            <Upload className="h-3.5 w-3.5 shrink-0 text-[#FA3C00]" />
                            <span className="max-w-[200px] truncate">{heroFile ? heroFile.name : 'Importer image'}</span>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => setHeroFile(e.target.files?.[0] || null)}
                            />
                          </label>
                        </div>
                        {values[row.key] && (
                          <img
                            src={String(values[row.key])}
                            alt="Aperçu Hero"
                            className="h-28 w-full rounded-lg border border-[#2B2D35] object-cover"
                          />
                        )}
                      </div>
                    ) : (
                      <input
                        type="text"
                        value={String(values[row.key] ?? '')}
                        onChange={(e) => setValues((v) => ({ ...v, [row.key]: e.target.value }))}
                        className="w-full rounded-lg border border-[#2B2D35] bg-[#121316] px-3 py-2 text-xs text-white focus:border-[#FA3C00] focus:outline-none"
                      />
                    )}
                  </div>
                ))}
              </div>
            </div>
          );
        })}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#FA3C00] px-5 py-2.5 text-xs font-bold text-white transition hover:bg-[#e03600] disabled:opacity-50 sm:w-auto"
          >
            <Save className="h-4 w-4" />
            {saving ? 'Enregistrement...' : 'Publier les modifications du site'}
          </button>
        </div>
      </form>

      {/* Gestion des cartes d'accueil */}
      <div className="space-y-4 rounded-xl border border-[#2B2D35] bg-[#1C1D22] p-4 sm:p-5">
        <div className="flex items-center gap-2">
          <LayoutTemplate className="h-4 w-4 shrink-0 text-[#FA3C00]" />
          <h3 className="text-sm font-bold text-white">Cartes & Carrousels de la Page d’Accueil ({cards.length})</h3>
        </div>

        <form onSubmit={addHomeCard} className="grid grid-cols-1 gap-3 rounded-lg border border-[#2B2D35] bg-[#121316] p-3.5 sm:grid-cols-2 sm:p-4 lg:grid-cols-3">
          <select
            value={newCard.section}
            onChange={(e) => setNewCard((c) => ({ ...c, section: e.target.value as HomeCard['section'] }))}
            className="rounded-lg border border-[#2B2D35] bg-[#1C1D22] px-3 py-2 text-xs text-white"
          >
            <option value="selected_category">Catégories sélectionnées</option>
            <option value="popular_category">Catégories populaires</option>
            <option value="body_type">Types de carrosserie</option>
          </select>
          <input
            type="text"
            required
            value={newCard.title_fr}
            onChange={(e) => setNewCard((c) => ({ ...c, title_fr: e.target.value }))}
            placeholder="Titre (FR)"
            className="rounded-lg border border-[#2B2D35] bg-[#1C1D22] px-3 py-2 text-xs text-white"
          />
          <input
            type="text"
            required
            value={newCard.title_en}
            onChange={(e) => setNewCard((c) => ({ ...c, title_en: e.target.value }))}
            placeholder="Titre (EN)"
            className="rounded-lg border border-[#2B2D35] bg-[#1C1D22] px-3 py-2 text-xs text-white"
          />
          <input
            type="text"
            value={newCard.subtitle_fr}
            onChange={(e) => setNewCard((c) => ({ ...c, subtitle_fr: e.target.value }))}
            placeholder="Sous-titre (FR)"
            className="rounded-lg border border-[#2B2D35] bg-[#1C1D22] px-3 py-2 text-xs text-white"
          />
          <input
            type="text"
            required
            value={newCard.query_url}
            onChange={(e) => setNewCard((c) => ({ ...c, query_url: e.target.value }))}
            placeholder="Lien cible (ex: /recherche?body_type=suv)"
            className="rounded-lg border border-[#2B2D35] bg-[#1C1D22] px-3 py-2 text-xs text-white"
          />
          <input
            type="text"
            value={newCard.image_url}
            onChange={(e) => setNewCard((c) => ({ ...c, image_url: e.target.value }))}
            placeholder="URL image (optionnel)"
            className="rounded-lg border border-[#2B2D35] bg-[#1C1D22] px-3 py-2 text-xs text-white"
          />
          <div className="sm:col-span-2 lg:col-span-3">
            <button type="submit" className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#6D28D9] px-4 py-2 text-xs font-bold text-white sm:w-auto">
              <Plus className="h-3.5 w-3.5" /> Ajouter cette carte à l’accueil
            </button>
          </div>
        </form>

        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {cards.map((card) => (
            <div key={card.id} className="flex items-center justify-between gap-2 rounded-lg border border-[#2B2D35] bg-[#121316] p-3 text-xs">
              <div className="min-w-0">
                <span className="rounded bg-[#2B2D35] px-1.5 py-0.5 text-[10px] font-bold text-gray-300">{card.section}</span>
                <p className="mt-1 truncate font-bold text-white">{card.title_fr}</p>
                <p className="truncate text-[11px] text-gray-400">{card.query_url}</p>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={() => toggleCardActive(card)}
                  title={card.is_active ? 'Masquer' : 'Afficher'}
                  className={`rounded p-1.5 ${card.is_active ? 'bg-emerald-500/20 text-emerald-300' : 'bg-[#2B2D35] text-gray-500'}`}
                >
                  {card.is_active ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={() => deleteCard(card)}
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
    </div>
  );
}
