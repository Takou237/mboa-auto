import {
  BarChart3,
  Car,
  CheckCircle2,
  ClipboardCheck,
  Cog,
  Eye,
  FileText,
  ShieldCheck,
  Users,
  Wallet,
  Wrench,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { adminRequest } from '../../lib/adminApi';
import { formatFcfa } from '../../lib/format';
import type { AdminDashboardData } from '../../types';

export function AdminDashboard() {
  const [data, setData] = useState<AdminDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    adminRequest<AdminDashboardData>('/admin/dashboard')
      .then(setData)
      .catch((err) => setError(err instanceof Error ? err.message : 'Erreur chargement dashboard'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="rounded-xl border border-[#2B2D35] bg-[#1C1D22] p-8 text-center text-sm text-gray-400">Chargement du tableau de bord...</div>;
  }

  if (error || !data) {
    return <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-6 text-sm text-red-300">{error || 'Données indisponibles.'}</div>;
  }

  const { kpis, charts, recent } = data;
  const maxCity = Math.max(1, ...charts.by_city.map((c) => c.total));
  const maxFuel = Math.max(1, ...charts.by_fuel.map((f) => f.total));

  const cards = [
    { label: 'Utilisateurs', value: kpis.users_total, sub: `${kpis.users_verified} vérifiés · ${kpis.users_garages} garages`, icon: Users, color: 'text-purple-400 bg-purple-500/15' },
    { label: 'Annonces Actives', value: kpis.vehicles_active, sub: `${kpis.vehicles_sale ?? kpis.vehicles_total} vente · ${kpis.vehicles_rent ?? 0} location · ${kpis.vehicles_heavy_machinery ?? 0} engins`, icon: Car, color: 'text-[#FA3C00] bg-[#FA3C00]/15' },
    { label: 'Pièces Détachées', value: kpis.spare_parts_active ?? 0, sub: `${kpis.spare_parts_total ?? 0} total · ${kpis.spare_parts_featured ?? 0} à la une`, icon: Cog, color: 'text-orange-400 bg-orange-500/15' },
    { label: 'Vues & Alertes', value: kpis.vehicles_views.toLocaleString('fr-FR'), sub: `${kpis.inquiries_total} messages · ${kpis.saved_searches_total ?? 0} recherches suivies`, icon: Eye, color: 'text-sky-400 bg-sky-500/15' },
    { label: 'RDV Garages', value: kpis.appointments_total, sub: `${kpis.appointments_pending} en attente`, icon: Wrench, color: 'text-amber-400 bg-amber-500/15' },
    { label: 'Inspections', value: kpis.inspections_total, sub: `${kpis.inspections_pending} en attente`, icon: ClipboardCheck, color: 'text-emerald-400 bg-emerald-500/15' },
    { label: 'Parc Auto (QR)', value: kpis.park_vehicles_total, sub: `${kpis.works_total} travaux suivis`, icon: ShieldCheck, color: 'text-indigo-400 bg-indigo-500/15' },
    { label: 'Devis (Total)', value: formatFcfa(kpis.quotes_total_fcfa), sub: `${kpis.quotes_validated}/${kpis.quotes_total} validés`, icon: FileText, color: 'text-teal-400 bg-teal-500/15' },
    { label: 'Dépenses Suivies', value: formatFcfa(kpis.expenses_total_fcfa), sub: `${kpis.brands_total} marques · ${kpis.models_total} modèles`, icon: Wallet, color: 'text-rose-400 bg-rose-500/15' },
  ];

  return (
    <div className="space-y-5 sm:space-y-6">
      <div>
        <h2 className="text-lg font-extrabold text-white sm:text-xl">Tableau de bord Administrateur</h2>
        <p className="text-xs text-gray-400">Vue globale en temps réel de la plateforme MboaAuto.cm</p>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 xl:grid-cols-4">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <div
              key={c.label}
              className="flex min-w-0 flex-col justify-between rounded-xl border border-[#2B2D35] bg-[#1C1D22] p-3 sm:p-4"
            >
              <div className="flex items-start justify-between gap-1.5 sm:gap-2">
                <div className="min-w-0">
                  <p className="truncate text-[11px] font-semibold text-gray-400 sm:text-xs">{c.label}</p>
                  <p className="mt-1 break-words text-base font-black leading-tight text-white sm:text-xl">{c.value}</p>
                </div>
                <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg sm:h-9 sm:w-9 ${c.color}`}>
                  <Icon className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                </span>
              </div>
              <p className="mt-2 line-clamp-2 text-[10px] leading-snug text-gray-400 sm:text-[11px]">{c.sub}</p>
            </div>
          );
        })}
      </div>

      {/* Graphiques de répartition */}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 rounded-xl border border-[#2B2D35] bg-[#1C1D22] p-4 sm:p-5">
          <div className="mb-4 flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-[#FA3C00]" />
            <h3 className="text-sm font-bold text-white">Annonces par ville</h3>
          </div>
          <div className="space-y-2.5">
            {charts.by_city.map((row) => (
              <div key={row.city}>
                <div className="mb-1 flex justify-between text-xs">
                  <span className="font-medium text-gray-200">{row.city}</span>
                  <span className="font-bold text-white">{row.total}</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-[#121316]">
                  <div
                    className="h-full rounded-full bg-[#FA3C00]"
                    style={{ width: `${Math.round((row.total / maxCity) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="min-w-0 rounded-xl border border-[#2B2D35] bg-[#1C1D22] p-4 sm:p-5">
          <div className="mb-4 flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
            <h3 className="text-sm font-bold text-white">Répartition par motorisation</h3>
          </div>
          <div className="space-y-2.5">
            {charts.by_fuel.map((row) => (
              <div key={row.fuel_type}>
                <div className="mb-1 flex justify-between text-xs">
                  <span className="font-medium capitalize text-gray-200">{row.fuel_type}</span>
                  <span className="font-bold text-white">{row.total}</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-[#121316]">
                  <div
                    className="h-full rounded-full bg-emerald-500"
                    style={{ width: `${Math.round((row.total / maxFuel) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Activité récente */}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 rounded-xl border border-[#2B2D35] bg-[#1C1D22] p-4 sm:p-5">
          <h3 className="mb-3 text-sm font-bold text-white">Derniers utilisateurs inscrits</h3>
          <div className="divide-y divide-[#2B2D35]">
            {recent.users.map((u) => (
              <div key={u.id} className="flex items-center justify-between gap-2 py-2.5 text-xs">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-white">{u.name}</p>
                  <p className="truncate text-gray-400">{u.email} · {u.city}</p>
                </div>
                <span className="shrink-0 rounded bg-[#2B2D35] px-2 py-0.5 text-[10px] font-bold uppercase text-gray-200">
                  {u.is_admin ? 'Admin' : u.is_garage ? 'Garage' : u.account_type}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="min-w-0 rounded-xl border border-[#2B2D35] bg-[#1C1D22] p-4 sm:p-5">
          <h3 className="mb-3 text-sm font-bold text-white">Dernières annonces publiées</h3>
          <div className="divide-y divide-[#2B2D35]">
            {recent.vehicles.map((v) => (
              <div key={v.id} className="flex items-center justify-between gap-2 py-2.5 text-xs">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-white">{v.title}</p>
                  <p className="truncate text-gray-400">{v.city} · {formatFcfa(v.price_fcfa)}</p>
                </div>
                <span className={`shrink-0 rounded px-2 py-0.5 text-[10px] font-bold uppercase ${
                  v.status === 'active' ? 'bg-emerald-500/20 text-emerald-300' : 'bg-gray-500/20 text-gray-300'
                }`}>
                  {v.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
