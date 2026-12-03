import { Mail, Phone } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatFcfa } from '../../lib/format';
import type { Inquiry } from '../../types';

export function InquiriesSection({ inquiries }: { inquiries: Inquiry[] }) {
  return (
    <div className="rounded-2xl border border-[#2B2D35] bg-[#16171C] p-6 sm:p-8">
      <h1 className="text-2xl font-extrabold text-white">Mes demandes</h1>
      <p className="mt-1.5 text-xs text-gray-400">
        Vous trouverez ici vos demandes de renseignements aux vendeurs et les messages des personnes intéressées.
      </p>

      {inquiries.length === 0 ? (
        <div className="mx-auto max-w-sm py-16 text-center">
          <div className="relative mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-purple-500/10 text-purple-300">
            <Mail className="h-8 w-8" />
            <span className="absolute right-2 top-2 h-2.5 w-2.5 rounded-full bg-[#FA3C00]" />
          </div>
          <h2 className="text-base font-extrabold text-white">Aucune demande pour le moment.</h2>
          <p className="mt-2 text-xs leading-relaxed text-gray-400">
            Une fois en contact avec un vendeur ou un acheteur potentiel, vous trouverez tous les messages ici.
          </p>
        </div>
      ) : (
        <div className="mt-6 space-y-3">
          {inquiries.map((inq) => (
            <div key={inq.id} className="rounded-xl border border-[#2B2D35] bg-[#1B1C22] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-bold text-white">{inq.sender_name}</p>
                  <a
                    href={`tel:${inq.sender_phone}`}
                    className="mt-0.5 inline-flex items-center gap-1 text-xs font-semibold text-[#FA3C00] hover:underline"
                  >
                    <Phone className="h-3 w-3" />
                    <span>{inq.sender_phone}</span>
                  </a>
                </div>
                {inq.vehicle && (
                  <Link
                    to={`/vehicule/${inq.vehicle.id}`}
                    className="rounded-lg border border-[#2B2D35] bg-[#16171C] px-3 py-1.5 text-xs font-semibold text-gray-200 hover:border-[#FA3C00]"
                  >
                    {inq.vehicle.title} — {formatFcfa(inq.vehicle.price_fcfa)}
                  </Link>
                )}
              </div>
              <p className="mt-3 text-xs leading-relaxed text-gray-300">{inq.message}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
