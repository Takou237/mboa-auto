import { BookOpen, Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import { apiRequest } from '../../lib/api';
import { DARK_INPUT_CLS } from '../../lib/userSpace';
import type { AdviceArticle } from '../../types';

const ADVICE_CATEGORIES = [
  { value: '', label: 'Tous' },
  { value: 'code_route', label: 'Code de la route' },
  { value: 'entretien', label: 'Entretien' },
  { value: 'securite', label: 'Sécurité & Visite technique' },
];

export function AdviceSection() {
  const [articles, setArticles] = useState<AdviceArticle[]>([]);
  const [category, setCategory] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (category) params.set('category', category);
    if (search.trim()) params.set('q', search.trim());

    apiRequest<{ articles: AdviceArticle[] }>(`/advice?${params.toString()}`)
      .then((res) => setArticles(res.articles))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [category, search]);

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-extrabold text-white">Conseils & Code de la route</h2>
        <p className="text-xs text-[#9CA3AF]">
          Guides pratiques d’entretien, sécurité routière et règles du code de la route au Cameroun.
        </p>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {ADVICE_CATEGORIES.map((c) => (
            <button
              key={c.value}
              type="button"
              onClick={() => setCategory(c.value)}
              className={`rounded-full px-3 py-1.5 text-xs font-bold ${
                category === c.value ? 'bg-[#FA3C00] text-white' : 'bg-[#1C1D22] text-[#9CA3AF] hover:text-white'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>
        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-gray-500" />
          <input
            type="text"
            placeholder="Rechercher un conseil..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className={`${DARK_INPUT_CLS} pl-9`}
          />
        </div>
      </div>

      {loading ? (
        <p className="py-8 text-center text-sm text-[#9CA3AF]">Chargement...</p>
      ) : articles.length === 0 ? (
        <p className="rounded-xl border border-[#2B2D35] bg-[#1C1D22] p-8 text-center text-sm text-[#9CA3AF]">
          Aucun article trouvé.
        </p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {articles.map((art) => (
            <div key={art.id} className="rounded-xl border border-[#2B2D35] bg-[#1C1D22] p-5">
              <div className="flex items-center gap-2 text-xs font-bold text-[#FA3C00]">
                <BookOpen className="h-4 w-4" />
                <span>
                  {ADVICE_CATEGORIES.find((c) => c.value === art.category)?.label || art.category}
                </span>
              </div>
              <h3 className="mt-2 text-base font-extrabold text-white">{art.title}</h3>
              <p className="mt-1 text-xs font-semibold text-[#9CA3AF]">{art.summary}</p>
              <div className="mt-3 whitespace-pre-line border-t border-[#2B2D35] pt-3 text-xs leading-relaxed text-gray-200">
                {art.content}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
