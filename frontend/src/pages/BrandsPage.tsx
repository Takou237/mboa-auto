import { ArrowLeft, ArrowRight, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { BrandLogo } from '../components/BrandLogo';
import { useApp } from '../context/AppContext';
import type { Brand } from '../types';

export function BrandsPage() {
  const { lang, meta } = useApp();
  const [query, setQuery] = useState('');

  const { grouped, sortedCount } = useMemo(() => {
    const all = [...(meta?.brands ?? [])];
    const q = query.trim().toLowerCase();
    const filtered = q
      ? all.filter((b) => b.name.toLowerCase().includes(q))
      : all;

    filtered.sort((a, b) => a.name.localeCompare(b.name, 'fr', { sensitivity: 'base' }));

    const map = new Map<string, Brand[]>();
    for (const brand of filtered) {
      const letter = brand.name.charAt(0).toUpperCase();
      const key = /[A-Z]/.test(letter) ? letter : '#';
      const list = map.get(key) ?? [];
      list.push(brand);
      map.set(key, list);
    }

    return {
      grouped: Array.from(map.entries()),
      sortedCount: filtered.length,
    };
  }, [meta?.brands, query]);

  return (
    <div className="mx-auto max-w-[1200px] px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            to="/"
            className="mb-2 inline-flex items-center gap-1.5 text-xs font-bold text-gray-400 hover:text-[#FA3C00]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>{lang === 'fr' ? 'Retour à l’accueil' : 'Back to home'}</span>
          </Link>
          <h1 className="text-2xl font-extrabold text-white sm:text-3xl">
            {lang === 'fr' ? 'Toutes les marques (A à Z)' : 'All brands (A to Z)'}
          </h1>
          <p className="mt-1 text-xs text-gray-400 sm:text-sm">
            {lang === 'fr'
              ? `${sortedCount} marques disponibles — cliquez sur une marque pour voir les véhicules et pièces détachées.`
              : `${sortedCount} brands available — click a brand to view vehicles and spare parts.`}
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={lang === 'fr' ? 'Rechercher une marque...' : 'Search a brand...'}
            className="w-full rounded-xl border border-[#2B2D35] bg-[#1C1D22] py-2 pl-9 pr-3 text-sm text-white placeholder-gray-400 focus:border-[#FA3C00] focus:outline-none"
          />
        </div>
      </div>

      {/* Index alphabétique */}
      {grouped.length > 0 && (
        <div className="mb-6 flex flex-wrap gap-1.5 rounded-xl border border-[#2B2D35] bg-[#1C1D22] p-3">
          {grouped.map(([letter]) => (
            <a
              key={letter}
              href={`#letter-${letter}`}
              className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#131418] text-xs font-bold text-gray-200 transition hover:bg-[#FA3C00] hover:text-white"
            >
              {letter}
            </a>
          ))}
        </div>
      )}

      {grouped.length === 0 ? (
        <div className="rounded-2xl border border-[#2B2D35] bg-[#1C1D22] p-10 text-center text-sm text-gray-400">
          {lang === 'fr' ? 'Aucune marque trouvée.' : 'No brand found.'}
        </div>
      ) : (
        <div className="space-y-6">
          {grouped.map(([letter, list]) => (
            <section
              key={letter}
              id={`letter-${letter}`}
              className="rounded-2xl border border-[#2B2D35] bg-[#1C1D22] p-5"
            >
              <div className="mb-4 flex items-center gap-3 border-b border-[#2B2D35] pb-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#FA3C00] text-sm font-black text-white">
                  {letter}
                </span>
                <span className="text-xs font-semibold text-gray-400">
                  {list.length} {list.length > 1 ? (lang === 'fr' ? 'marques' : 'brands') : (lang === 'fr' ? 'marque' : 'brand')}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                {list.map((brand) => (
                  <Link
                    key={brand.id}
                    to={`/marques/${brand.slug}`}
                    className="group flex items-center justify-between gap-2 rounded-xl border border-[#2B2D35] bg-[#131418] p-3.5 transition hover:border-[#FA3C00] hover:bg-[#1A1C22]"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <BrandLogo slug={brand.slug} name={brand.name} size="sm" />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-white group-hover:text-[#FA3C00]">
                          {brand.name}
                        </p>
                        <p className="text-[11px] text-gray-400">
                          {brand.vehicles_count ?? 0} {lang === 'fr' ? 'auto' : 'cars'}
                        </p>
                      </div>
                    </div>
                    <ArrowRight className="h-3.5 w-3.5 shrink-0 text-gray-500 transition group-hover:translate-x-0.5 group-hover:text-[#FA3C00]" />
                  </Link>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
