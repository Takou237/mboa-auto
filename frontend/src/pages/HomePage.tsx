import {
  ArrowRight,
  BatteryCharging,
  Bike,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Cog,
  FileText,
  MapPin,
  Package,
  Plug,
  ShieldCheck,
  Star,
  Truck,
  Umbrella,
  UserPlus,
  Wallet,
  Wrench,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { HeroAiSearchBar, QuickSearchBox } from '../components/QuickSearchBox';
import { VehicleCard } from '../components/VehicleCard';
import { BrandLogo } from '../components/BrandLogo';
import { useApp } from '../context/AppContext';
import { useHorizontalScroller } from '../hooks/useHorizontalScroller';
import { apiRequest } from '../lib/api';
import { formatFcfa } from '../lib/format';
import { getSparePartImage } from '../lib/sparePartImage';
import type { SparePart, User, Vehicle } from '../types';

export function HomePage() {
  const { lang, meta, siteConfig, user } = useApp();
  const [featured, setFeatured] = useState<Vehicle[]>([]);
  const [featuredParts, setFeaturedParts] = useState<SparePart[]>([]);
  const [popularGarages, setPopularGarages] = useState<User[]>([]);
  const [popPage, setPopPage] = useState(0);
  const [heroSlide, setHeroSlide] = useState(0);

  useEffect(() => {
    apiRequest<{ data: Vehicle[] }>('/vehicles?featured=1&per_page=24')
      .then((res) => setFeatured(res.data))
      .catch(() => {});

    apiRequest<{ data: SparePart[] }>('/spare-parts?featured=1&per_page=16')
      .then((res) => {
        if (res.data.length > 0) {
          setFeaturedParts(res.data);
        } else {
          apiRequest<{ data: SparePart[] }>('/spare-parts?per_page=12')
            .then((fallback) => setFeaturedParts(fallback.data))
            .catch(() => {});
        }
      })
      .catch(() => {});

    apiRequest<{ garages: User[] }>('/garages')
      .then((res) => setPopularGarages((res.garages || []).slice(0, 10)))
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

  const heroSlides = [
    {
      title: heroTitle,
      subtitle: heroSubtitle,
      image: heroImageUrl,
      ctaLabel: lang === 'fr' ? 'Explorer les véhicules' : 'Explore vehicles',
      ctaTo: '/recherche',
    },
    {
      title: lang === 'fr' ? 'Pièces détachées d’origine & OEM' : 'Genuine & OEM Spare Parts',
      subtitle: lang === 'fr'
        ? 'Moteurs, freinage, carrosserie et accessoires — trouvez vos pièces partout au Cameroun'
        : 'Engines, brakes, body parts and accessories — find your parts across Cameroon',
      image: 'https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?auto=format&fit=crop&w=1600&q=80',
      ctaLabel: lang === 'fr' ? 'Voir les pièces détachées' : 'Browse spare parts',
      ctaTo: '/pieces-detachees',
    },
    {
      title: lang === 'fr' ? 'Voitures, 4x4, Utilitaires & Engins' : 'Cars, 4x4, Utility & Machinery',
      subtitle: lang === 'fr'
        ? 'Achat, location et importation vérifiée à Douala, Yaoundé, Bafoussam et Garoua'
        : 'Buy, rent and verified imports in Douala, Yaoundé, Bafoussam and Garoua',
      image: 'https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&w=1600&q=80',
      ctaLabel: lang === 'fr' ? 'Rechercher maintenant' : 'Search now',
      ctaTo: '/recherche-detaillee',
    },
    {
      title: lang === 'fr' ? 'Moteurs & Entretien Automobile' : 'Engines & Auto Maintenance',
      subtitle: lang === 'fr'
        ? 'Pièces certifiées et garages partenaires qualifiés près de chez vous'
        : 'Certified spare parts and qualified partner garages near you',
      image: 'https://images.unsplash.com/photo-1619642751034-765dfdf7c58e?auto=format&fit=crop&w=1600&q=80',
      ctaLabel: lang === 'fr' ? 'Trouver un garage' : 'Find a garage',
      ctaTo: '/garages',
    },
  ];

  useEffect(() => {
    const timer = setInterval(() => {
      setHeroSlide((prev) => (prev + 1) % heroSlides.length);
    }, 5500);
    return () => clearInterval(timer);
  }, [heroSlides.length]);

  const showSelected = s.show_selected_categories !== false;
  const showPopular = s.show_popular_categories !== false;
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
    Cog,
    Wrench,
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
    {
      title: lang === 'fr' ? 'Pièces détachées' : 'Spare parts',
      subtitle: lang === 'fr' ? 'Moteurs, freins & OEM' : 'Engines, brakes & OEM',
      query: '/pieces-detachees',
      image: 'https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?auto=format&fit=crop&w=500&q=75',
      tint: 'bg-[#131418]',
      icon: Cog,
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

  const dynamicSelected = siteConfig?.home_cards?.selected_category;
  const baseSelectedCategories = dynamicSelected && dynamicSelected.length > 0
    ? dynamicSelected.map((c) => ({
        title: lang === 'fr' ? c.title_fr : c.title_en,
        subtitle: (lang === 'fr' ? c.subtitle_fr : c.subtitle_en) || '',
        query: c.query_url,
        image: c.image_url || 'https://images.unsplash.com/photo-1555215695-3004980ad54e?auto=format&fit=crop&w=500&q=75',
        tint: c.tint_class || 'bg-[#131418]',
        icon: iconMap[c.icon_name || 'Star'] || Star,
      }))
    : defaultSelectedCategories;

  const hasSparePartsCard = baseSelectedCategories.some((c) => c.query.includes('/pieces-detachees'));
  const selectedCategories = hasSparePartsCard
    ? baseSelectedCategories
    : [
        ...baseSelectedCategories,
        {
          title: lang === 'fr' ? 'Pièces détachées' : 'Spare parts',
          subtitle: lang === 'fr' ? 'Moteurs, freins & OEM' : 'Engines, brakes & OEM',
          query: '/pieces-detachees',
          image: 'https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?auto=format&fit=crop&w=500&q=75',
          tint: 'bg-[#131418]',
          icon: Cog,
        },
      ];

  const dynamicPopular = siteConfig?.home_cards?.popular_category;
  const popularCategories = dynamicPopular && dynamicPopular.length > 0
    ? dynamicPopular.map((c) => ({
        title: lang === 'fr' ? c.title_fr : c.title_en,
        tags: (lang === 'fr' ? c.tags_fr : c.tags_en) || [],
        query: c.query_url,
        image: c.image_url || 'https://images.unsplash.com/photo-1519641471654-76ce0107ad1b?auto=format&fit=crop&w=600&q=75',
      }))
    : defaultPopularCategories;

  const popularTotalPages = Math.max(1, Math.ceil(popularCategories.length / 3));
  const catScroller = useHorizontalScroller(selectedCategories.length);
  const featuredScroller = useHorizontalScroller(featured.length);
  const featuredPartsScroller = useHorizontalScroller(featuredParts.length);
  const garagesScroller = useHorizontalScroller(popularGarages.length);

  const popularBrands = meta?.brands.filter((b) => b.is_popular) ?? [];

  return (
    <div className="pb-10">
      {/* Hero Carrousel défilant (Auto + Pièces détachées) */}
      <section className="relative">
        <div className="relative h-[340px] w-full overflow-hidden sm:h-[420px]">
          {heroSlides.map((slide, idx) => (
            <div
              key={slide.title}
              className={`absolute inset-0 bg-cover bg-center transition-opacity duration-700 ${
                idx === heroSlide ? 'opacity-100' : 'pointer-events-none opacity-0'
              }`}
              style={{
                backgroundImage: `linear-gradient(90deg, rgba(18,19,22,0.82) 0%, rgba(18,19,22,0.38) 55%, rgba(18,19,22,0.45) 100%), url('${slide.image}')`,
              }}
            >
              <div className="mx-auto flex h-full max-w-[1200px] flex-col justify-center px-4 pb-16 sm:px-6">
                <h2 className="max-w-2xl text-3xl font-black tracking-tight text-white sm:text-5xl">
                  {slide.title}
                </h2>
                <p className="mt-2 max-w-xl text-sm font-medium text-gray-100 sm:text-lg">
                  {slide.subtitle}
                </p>
                <div className="mt-4">
                  <Link
                    to={slide.ctaTo}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#FA3C00] px-4 py-2 text-xs font-bold text-white shadow transition hover:bg-[#e03600] sm:text-sm"
                  >
                    <span>{slide.ctaLabel}</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            </div>
          ))}

          {/* Contrôles Carrousel Hero */}
          <button
            type="button"
            onClick={() => setHeroSlide((prev) => (prev - 1 + heroSlides.length) % heroSlides.length)}
            aria-label="Slide précédent"
            className="absolute left-3 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-black/40 text-white backdrop-blur-sm transition hover:border-[#FA3C00] hover:bg-black/60 sm:left-5 sm:h-10 sm:w-10"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => setHeroSlide((prev) => (prev + 1) % heroSlides.length)}
            aria-label="Slide suivant"
            className="absolute right-3 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-black/40 text-white backdrop-blur-sm transition hover:border-[#FA3C00] hover:bg-black/60 sm:right-5 sm:h-10 sm:w-10"
          >
            <ChevronRight className="h-5 w-5" />
          </button>

          {/* Indicateurs */}
          <div className="absolute bottom-16 left-1/2 z-10 flex -translate-x-1/2 items-center gap-2">
            {heroSlides.map((slide, idx) => (
              <button
                key={slide.title}
                type="button"
                onClick={() => setHeroSlide(idx)}
                aria-label={`Aller à la diapositive ${idx + 1}`}
                className={`h-2 rounded-full transition-all ${
                  idx === heroSlide ? 'w-7 bg-[#FA3C00]' : 'w-2 bg-white/50 hover:bg-white/80'
                }`}
              />
            ))}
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

        {/* Annonces à la une : Auto */}
        {showFeatured && (
        <section className="relative rounded-2xl border border-[#2B2D35] bg-[#1C1D22] p-5 sm:p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-xl font-bold text-white">
              {lang === 'fr' ? 'Annonces à la une : Auto' : 'Featured listings: Auto'}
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

        {/* Annonces à la une : Pièces détachées */}
        {featuredParts.length > 0 && (
        <section className="relative rounded-2xl border border-[#2B2D35] bg-[#1C1D22] p-5 sm:p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-xl font-bold text-white">
              {lang === 'fr' ? 'Annonces à la une : Pièces détachées' : 'Featured listings: Spare parts'}
            </h2>
            <Link to="/pieces-detachees" className="flex items-center gap-1 text-xs font-bold text-[#FA3C00] hover:underline">
              <span>{lang === 'fr' ? 'Tout voir' : 'See all'}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="relative">
            {featuredPartsScroller.canLeft && (
              <button
                type="button"
                onClick={() => featuredPartsScroller.scrollByDir(-1)}
                aria-label="Précédent"
                className="absolute left-1 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-[#353742] bg-[#1C1D22]/95 text-white shadow-lg transition hover:border-[#FA3C00] sm:-left-3 sm:h-10 sm:w-10"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
            )}

            <div
              ref={featuredPartsScroller.ref}
              onMouseDown={featuredPartsScroller.onMouseDown}
              onClickCapture={featuredPartsScroller.onClickCapture}
              className="flex cursor-grab select-none flex-nowrap gap-4 overflow-x-auto overscroll-x-contain active:cursor-grabbing [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              {featuredParts.map((part) => (
                <Link
                  key={part.id}
                  to={`/pieces-detachees/${part.id}`}
                  draggable={false}
                  className="group flex w-[250px] shrink-0 flex-col overflow-hidden rounded-xl border border-[#2B2D35] bg-[#131418] transition hover:border-[#FA3C00] sm:w-[265px]"
                >
                  <div className="relative h-40 overflow-hidden bg-[#18191E]">
                    <img
                      src={getSparePartImage(part)}
                      alt={part.title}
                      draggable={false}
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                    />
                    <span className="absolute left-2.5 top-2.5 rounded bg-black/70 px-2 py-0.5 text-[10px] font-bold uppercase text-white backdrop-blur-sm">
                      {part.condition === 'neuf' ? (lang === 'fr' ? 'Neuf' : 'New') : part.condition === 'reconditionne' ? (lang === 'fr' ? 'Reconditionné' : 'Refurbished') : (lang === 'fr' ? 'Occasion' : 'Used')}
                    </span>
                  </div>
                  <div className="flex flex-1 flex-col justify-between p-3.5">
                    <div>
                      <h3 className="line-clamp-2 text-sm font-bold text-white group-hover:text-[#FA3C00]">
                        {part.title}
                      </h3>
                      <p className="mt-1 text-[11px] text-gray-400">
                        {part.manufacturer || part.part_type} · {part.city}
                      </p>
                    </div>
                    <p className="mt-2.5 text-base font-black text-[#FA3C00]">
                      {formatFcfa(part.price_fcfa)}
                    </p>
                  </div>
                </Link>
              ))}
            </div>

            {featuredPartsScroller.canRight && (
              <button
                type="button"
                onClick={() => featuredPartsScroller.scrollByDir(1)}
                aria-label="Suivant"
                className="absolute right-1 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-[#353742] bg-[#1C1D22]/95 text-white shadow-lg transition hover:border-[#FA3C00] sm:-right-3 sm:h-10 sm:w-10"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            )}
          </div>
        </section>
        )}

        {/* Garages populaires */}
        {popularGarages.length > 0 && (
        <section className="relative rounded-2xl border border-[#2B2D35] bg-[#1C1D22] p-5 sm:p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-xl font-bold text-white">
              {lang === 'fr' ? 'Garages populaires' : 'Popular garages'}
            </h2>
            <Link to="/garages" className="flex items-center gap-1 text-xs font-bold text-[#FA3C00] hover:underline">
              <span>{lang === 'fr' ? 'Voir tous les garages' : 'View all garages'}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="relative">
            {garagesScroller.canLeft && (
              <button
                type="button"
                onClick={() => garagesScroller.scrollByDir(-1)}
                aria-label="Précédent"
                className="absolute left-1 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-[#353742] bg-[#1C1D22]/95 text-white shadow-lg transition hover:border-[#FA3C00] sm:-left-3 sm:h-10 sm:w-10"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
            )}

            <div
              ref={garagesScroller.ref}
              onMouseDown={garagesScroller.onMouseDown}
              onClickCapture={garagesScroller.onClickCapture}
              className="flex cursor-grab select-none flex-nowrap gap-4 overflow-x-auto overscroll-x-contain active:cursor-grabbing [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              {popularGarages.map((g, idx) => {
                const garageImages = [
                  'https://images.unsplash.com/photo-1619642751034-765dfdf7c58e?auto=format&fit=crop&w=600&q=75',
                  'https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?auto=format&fit=crop&w=600&q=75',
                  'https://images.unsplash.com/photo-1530046339160-ce3e530c7d2f?auto=format&fit=crop&w=600&q=75',
                  'https://images.unsplash.com/photo-1625047509168-a7026f36de04?auto=format&fit=crop&w=600&q=75',
                ];
                const imgSrc = g.garage_photo_path || garageImages[idx % garageImages.length];
                return (
                <Link
                  key={g.id}
                  to={`/garages?city=${encodeURIComponent(g.city || '')}`}
                  draggable={false}
                  className="group flex w-[260px] shrink-0 flex-col justify-between overflow-hidden rounded-xl border border-[#2B2D35] bg-[#131418] transition hover:border-[#FA3C00] sm:w-[275px]"
                >
                  <div>
                    <div className="relative h-32 overflow-hidden bg-[#18191E]">
                      <img
                        src={imgSrc}
                        alt={g.company_name || g.name}
                        draggable={false}
                        className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                      />
                      <span className="absolute left-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-lg bg-black/70 text-[#FA3C00] backdrop-blur-sm">
                        <Wrench className="h-4 w-4" />
                      </span>
                      {g.is_verified && (
                        <span className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-emerald-600/90 px-2 py-0.5 text-[10px] font-bold text-white backdrop-blur-sm">
                          <ShieldCheck className="h-3 w-3" />
                          {lang === 'fr' ? 'Vérifié' : 'Verified'}
                        </span>
                      )}
                    </div>
                    <div className="p-4 pb-0">
                      <h3 className="truncate text-sm font-bold text-white group-hover:text-[#FA3C00]">
                        {g.company_name || g.name}
                      </h3>
                      <p className="mt-1 flex items-center gap-1 text-xs text-gray-400">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-[#FA3C00]" />
                        <span className="truncate">{g.garage_address ? `${g.garage_address}, ` : ''}{g.city}</span>
                      </p>
                      {g.garage_specialties && (
                        <p className="mt-2 line-clamp-2 text-[11px] text-gray-300">
                          {g.garage_specialties}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="m-4 mb-3.5 mt-3 flex items-center justify-between border-t border-[#2B2D35] pt-2.5 text-[11px] font-bold text-[#FA3C00]">
                    <span>{lang === 'fr' ? 'Prendre rendez-vous' : 'Book appointment'}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </div>
                </Link>
                );
              })}
            </div>

            {garagesScroller.canRight && (
              <button
                type="button"
                onClick={() => garagesScroller.scrollByDir(1)}
                aria-label="Suivant"
                className="absolute right-1 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-[#353742] bg-[#1C1D22]/95 text-white shadow-lg transition hover:border-[#FA3C00] sm:-right-3 sm:h-10 sm:w-10"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            )}
          </div>
        </section>
        )}

        {/* Bloc Partenaire Garage (3 étapes) */}
        <section className="rounded-2xl border border-[#FA3C00]/30 bg-gradient-to-br from-[#1C1D22] via-[#18191E] to-[#231917] p-5 sm:p-7">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-xl">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FA3C00]/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#FA3C00]">
                <Wrench className="h-3.5 w-3.5" />
                {lang === 'fr' ? 'Espace Professionnels' : 'For Professionals'}
              </span>
              <h2 className="mt-2.5 text-xl font-extrabold text-white sm:text-2xl">
                {lang === 'fr'
                  ? 'Vous avez un garage ? Faites-vous enregistrer chez nous'
                  : 'Own a garage? Register with us'}
              </h2>
              <p className="mt-1.5 text-xs text-gray-300 sm:text-sm">
                {lang === 'fr'
                  ? 'Rejoignez le réseau MboaAuto.cm pour recevoir des clients, gérer vos rendez-vous et envoyer vos devis en ligne.'
                  : 'Join the MboaAuto.cm network to receive clients, manage appointments and send quotes online.'}
              </p>
            </div>
            <Link
              to={user ? '/compte?tab=profile' : '/connexion'}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#FA3C00] px-5 py-3 text-xs font-bold text-white shadow-lg transition hover:bg-[#e03600] sm:text-sm"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>{lang === 'fr' ? 'Enregistrer mon garage' : 'Register my garage'}</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-6 grid gap-3 sm:grid-cols-3 sm:gap-4">
            <div className="rounded-xl border border-[#2B2D35] bg-[#131418]/90 p-4">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#FA3C00] text-xs font-black text-white">
                  1
                </span>
                <UserPlus className="h-4 w-4 text-[#FA3C00]" />
                <h3 className="text-sm font-bold text-white">
                  {lang === 'fr' ? 'Création de compte' : 'Create account'}
                </h3>
              </div>
              <p className="mt-2 text-xs text-gray-400">
                {lang === 'fr'
                  ? 'Inscrivez-vous gratuitement et accédez à votre tableau de bord professionnel.'
                  : 'Sign up for free and access your professional dashboard.'}
              </p>
            </div>

            <div className="rounded-xl border border-[#2B2D35] bg-[#131418]/90 p-4">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#FA3C00] text-xs font-black text-white">
                  2
                </span>
                <Wrench className="h-4 w-4 text-[#FA3C00]" />
                <h3 className="text-sm font-bold text-white">
                  {lang === 'fr' ? 'Enregistrer son garage' : 'Register your garage'}
                </h3>
              </div>
              <p className="mt-2 text-xs text-gray-400">
                {lang === 'fr'
                  ? 'Ajoutez votre nom, ville, adresse, téléphone et spécialités mécaniques.'
                  : 'Add your garage name, city, address, phone and specialties.'}
              </p>
            </div>

            <div className="rounded-xl border border-[#2B2D35] bg-[#131418]/90 p-4">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#FA3C00] text-xs font-black text-white">
                  3
                </span>
                <FileText className="h-4 w-4 text-[#FA3C00]" />
                <h3 className="text-sm font-bold text-white">
                  {lang === 'fr' ? 'Création de devis' : 'Create quotes'}
                </h3>
              </div>
              <p className="mt-2 text-xs text-gray-400">
                {lang === 'fr'
                  ? 'Établissez et partagez des devis clairs avec les automobilistes et propriétaires.'
                  : 'Create and share clear repair quotes with car owners.'}
              </p>
            </div>
          </div>
        </section>

        {/* Marques populaires (avec flèche vers toutes les marques A-Z) */}
        {showBrands && (
        <section className="rounded-2xl border border-[#2B2D35] bg-[#1C1D22] p-5 sm:p-6">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="text-xl font-bold text-white">
              {lang === 'fr' ? 'Marques populaires' : 'Popular brands'}
            </h2>
            <Link
              to="/marques"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#FA3C00] hover:underline"
            >
              <span>{lang === 'fr' ? 'Toutes les marques (A-Z)' : 'All brands (A-Z)'}</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="grid grid-cols-2 divide-x divide-y divide-[#2B2D35] border border-[#2B2D35] sm:grid-cols-4">
            {popularBrands.map((brand) => (
              <Link
                key={brand.id}
                to={`/marques/${brand.slug}`}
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
        </section>
        )}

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
