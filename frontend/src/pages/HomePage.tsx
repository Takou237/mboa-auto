import { ArrowRight, BatteryCharging, ChevronRight, Star, Truck, Wallet } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { HeroAiSearchBar, QuickSearchBox } from '../components/QuickSearchBox';
import { VehicleCard } from '../components/VehicleCard';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../lib/api';
import type { Vehicle } from '../types';

export function HomePage() {
  const { lang, meta } = useApp();
  const [featured, setFeatured] = useState<Vehicle[]>([]);

  useEffect(() => {
    apiRequest<{ data: Vehicle[] }>('/vehicles?featured=1&per_page=4')
      .then((res) => setFeatured(res.data))
      .catch(() => {});
  }, []);

  const selectedCategories = [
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
  ];

  const popularCategories = [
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
  ];

  const bodyTypes = [
    { title: 'SUV / Off-road', query: '/recherche?body_type=suv', image: 'https://images.unsplash.com/photo-1621007947382-bb3c3994e3fb?auto=format&fit=crop&w=400&q=75' },
    { title: 'Berline', query: '/recherche?body_type=berline', image: 'https://images.unsplash.com/photo-1623869675781-80aa31012a5a?auto=format&fit=crop&w=400&q=75' },
    { title: 'Pick-up 4x4', query: '/recherche?body_type=pickup', image: 'https://images.unsplash.com/photo-1559416523-140ddc3d238c?auto=format&fit=crop&w=400&q=75' },
    { title: 'Citadine', query: '/recherche?body_type=citadine', image: 'https://images.unsplash.com/photo-1549399542-7e3f8b79c341?auto=format&fit=crop&w=400&q=75' },
  ];

  const popularBrands = meta?.brands.filter((b) => b.is_popular) ?? [];
  const otherBrands = meta?.brands.filter((b) => !b.is_popular) ?? [];

  return (
    <div className="pb-10">
      {/* Hero Lifestyle façon mobile.de */}
      <section className="relative">
        <div
          className="relative h-[340px] w-full bg-cover bg-center sm:h-[400px]"
          style={{
            backgroundImage:
              "linear-gradient(90deg, rgba(18,19,22,0.72) 0%, rgba(18,19,22,0.25) 55%, rgba(18,19,22,0.35) 100%), url('https://images.unsplash.com/photo-1502877338535-766e1452684a?auto=format&fit=crop&w=1600&q=80')",
          }}
        >
          <div className="mx-auto flex h-full max-w-[1200px] flex-col justify-center px-4 pb-14 sm:px-6">
            <h2 className="text-3xl font-black tracking-tight text-white sm:text-5xl">
              {lang === 'fr' ? 'Sois mobile.' : 'Stay mobile.'}
            </h2>
            <p className="mt-2 max-w-xl text-sm font-medium text-gray-100 sm:text-lg">
              {lang === 'fr'
                ? 'Trouve le meilleur pour toi — sur la plus grande plateforme camerounaise'
                : 'Find what suits you best — on Cameroon’s largest car marketplace'}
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

        {/* Catégories sélectionnées */}
        <section className="rounded-2xl border border-[#2B2D35] bg-[#1C1D22] p-5 sm:p-6">
          <h2 className="mb-4 text-xl font-bold text-white">
            {lang === 'fr' ? 'Catégories sélectionnées' : 'Selected categories'}
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {selectedCategories.map((cat) => {
              const Icon = cat.icon;
              return (
                <Link
                  key={cat.title}
                  to={cat.query}
                  className={`group overflow-hidden rounded-xl border border-[#2B2D35] ${cat.tint} p-4 transition hover:border-[#FA3C00]`}
                >
                  <div className="h-28 overflow-hidden rounded-lg bg-black/20">
                    <img
                      src={cat.image}
                      alt={cat.title}
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                    />
                  </div>
                  <div className="mt-3.5 flex items-center gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/10 text-gray-200">
                      <Icon className="h-4 w-4" />
                    </span>
                    <div>
                      <h3 className="text-sm font-bold text-white group-hover:text-[#FA3C00]">{cat.title}</h3>
                      <p className="text-xs text-gray-400">{cat.subtitle}</p>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Catégories populaires */}
        <section className="rounded-2xl border border-[#2B2D35] bg-[#1C1D22] p-5 sm:p-6">
          <h2 className="mb-4 text-xl font-bold text-white">
            {lang === 'fr' ? 'Catégories populaires' : 'Popular categories'}
          </h2>
          <div className="grid gap-4 sm:grid-cols-3">
            {popularCategories.map((cat) => (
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
                  <h3 className="text-base font-bold text-white group-hover:text-[#FA3C00]">{cat.title}</h3>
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
        </section>

        {/* Types de véhicules */}
        <section className="rounded-2xl border border-[#2B2D35] bg-[#1C1D22] p-5 sm:p-6">
          <h2 className="mb-4 text-xl font-bold text-white">
            {lang === 'fr' ? 'Types de véhicules' : 'Vehicle types'}
          </h2>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {bodyTypes.map((bt) => (
              <Link
                key={bt.title}
                to={bt.query}
                className="group overflow-hidden rounded-xl border border-[#2B2D35] bg-[#131418] p-3 text-center transition hover:border-[#FA3C00]"
              >
                <div className="h-24 overflow-hidden rounded-lg">
                  <img
                    src={bt.image}
                    alt={bt.title}
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                  />
                </div>
                <h3 className="mt-3 text-sm font-bold text-white group-hover:text-[#FA3C00]">{bt.title}</h3>
              </Link>
            ))}
          </div>
        </section>

        {/* Annonces à la une */}
        <section className="rounded-2xl border border-[#2B2D35] bg-[#1C1D22] p-5 sm:p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-xl font-bold text-white">
              {lang === 'fr' ? 'Annonces à la une au Cameroun' : 'Featured listings in Cameroon'}
            </h2>
            <Link to="/recherche" className="flex items-center gap-1 text-xs font-bold text-[#FA3C00] hover:underline">
              <span>{lang === 'fr' ? 'Tout voir' : 'See all'}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {featured.map((v) => (
              <VehicleCard key={v.id} vehicle={v} />
            ))}
          </div>
        </section>

        {/* Marques populaires */}
        <section className="rounded-2xl border border-[#2B2D35] bg-[#1C1D22] p-5 sm:p-6">
          <h2 className="mb-4 text-xl font-bold text-white">
            {lang === 'fr' ? 'Marques populaires' : 'Popular brands'}
          </h2>
          <div className="grid grid-cols-2 divide-x divide-y divide-[#2B2D35] border border-[#2B2D35] sm:grid-cols-4">
            {popularBrands.map((brand) => (
              <Link
                key={brand.id}
                to={`/recherche?brand_id=${brand.id}`}
                className="flex flex-col items-center justify-center bg-[#18191E] p-4 text-center transition hover:bg-[#23252C]"
              >
                <span className="text-sm font-bold text-white">{brand.name}</span>
                <span className="mt-0.5 text-[11px] text-gray-400">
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
              <div className="grid grid-cols-2 divide-x divide-y divide-[#2B2D35] border border-[#2B2D35] sm:grid-cols-6">
                {otherBrands.map((brand) => (
                  <Link
                    key={brand.id}
                    to={`/recherche?brand_id=${brand.id}`}
                    className="flex items-center justify-center bg-[#18191E] p-3 text-xs font-semibold text-gray-200 transition hover:bg-[#23252C] hover:text-white"
                  >
                    {brand.name}
                  </Link>
                ))}
              </div>
            </>
          )}
        </section>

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
