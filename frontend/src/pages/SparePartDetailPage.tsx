import { ArrowLeft, Eye, MapPin, MessageCircle, Phone, ShieldCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../lib/api';
import { formatFcfa } from '../lib/format';
import type { SparePart } from '../types';

export function SparePartDetailPage() {
  const { id } = useParams();
  const { lang } = useApp();
  const [part, setPart] = useState<SparePart | null>(null);
  const [similar, setSimilar] = useState<SparePart[]>([]);
  const [loading, setLoading] = useState(true);
  const [showPhone, setShowPhone] = useState(false);

  useEffect(() => {
    setLoading(true);
    apiRequest<{ spare_part: SparePart; similar: SparePart[] }>(`/spare-parts/${id}`)
      .then((res) => {
        setPart(res.spare_part);
        setSimilar(res.similar);
      })
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="mx-auto max-w-[1140px] px-4 py-16 text-center text-sm text-[#9CA3AF]">
        Chargement de la pièce...
      </div>
    );
  }

  if (!part) {
    return (
      <div className="mx-auto max-w-[1140px] px-4 py-16 text-center text-white">
        Pièce introuvable.
      </div>
    );
  }

  const sellerPhone = part.contact_phone || part.user?.phone || '+237 699 45 12 80';
  const whatsappNumber = (part.contact_phone || part.user?.whatsapp_number || part.user?.phone || '237699451280').replace(/\D+/g, '');
  const whatsappText = encodeURIComponent(
    `Bonjour, je suis intéressé par votre pièce "${part.title}" (${formatFcfa(part.price_fcfa)}) sur MboaAuto.cm.`
  );

  return (
    <div className="mx-auto max-w-[1140px] px-4 py-6 sm:px-6">
      <Link
        to="/pieces-detachees"
        className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-gray-300 hover:text-white"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Retour aux pièces détachées</span>
      </Link>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <div className="overflow-hidden rounded-xl border border-[#2B2D35] bg-[#1C1D22]">
            <img
              src={
                part.image_url ||
                'https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?auto=format&fit=crop&w=900&q=80'
              }
              alt={part.title}
              className="h-72 w-full object-cover sm:h-96"
            />
          </div>

          <div className="rounded-xl border border-[#2B2D35] bg-[#1C1D22] p-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <span className="rounded bg-[#FA3C00]/15 px-2.5 py-0.5 text-xs font-bold uppercase text-[#FA3C00]">
                  {part.manufacturer}
                </span>
                <h1 className="mt-2 text-xl font-extrabold text-white sm:text-2xl">{part.title}</h1>
                <p className="mt-1.5 flex items-center gap-3 text-xs text-[#9CA3AF]">
                  <span className="flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-[#FA3C00]" />
                    {part.city}
                    {part.neighborhood ? `, ${part.neighborhood}` : ''}
                  </span>
                  <span className="flex items-center gap-1">
                    <Eye className="h-3.5 w-3.5" />
                    {part.views_count} {lang === 'fr' ? 'vues' : 'views'}
                  </span>
                </p>
              </div>
              <div className="text-right">
                <p className="text-2xl font-extrabold text-white">{formatFcfa(part.price_fcfa)}</p>
                <p className="mt-1 text-xs font-semibold text-emerald-400">
                  Stock : {part.quantity} disponible{part.quantity > 1 ? 's' : ''}
                </p>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-4 border-t border-[#2B2D35] pt-5 text-sm sm:grid-cols-3">
              <div>
                <span className="text-xs text-[#9CA3AF]">Catégorie</span>
                <p className="font-semibold capitalize text-white">{part.part_type}</p>
              </div>
              <div>
                <span className="text-xs text-[#9CA3AF]">Référence OEM</span>
                <p className="font-semibold text-white">{part.oem_reference || '—'}</p>
              </div>
              <div>
                <span className="text-xs text-[#9CA3AF]">État</span>
                <p className="font-semibold capitalize text-white">{part.condition}</p>
              </div>
              {part.compatible_brands && part.compatible_brands.length > 0 && (
                <div className="col-span-2 sm:col-span-3">
                  <span className="text-xs text-[#9CA3AF]">Marques compatibles</span>
                  <p className="font-semibold text-white">{part.compatible_brands.join(', ')}</p>
                </div>
              )}
              {part.compatible_models && (
                <div className="col-span-2 sm:col-span-3">
                  <span className="text-xs text-[#9CA3AF]">Modèles compatibles</span>
                  <p className="font-semibold text-white">{part.compatible_models}</p>
                </div>
              )}
            </div>

            {part.description && (
              <div className="mt-5 border-t border-[#2B2D35] pt-4">
                <h2 className="mb-1.5 text-sm font-bold text-white">Description</h2>
                <p className="whitespace-pre-line text-sm text-gray-300">{part.description}</p>
              </div>
            )}
          </div>
        </div>

        <div>
          <div className="sticky top-20 rounded-xl border border-[#2B2D35] bg-[#1C1D22] p-5 shadow-lg">
            <div className="flex items-start justify-between border-b border-[#2B2D35] pb-4">
              <div>
                <span className="rounded bg-[#25262E] px-2 py-0.5 text-[11px] font-bold uppercase text-[#9CA3AF]">
                  {part.user?.account_type === 'concessionnaire' ? 'Pro / Magasin' : 'Vendeur'}
                </span>
                <h3 className="mt-1.5 text-base font-extrabold text-white">
                  {part.user?.company_name || part.user?.name || 'MboaAuto Pièces'}
                </h3>
                <p className="text-xs text-[#9CA3AF]">{part.city}</p>
              </div>
              {part.user?.is_verified && <ShieldCheck className="h-6 w-6 text-emerald-400" />}
            </div>

            <div className="mt-4 space-y-2.5">
              <a
                href={`https://wa.me/${whatsappNumber}?text=${whatsappText}`}
                target="_blank"
                rel="noreferrer"
                className="flex w-full items-center justify-center gap-2 rounded-md bg-emerald-600 py-2.5 text-sm font-bold text-white hover:bg-emerald-500"
              >
                <MessageCircle className="h-4 w-4" />
                <span>Contacter sur WhatsApp</span>
              </a>

              <button
                type="button"
                onClick={() => setShowPhone((p) => !p)}
                className="flex w-full items-center justify-center gap-2 rounded-md border border-[#2B2D35] bg-[#25262E] py-2.5 text-sm font-bold text-white hover:bg-[#2F313B]"
              >
                <Phone className="h-4 w-4 text-[#FA3C00]" />
                <span>{showPhone ? sellerPhone : 'Afficher le numéro'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {similar.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-4 text-xl font-bold text-white">Pièces similaires</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {similar.map((s) => (
              <Link
                key={s.id}
                to={`/pieces-detachees/${s.id}`}
                className="overflow-hidden rounded-xl border border-[#2B2D35] bg-[#131418] p-4 transition hover:border-[#FA3C00]"
              >
                <p className="text-[11px] font-bold uppercase text-[#FA3C00]">{s.manufacturer}</p>
                <p className="mt-1 line-clamp-1 text-sm font-bold text-white">{s.title}</p>
                <p className="mt-1.5 text-base font-extrabold text-white">{formatFcfa(s.price_fcfa)}</p>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
