import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';

export function Footer() {
  const { lang } = useApp();

  return (
    <footer className="mt-12 border-t border-[#2B2D35] bg-[#1C1D22] text-gray-300">
      <div className="mx-auto grid max-w-[1200px] gap-8 px-4 py-12 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-block h-4 w-2 rounded-xs bg-[#FA3C00]" />
            <span className="text-lg font-black text-white">
              MboaAuto<span className="text-[#FA3C00]">.cm</span>
            </span>
          </div>
          <p className="mt-3 text-xs leading-relaxed text-gray-400">
            {lang === 'fr'
              ? 'La place de marché automobile N°1 au Cameroun. Achetez et vendez vos véhicules à Douala, Yaoundé, Bafoussam et partout au pays.'
              : 'Cameroon’s #1 automotive marketplace. Buy and sell vehicles in Douala, Yaoundé, Bafoussam and nationwide.'}
          </p>
        </div>

        <div>
          <h4 className="mb-3 text-xs font-bold uppercase tracking-wider text-white">
            {lang === 'fr' ? 'Villes populaires' : 'Popular cities'}
          </h4>
          <ul className="space-y-2 text-xs text-gray-400">
            {['Douala', 'Yaoundé', 'Bafoussam', 'Garoua', 'Kribi', 'Limbé'].map((city) => (
              <li key={city}>
                <Link to={`/recherche?city=${encodeURIComponent(city)}`} className="hover:text-white">
                  {lang === 'fr' ? `Voitures à ${city}` : `Cars in ${city}`}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h4 className="mb-3 text-xs font-bold uppercase tracking-wider text-white">
            {lang === 'fr' ? 'Catégories' : 'Categories'}
          </h4>
          <ul className="space-y-2 text-xs text-gray-400">
            <li>
              <Link to="/recherche?body_type=suv" className="hover:text-white">SUV & 4x4</Link>
            </li>
            <li>
              <Link to="/recherche?vehicle_type=pickup" className="hover:text-white">Pick-up Double Cabine</Link>
            </li>
            <li>
              <Link to="/recherche?condition=import_europe" className="hover:text-white">
                {lang === 'fr' ? 'Arrivage / Import Europe' : 'Europe Imports'}
              </Link>
            </li>
            <li>
              <Link to="/recherche?fuel_type=hybride" className="hover:text-white">
                {lang === 'fr' ? 'Hybrides & Électriques' : 'Hybrid & Electric'}
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="mb-3 text-xs font-bold uppercase tracking-wider text-white">
            {lang === 'fr' ? 'Vendeurs & Contact' : 'Sellers & Contact'}
          </h4>
          <ul className="space-y-2 text-xs text-gray-400">
            <li>
              <Link to="/vendre" className="hover:text-white">
                {lang === 'fr' ? 'Déposer une annonce gratuite' : 'Post a free listing'}
              </Link>
            </li>
            <li>
              <Link to="/recherche?account_type=concessionnaire" className="hover:text-white">
                {lang === 'fr' ? 'Concessionnaires vérifiés' : 'Verified dealers'}
              </Link>
            </li>
            <li>Douala — Bonapriso / Akwa</li>
            <li>Yaoundé — Bastos / Mvan</li>
          </ul>
        </div>
      </div>

      <div className="border-t border-[#2B2D35] py-5 text-center text-xs text-gray-500">
        © {new Date().getFullYear()} MboaAuto.cm — {lang === 'fr' ? 'Tous droits réservés.' : 'All rights reserved.'}
      </div>
    </footer>
  );
}
