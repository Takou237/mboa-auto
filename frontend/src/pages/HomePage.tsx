import {
  ArrowRight,
  BatteryCharging,
  Bike,
  ChevronLeft,
  ChevronRight,
  Package,
  Plug,
  Star,
  Truck,
  Umbrella,
  Wallet,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { HeroAiSearchBar, QuickSearchBox } from '../components/QuickSearchBox';
import { VehicleCard } from '../components/VehicleCard';
import { BrandLogo } from '../components/BrandLogo';
import { StudioBodyVehicle } from '../components/MobileDeIcons';
import { useApp } from '../context/AppContext';
import { useHorizontalScroller } from '../hooks/useHorizontalScroller';
import { apiRequest } from '../lib/api';
import type { Vehicle } from '../types';

export function HomePage() {
  const { lang, meta, siteConfig } = useApp();
  const [featured, setFeatured] = useState<Vehicle[]>([]);
  const [popPage, setPopPage] = useState(0);

  useEffect(() => {
    apiRequest<{ data: Vehicle[] }>('/vehicles?featured=1&per_page=24')
      .then((res) => setFeatured(res.data))
      .catch(() => {});
  }, []);

  const s = siteConfig?.settings || {};
  const heroTitle = lang === 'fr'
    ? String(s.hero_title_fr || 'Sois mobile.')
    : String(s.hero_title_en || 'Stay mobile.');
  const heroSubtitle = lang === 'fr'
    ? String(s.hero_subtitle_fr || 'Trouve le meilleur pour toi — sur la plus grande plateforme camerounaise')
    : String(s.hero_subtitle_en || 'Find what suits you best — on Cameroon’s largest car marketplace');
  const heroImageUrl = String(s.hero_image_url || 'https://images.unsplash.com/photo-1502877338535-766e1452684a?auto=format&fit=crop&w=1600&q=80');

  const showSelected = s.show_selected_categories !== false;
  const showPopular = s.show_popular_categories !== false;
  const showBodyTypes = s.show_body_types !== false;
  const showFeatured = s.show_featured_section !== false;
  const showBrands = s.show_brands_section !== false;

  const iconMap: Record<string, typeof Star> = {
    BatteryCharging,
    Wallet,
    Star,
    Truck,
    Plug,
    Bike,
    Package,
    Umbrella,
  };

  const defaultSelectedCategories = [
    {
      title: lang === 'fr' ? 'Électrique' : 'Electric',
      subtitle: lang === 'fr' ? 'Écologiques' : 'Eco-friendly',
      query: '/recherche?fuel_type=electrique',
      image: 'https://images.unsplash.com/photo-1593941707882-a5bba14938c7?auto=format&fit=crop&w=500&q=75',
      tint: 'bg-[#1D2B53]',
      icon: BatteryCharging,
    },
    {
      title: lang === 'fr' ? 'Arrivage Europe' : 'Europe Import',
      subtitle: lang === 'fr' ? 'Dédouanés à Douala' : 'Cleared in Douala',
      query: '/recherche?condition=import_europe',
      image: 'https://images.unsplash.com/photo-1618843479313-40f8afb4b4d8?auto=format&fit=crop&w=500&q=75',
      tint: 'bg-[#131418]',
      icon: Wallet,
    },
    {
      title: lang === 'fr' ? 'Voiture neuve' : 'New cars',
      subtitle: lang === 'fr' ? 'Frais et brillant' : 'Fresh & shiny',
      query: '/recherche?condition=neuf',
      image: 'https://images.unsplash.com/photo-1555215695-3004980ad54e?auto=format&fit=crop&w=500&q=75',
      tint: 'bg-[#131418]',
      icon: Star,
    },
    {
      title: '4x4 & Pick-up',
      subtitle: lang === 'fr' ? 'Robustes partout' : 'Built for all roads',
      query: '/recherche?vehicle_type=pickup',
      image: 'https://images.unsplash.com/photo-1559416523-140ddc3d238c?auto=format&fit=crop&w=500&q=75',
      tint: 'bg-[#1D2B53]',
      icon: Truck,
    },
    {
      title: 'E-Bikes',
      subtitle: lang === 'fr' ? 'Plus de mouvement' : 'More movement',
      query: '/recherche?vehicle_type=moto&ev=1',
      image: 'https://images.unsplash.com/photo-1571068316344-75bc76f77890?auto=format&fit=crop&w=500&q=75',
      tint: 'bg-[#1D2B53]',
      icon: Plug,
    },
    {
      title: lang === 'fr' ? 'Motos' : 'Motorbikes',
      subtitle: lang === 'fr' ? 'Ressentir la liberté' : 'Feel the freedom',
      query: '/recherche?vehicle_type=moto',
      image: 'https://images.unsplash.com/photo-1558981403-c5f9899a28bc?auto=format&fit=crop&w=500&q=75',
      tint: 'bg-[#131418]',
      icon: Bike,
    },
    {
      title: 'Transporter',
      subtitle: lang === 'fr' ? 'Utile et efficace' : 'Useful and efficient',
      query: '/recherche?vehicle_type=utility',
      image: 'https://images.unsplash.com/photo-1586191582151-f73872dfd183?auto=format&fit=crop&w=500&q=75',
      tint: 'bg-[#131418]',
      icon: Package,
    },
    {
      title: lang === 'fr' ? 'Campeur' : 'Camper',
      subtitle: lang === 'fr' ? 'Prêt pour les vacances' : 'Ready for holidays',
      query: '/recherche?vehicle_type=pickup',
      image: 'https://images.unsplash.com/photo-1523987355523-c7b5b0dd90a7?auto=format&fit=crop&w=500&q=75',
      tint: 'bg-[#131418]',
      icon: Umbrella,
    },
    {
      title: lang === 'fr' ? 'Engins lourds' : 'Heavy machinery',
      subtitle: lang === 'fr' ? 'Pelles, grues & chantier' : 'Excavators & cranes',
      query: '/recherche?vehicle_type=heavy_machinery',
      image: 'https://images.unsplash.com/photo-1581094288338-2314dddb7ece?auto=format&fit=crop&w=500&q=75',
      tint: 'bg-[#1D2B53]',
      icon: Truck,
    },
  ];

  const defaultPopularCategories = [
    {
      title: lang === 'fr' ? 'Familiales' : 'Family',
      tags: [lang === 'fr' ? 'à partir de 2016' : 'from 2016', 'à 150 000 km', 'SUV / 7 places'],
      query: '/recherche?body_type=suv',
      image: 'https://images.unsplash.com/photo-1519641471654-76ce0107ad1b?auto=format&fit=crop&w=600&q=75',
    },
    {
      title: lang === 'fr' ? 'Premières' : 'First cars',
      tags: [lang === 'fr' ? 'à partir de 2014' : 'from 2014', '< 6 500 000 FCFA', 'Faible conso'],
      query: '/recherche?price_max=6500000',
      image: 'https://images.unsplash.com/photo-1541899481282-d53bffe3c35d?auto=format&fit=crop&w=600&q=75',
    },
    {
      title: lang === 'fr' ? 'Luxe' : 'Luxury',
      tags: [lang === 'fr' ? 'à partir de 2018' : 'from 2018', 'à partir de 15M FCFA', 'Caméra 360°'],
      query: '/recherche?price_min=15000000',
      image: 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=600&q=75',
    },
    {
      title: lang === 'fr' ? 'Écologiques' : 'Eco-friendly',
      tags: [lang === 'fr' ? 'Électrique / Hybride' : 'Electric / Hybrid', 'à partir de 2020', 'à 60 000 km', '+1'],
      query: '/recherche?ev=1',
      image: 'https://images.unsplash.com/photo-1593941707882-a5bba14938c7?auto=format&fit=crop&w=600&q=75',
    },
    {
      title: lang === 'fr' ? 'Domicile-travail' : 'Commuters',
      tags: [lang === 'fr' ? 'Berline, Break' : 'Saloon, Estate', 'à partir de 2019', '6M - 15M FCFA', 'à 100 000 km'],
      query: '/recherche?body_type=berline',
      image: 'https://images.unsplash.com/photo-1552519507-da3b142c6e3d?auto=format&fit=crop&w=600&q=75',
    },
    {
      title: lang === 'fr' ? 'Citadines' : 'City cars',
      tags: ['<= 10M FCFA', lang === 'fr' ? 'Citadine, Coupé' : 'Small, Coupe', "Carnet d'entretien", '+3'],
      query: '/recherche?body_type=citadine',
      image: 'https://images.unsplash.com/photo-1549399542-7e3f8b79c341?auto=format&fit=crop&w=600&q=75',
    },
  ];

  const defaultBodyTypes = [
    { key: 'berline', title: 'Berline', subtitle: lang === 'fr' ? 'Voir les offres' : 'View offers', query: '/recherche?body_type=berline' },
    { key: 'pickup', title: 'Pick-up 4x4', subtitle: lang === 'fr' ? 'Voir les offres' : 'View offers', query: '/recherche?body_type=pickup' },
    { key: 'break', title: 'Break', subtitle: lang === 'fr' ? 'Voir les offres' : 'View offers', query: '/recherche?body_type=break' },
    { key: 'cabriolet', title: 'Cabriolet/Roadster', subtitle: lang === 'fr' ? 'Voir les offres' : 'View offers', query: '/recherche?body_type=cabriolet' },
    { key: 'suv', title: 'SUV/Off-road', subtitle: lang === 'fr' ? 'Voir les offres' : 'View offers', query: '/recherche?body_type=suv' },
    { key: 'coupe', title: lang === 'fr' ? 'Voiture de sport/Coupé' : 'Sports/Coupe', subtitle: lang === 'fr' ? 'Voir les offres' : 'View offers', query: '/recherche?body_type=coupe' },
    { key: 'monospace', title: 'Monospace/Ludospace', subtitle: lang === 'fr' ? 'Voir les offres' : 'View offers', query: '/recherche?body_type=monospace' },
    { key: 'citadine', title: 'Citadine', subtitle: lang === 'fr' ? 'Voir les offres' : 'View offers', query: '/recherche?body_type=citadine' },
  ];

  const dynamicSelected = siteConfig?.home_cards?.selected_category;
  const selectedCategories = dynamicSelected && dynamicSelected.length > 0
    ? dynamicSelected.map((c) => ({
        title: lang === 'fr' ? c.title_fr : c.title_en,
        subtitle: (lang === 'fr' ? c.subtitle_fr : c.subtitle_en) || '',
        query: c.query_url,
        image: c.image_url || 'https://images.unsplash.com/photo-1555215695-3004980ad54e?auto=format&fit=crop&w=500&q=75',
        tint: c.tint_class || 'bg-[#131418]',
        icon: iconMap[c.icon_name || 'Star'] || Star,
      }))
    : defaultSelectedCategories;

  const dynamicPopular = siteConfig?.home_cards?.popular_category;
  const popularCategories = dynamicPopular && dynamicPopular.length > 0
    ? dynamicPopular.map((c) => ({
        title: lang === 'fr' ? c.title_fr : c.title_en,
        tags: (lang === 'fr' ? c.tags_fr : c.tags_en) || [],
        query: c.query_url,
        image: c.image_url || 'https://images.unsplash.com/photo-1519641471654-76ce0107ad1b?auto=format&fit=crop&w=600&q=75',
      }))
    : defaultPopularCategories;

  const dynamicBodyTypes = siteConfig?.home_cards?.body_type;
  const bodyTypes = dynamicBodyTypes && dynamicBodyTypes.length > 0
    ? dynamicBodyTypes.map((c) => ({
        key: c.key_slug || 'berline',
        title: lang === 'fr' ? c.title_fr : c.title_en,
        subtitle: (lang === 'fr' ? c.subtitle_fr : c.subtitle_en) || (lang === 'fr' ? 'Voir les offres' : 'View offers'),
        query: c.query_url,
      }))
    : defaultBodyTypes;

  const popularTotalPages = Math.max(1, Math.ceil(popularCategories.length / 3));
  const catScroller = useHorizontalScroller(selectedCategories.length);
  const bodyScroller = useHorizontalScroller(bodyTypes.length);
  const featuredScroller = useHorizontalScroller(featured.length);

  const popularBrands = meta?.brands.filter((b) => b.is_popular) ?? [];
  const otherBrands = meta?.brands.filter((b) => !b.is_popular) ?? [];

  return (
    <div className="pb-10">
      {/* Hero Lifestyle façon mobile.de */}
      <section className="relative">
        <div
          className="relative h-[340px] w-full bg-cover bg-center sm:h-[400px]"
          style={{
            backgroundImage: `linear-gradient(90deg, rgba(18,19,22,0.72) 0%, rgba(18,19,22,0.25) 55%, rgba(18,19,22,0.35) 100%), url('${heroImageUrl}')`,
          }}
        >
          <div className="mx-auto flex h-full max-w-[1200px] flex-col justify-center px-4 pb-14 sm:px-6">
            <h2 className="text-3xl font-black tracking-tight text-white sm:text-5xl">
              {heroTitle}
            </h2>
            <p className="mt-2 max-w-xl text-sm font-medium text-gray-100 sm:text-lg">
              {heroSubtitle}
            </p>
          </div>
        </div>

        {/* Barre AI Search chevauchant le bas du Hero */}
        <div className="relative z-10 -mt-14 px-4 sm:px-6">
          <HeroAiSearchBar />
        </div>
      </section>

      <div className="mx-auto mt-6 max-w-[1200px] space-y-6 px-4 sm:px-6">
        {/* QuickSearchBox */}
        <QuickSearchBox />

        {/* Catégories sélectionnées (1 seule ligne défilable) */}
        {showSelected && selectedCategories.length > 0 && (
        <section className="relative rounded-2xl border border-[#2B2D35] bg-[#1C1D22] p-5 sm:p-6">
          <h2 className="mb-4 text-xl font-bold text-white">
            {lang === 'fr' ? 'Catégories sélectionnées' : 'Selected categories'}
          </h2>

          <div className="relative">
            {catScroller.canLeft && (
              <button
                type="button"
                onClick={() => catScroller.scrollByDir(-1)}
                aria-label="Précédent"
                className="absolute left-1 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-[#353742] bg-[#1C1D22]/95 text-white shadow-lg transition hover:border-[#FA3C00] sm:-left-3 sm:h-10 sm:w-10"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
            )}

            <div
              ref={catScroller.ref}
              onMouseDown={catScroller.onMouseDown}
              onClickCapture={catScroller.onClickCapture}
              className="flex cursor-grab select-none flex-nowrap gap-4 overflow-x-auto overscroll-x-contain active:cursor-grabbing [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              {selectedCategories.map((cat) => {
                const Icon = cat.icon;
                return (
                  <Link
                    key={cat.title}
                    to={cat.query}
                    draggable={false}
                    className={`group w-[240px] shrink-0 overflow-hidden rounded-xl border border-[#2B2D35] ${cat.tint} p-4 transition hover:border-[#FA3C00] sm:w-[260px]`}
                  >
                    <div className="h-28 overflow-hidden rounded-lg bg-black/20">
                      <img
                        src={cat.image}
                        alt={cat.title}
                        draggable={false}
                        className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                      />
                    </div>
                    <div className="mt-3.5 flex items-center gap-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/10 text-gray-200">
                        <Icon className="h-4 w-4" />
                      </span>
                      <div>
                        <h3 className="text-sm font-bold text-white group-hover:text-[#FA3C00]">
                          {cat.title}
                        </h3>
                        <p className="text-xs text-gray-400">{cat.subtitle}</p>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>

            {catScroller.canRight && (
              <button
                type="button"
                onClick={() => catScroller.scrollByDir(1)}
                aria-label="Suivant"
                className="absolute right-1 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-[#353742] bg-[#1C1D22]/95 text-white shadow-lg transition hover:border-[#FA3C00] sm:-right-3 sm:h-10 sm:w-10"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            )}
          </div>
        </section>
        )}

        {/* Catégories populaires (Carrousel paginé fluide) */}
        {showPopular && popularCategories.length > 0 && (
        <section className="relative rounded-2xl border border-[#2B2D35] bg-[#1C1D22] p-5 sm:p-6">
          <h2 className="mb-4 text-xl font-bold text-white">
            {lang === 'fr' ? 'Catégories populaires' : 'Popular categories'}
          </h2>

          <div className="relative">
            {popPage > 0 && (
              <button
                type="button"
                onClick={() => setPopPage((p) => Math.max(0, p - 1))}
                aria-label="Précédent"
                className="absolute left-1 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-[#353742] bg-[#1C1D22]/95 text-white shadow-lg transition hover:border-[#FA3C00] sm:-left-3 sm:h-10 sm:w-10"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
            )}

            <div className="overflow-hidden">
              <div
                className="flex transition-transform duration-500 ease-in-out"
                style={{ transform: `translateX(-${popPage * 100}%)` }}
              >
                {Array.from({ length: popularTotalPages }).map((_, pageIdx) => (
                  <div
                    key={pageIdx}
                    className="grid w-full shrink-0 grid-cols-1 gap-4 sm:grid-cols-3"
                  >
                    {popularCategories.slice(pageIdx * 3, pageIdx * 3 + 3).map((cat) => (
                      <Link
                        key={cat.title}
                        to={cat.query}
                        className="group overflow-hidden rounded-xl border border-[#2B2D35] bg-[#131418] transition hover:border-[#FA3C00]"
                      >
                        <div className="h-40 overflow-hidden">
                          <img
                            src={cat.image}
                            alt={cat.title}
                            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                          />
                        </div>
                        <div className="p-4">
                          <h3 className="text-base font-bold text-white group-hover:text-[#FA3C00]">
                            {cat.title}
                          </h3>
                          <div className="mt-2.5 flex flex-wrap gap-1.5">
                            {cat.tags.map((tag) => (
                              <span
                                key={tag}
                                className="rounded bg-[#25262D] px-2 py-0.5 text-[11px] font-medium text-gray-300"
                              >
                                {tag}
                              </span>
                            ))}
                          </div>
                        </div>
                      </Link>
                    ))}
                  </div>
                ))}
              </div>
            </div>

            {popPage < popularTotalPages - 1 && (
              <button
                type="button"
                onClick={() => setPopPage((p) => Math.min(popularTotalPages - 1, p + 1))}
                aria-label="Suivant"
                className="absolute right-1 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-[#353742] bg-[#1C1D22]/95 text-white shadow-lg transition hover:border-[#FA3C00] sm:-right-3 sm:h-10 sm:w-10"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            )}
          </div>
        </section>
        )}

        {/* Types de véhicules (1 seule ligne défilable) */}
        {showBodyTypes && bodyTypes.length > 0 && (
        <section className="relative rounded-2xl border border-[#2B2D35] bg-[#1C1D22] p-5 sm:p-6">
          <h2 className="mb-4 text-xl font-bold text-white">
            {lang === 'fr' ? 'Types de véhicules' : 'Vehicle types'}
          </h2>

          <div className="relative">
            {bodyScroller.canLeft && (
              <button
                type="button"
                onClick={() => bodyScroller.scrollByDir(-1)}
                aria-label="Précédent"
                className="absolute left-1 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-[#353742] bg-[#1C1D22]/95 text-white shadow-lg transition hover:border-[#FA3C00] sm:-left-3 sm:h-10 sm:w-10"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
            )}

            <div
              ref={bodyScroller.ref}
              onMouseDown={bodyScroller.onMouseDown}
              onClickCapture={bodyScroller.onClickCapture}
              className="flex cursor-grab select-none flex-nowrap gap-4 overflow-x-auto overscroll-x-contain active:cursor-grabbing [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              {bodyTypes.map((bt) => (
                <Link
                  key={bt.title}
                  to={bt.query}
                  draggable={false}
                  className="group w-[190px] shrink-0 rounded-xl bg-[#111215] px-2.5 py-4 text-center transition hover:bg-[#17181D] sm:w-[240px] sm:px-4 sm:py-6"
                >
                  <div className="transition duration-300 group-hover:scale-105">
                    <StudioBodyVehicle type={bt.key} />
                  </div>
                  <h3 className="mt-3 text-sm font-bold text-white group-hover:text-[#FA3C00]">
                    {bt.title}
                  </h3>
                  <p className="mt-1 text-xs text-gray-400">{bt.subtitle}</p>
                </Link>
              ))}
            </div>

            {bodyScroller.canRight && (
              <button
                type="button"
                onClick={() => bodyScroller.scrollByDir(1)}
                aria-label="Suivant"
                className="absolute right-1 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-[#353742] bg-[#1C1D22]/95 text-white shadow-lg transition hover:border-[#FA3C00] sm:-right-3 sm:h-10 sm:w-10"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            )}
          </div>
        </section>
        )}

        {/* Annonces à la une (1 ligne défilable fluide) */}
        {showFeatured && (
        <section className="relative rounded-2xl border border-[#2B2D35] bg-[#1C1D22] p-5 sm:p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-xl font-bold text-white">
              {lang === 'fr' ? 'Annonces à la une au Cameroun' : 'Featured listings in Cameroon'}
            </h2>
            <Link to="/recherche" className="flex items-center gap-1 text-xs font-bold text-[#FA3C00] hover:underline">
              <span>{lang === 'fr' ? 'Tout voir' : 'See all'}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="relative">
            {featuredScroller.canLeft && (
              <button
                type="button"
                onClick={() => featuredScroller.scrollByDir(-1)}
                aria-label="Précédent"
                className="absolute left-1 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-[#353742] bg-[#1C1D22]/95 text-white shadow-lg transition hover:border-[#FA3C00] sm:-left-3 sm:h-10 sm:w-10"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
            )}

            <div
              ref={featuredScroller.ref}
              onMouseDown={featuredScroller.onMouseDown}
              onClickCapture={featuredScroller.onClickCapture}
              className="flex cursor-grab select-none flex-nowrap gap-4 overflow-x-auto overscroll-x-contain active:cursor-grabbing [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              {featured.map((v) => (
                <div key={v.id} className="w-[260px] shrink-0 sm:w-[272px]">
                  <VehicleCard vehicle={v} />
                </div>
              ))}
            </div>

            {featuredScroller.canRight && (
              <button
                type="button"
                onClick={() => featuredScroller.scrollByDir(1)}
                aria-label="Suivant"
                className="absolute right-1 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-[#353742] bg-[#1C1D22]/95 text-white shadow-lg transition hover:border-[#FA3C00] sm:-right-3 sm:h-10 sm:w-10"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            )}
          </div>
        </section>
        )}

        {/* Marques populaires */}
        {showBrands && (
        <section className="rounded-2xl border border-[#2B2D35] bg-[#1C1D22] p-5 sm:p-6">
          <h2 className="mb-4 text-xl font-bold text-white">
            {lang === 'fr' ? 'Marques populaires' : 'Popular brands'}
          </h2>
          <div className="grid grid-cols-2 divide-x divide-y divide-[#2B2D35] border border-[#2B2D35] sm:grid-cols-4">
            {popularBrands.map((brand) => (
              <Link
                key={brand.id}
                to={`/recherche?brand_id=${brand.id}`}
                className="group flex flex-col items-center justify-center gap-2 bg-[#18191E] p-5 text-center text-gray-200 transition hover:bg-[#23252C] hover:text-white"
              >
                <BrandLogo slug={brand.slug} name={brand.name} size="md" />
                <span className="text-sm font-bold text-white group-hover:text-[#FA3C00]">
                  {brand.name}
                </span>
                <span className="text-[11px] text-gray-400">
                  {brand.vehicles_count ?? 0} {lang === 'fr' ? 'offres' : 'offers'}
                </span>
              </Link>
            ))}
          </div>

          {otherBrands.length > 0 && (
            <>
              <h3 className="mb-3 mt-6 text-base font-bold text-white">
                {lang === 'fr' ? 'Autres marques populaires' : 'Other popular brands'}
              </h3>
              <div className="grid grid-cols-2 divide-x divide-y divide-[#2B2D35] border border-[#2B2D35] sm:grid-cols-3 md:grid-cols-6">
                {otherBrands.map((brand) => (
                  <Link
                    key={brand.id}
                    to={`/recherche?brand_id=${brand.id}`}
                    className="group flex flex-col items-center justify-center gap-2 bg-[#18191E] p-4 text-xs font-semibold text-gray-200 transition hover:bg-[#23252C] hover:text-white"
                  >
                    <BrandLogo slug={brand.slug} name={brand.name} size="sm" />
                    <span className="group-hover:text-[#FA3C00]">{brand.name}</span>
                  </Link>
                ))}
              </div>
            </>
          )}
        </section>
        )}

        {/* Répertoire marques & modèles */}
        <section className="rounded-2xl border border-[#2B2D35] bg-[#1C1D22] p-5 sm:p-6">
          <h2 className="mb-4 text-xl font-bold text-white">
            {lang === 'fr'
              ? 'Marques de voitures populaires et plus sur notre marché automobile'
              : 'Popular car brands and more on our marketplace'}
          </h2>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {popularBrands.slice(0, 4).map((brand) => (
              <div key={brand.id}>
                <h3 className="mb-2 text-xs font-bold text-white">{brand.name}</h3>
                <ul className="space-y-1.5 text-xs text-gray-300">
                  {brand.car_models?.slice(0, 5).map((m) => (
                    <li key={m.id}>
                      <Link
                        to={`/recherche?brand_id=${brand.id}&car_model_id=${m.id}`}
                        className="flex items-center gap-1 hover:text-[#FA3C00]"
                      >
                        <ChevronRight className="h-3 w-3 text-gray-500" />
                        <span>{brand.name} {m.name}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        {/* Bloc éditorial final façon mobile.de */}
        <section className="rounded-2xl border border-[#2B2D35] bg-[#1C1D22] p-6 sm:p-8">
          <h1 className="text-xl font-extrabold text-white sm:text-2xl">
            {lang === 'fr'
              ? 'Ne cherche plus ta prochaine voiture, trouve-la sur MboaAuto.cm'
              : 'Stop searching for your next car, find it on MboaAuto.cm'}
          </h1>
          <div className="mt-4 space-y-3 text-xs leading-relaxed text-gray-300 sm:text-sm">
            <p>
              {lang === 'fr'
                ? 'Bienvenue sur MboaAuto.cm, la plus grande plateforme automobile du Cameroun. Qu’il s’agisse de voitures neuves, d’occasion au Cameroun ou d’arrivages dédouanés au port de Douala, tu trouveras facilement le véhicule adapté à ton budget en FCFA.'
                : 'Welcome to MboaAuto.cm, Cameroon’s largest automotive marketplace. From new cars to local used cars and cleared imports at Douala port, find the right vehicle in FCFA.'}
            </p>
          </div>
          <div className="mt-6 grid gap-6 border-t border-[#2B2D35] pt-6 sm:grid-cols-2">
            <div>
              <h3 className="text-sm font-bold text-white">
                {lang === 'fr' ? 'Vous souhaitez vendre votre voiture ?' : 'Want to sell your car?'}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-gray-400">
                {lang === 'fr'
                  ? 'Publiez votre voiture d’occasion gratuitement, rapidement et simplement, et recevez des contacts directs par WhatsApp ou téléphone.'
                  : 'Post your used car for free in under 2 minutes and get direct buyer contacts via WhatsApp or phone.'}
              </p>
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">
                {lang === 'fr' ? 'Vous souhaitez acheter une voiture d’occasion ?' : 'Looking to buy a used car?'}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-gray-400">
                {lang === 'fr'
                  ? 'Comparez les annonces à Douala, Yaoundé, Bafoussam, Garoua et contactez directement les concessionnaires vérifiés ou vendeurs particuliers.'
                  : 'Compare listings in Douala, Yaoundé, Bafoussam, Garoua and contact verified dealers or private sellers directly.'}
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
