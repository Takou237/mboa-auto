import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';

export function Footer() {
  const { lang, siteConfig } = useApp();
  const s = siteConfig?.settings || {};

  const siteName = String(s.site_name || 'MboaAuto');
  const siteSuffix = String(s.site_domain_suffix || '.cm');
  const description = lang === 'fr'
    ? String(s.footer_description_fr || 'La place de marché automobile N°1 au Cameroun. Achetez et vendez vos véhicules à Douala, Yaoundé, Bafoussam et partout au pays.')
    : String(s.footer_description_en || 'Cameroon’s #1 automotive marketplace. Buy and sell vehicles in Douala, Yaoundé, Bafoussam and nationwide.');
  const popularCities = Array.isArray(s.footer_popular_cities) && s.footer_popular_cities.length > 0
    ? (s.footer_popular_cities as string[])
    : ['Douala', 'Yaoundé', 'Bafoussam', 'Garoua', 'Kribi', 'Limbé'];
  const addr1 = String(s.footer_address_1 || 'Douala — Bonapriso / Akwa');
  const addr2 = String(s.footer_address_2 || 'Yaoundé — Bastos / Mvan');
  const phone = String(s.contact_phone || '');
  const email = String(s.contact_email || '');

  return (
    <footer className="mt-12 border-t border-[#2B2D35] bg-[#1C1D22] text-gray-300">
      <div className="mx-auto grid max-w-[1200px] gap-8 px-4 py-12 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-block h-4 w-2 rounded-xs bg-[#FA3C00]" />
            <span className="text-lg font-black text-white">
              {siteName}<span className="text-[#FA3C00]">{siteSuffix}</span>
            </span>
          </div>
          <p className="mt-3 text-xs leading-relaxed text-gray-400">
            {description}
          </p>
        </div>

        <div>
          <h4 className="mb-3 text-xs font-bold uppercase tracking-wider text-white">
            {lang === 'fr' ? 'Villes populaires' : 'Popular cities'}
          </h4>
          <ul className="space-y-2 text-xs text-gray-400">
            {popularCities.map((city) => (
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
            {addr1 && <li>{addr1}</li>}
            {addr2 && <li>{addr2}</li>}
            {phone && <li>{phone}</li>}
            {email && <li>{email}</li>}
          </ul>
        </div>
      </div>

      <div className="border-t border-[#2B2D35] py-5 text-center text-xs text-gray-500">
        © {new Date().getFullYear()} {siteName}{siteSuffix} — {lang === 'fr' ? 'Tous droits réservés.' : 'All rights reserved.'}
      </div>
    </footer>
  );
}
