import { Calendar, ClipboardCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { adminRequest } from '../../lib/adminApi';

interface AdminAppointment {
  id: number;
  specialty: string;
  preferred_date: string;
  message: string | null;
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled';
  client?: { id: number; name: string; phone?: string | null };
  garage?: { id: number; name: string; company_name?: string | null };
  park_vehicle?: { brand_name: string; model_name: string; plate_number?: string | null } | null;
}

interface AdminInspection {
  id: number;
  status: 'pending' | 'accepted' | 'completed' | 'cancelled';
  inspector_recommendation: string | null;
  vehicle?: { id: number; title: string; city: string };
  buyer?: { id: number; name: string };
  inspector?: { id: number; name: string; company_name?: string | null } | null;
}

export function AdminGaragesSection() {
  const [appointments, setAppointments] = useState<AdminAppointment[]>([]);
  const [inspections, setInspections] = useState<AdminInspection[]>([]);
  const [tab, setTab] = useState<'appointments' | 'inspections'>('appointments');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      adminRequest<{ appointments: AdminAppointment[] }>('/admin/appointments'),
      adminRequest<{ inspections: AdminInspection[] }>('/admin/inspections'),
    ])
      .then(([aRes, iRes]) => {
        setAppointments(aRes.appointments || []);
        setInspections(iRes.inspections || []);
      })
      .finally(() => setLoading(false));
  }, []);

  const updateAppointmentStatus = async (id: number, status: AdminAppointment['status']) => {
    const res = await adminRequest<{ appointment: AdminAppointment }>(`/admin/appointments/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    setAppointments((prev) => prev.map((a) => (a.id === id ? res.appointment : a)));
  };

  const updateInspectionStatus = async (id: number, status: AdminInspection['status']) => {
    const res = await adminRequest<{ inspection: AdminInspection }>(`/admin/inspections/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    setInspections((prev) => prev.map((i) => (i.id === id ? res.inspection : i)));
  };

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-extrabold text-white sm:text-xl">Rendez-vous Garages & Inspections</h2>
        <p className="text-xs text-gray-400">Supervisez les rendez-vous atelier et les inspections pré-achat.</p>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setTab('appointments')}
          className={`inline-flex flex-1 items-center justify-center gap-2 rounded-lg px-3.5 py-2 text-xs font-bold sm:flex-initial ${
            tab === 'appointments' ? 'bg-[#FA3C00] text-white' : 'border border-[#2B2D35] bg-[#1C1D22] text-gray-300'
          }`}
        >
          <Calendar className="h-4 w-4 shrink-0" /> Rendez-vous ({appointments.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('inspections')}
          className={`inline-flex flex-1 items-center justify-center gap-2 rounded-lg px-3.5 py-2 text-xs font-bold sm:flex-initial ${
            tab === 'inspections' ? 'bg-[#FA3C00] text-white' : 'border border-[#2B2D35] bg-[#1C1D22] text-gray-300'
          }`}
        >
          <ClipboardCheck className="h-4 w-4 shrink-0" /> Inspections ({inspections.length})
        </button>
      </div>

      {loading ? (
        <div className="rounded-xl border border-[#2B2D35] bg-[#1C1D22] p-8 text-center text-xs text-gray-400">Chargement...</div>
      ) : tab === 'appointments' ? (
        <>
          {/* Vue mobile en cartes */}
          <div className="space-y-3 md:hidden">
            {appointments.length === 0 ? (
              <div className="rounded-xl border border-[#2B2D35] bg-[#1C1D22] p-6 text-center text-xs text-gray-400">Aucun rendez-vous.</div>
            ) : appointments.map((a) => (
              <div key={a.id} className="space-y-2.5 rounded-xl border border-[#2B2D35] bg-[#1C1D22] p-4 text-xs">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="font-bold text-white">{a.client?.name || 'Client'}</p>
                    <p className="text-[11px] text-gray-400">
                      {a.park_vehicle ? `${a.park_vehicle.brand_name} ${a.park_vehicle.model_name}` : 'Véhicule non précisé'}
                    </p>
                  </div>
                  <select
                    value={a.status}
                    onChange={(e) => updateAppointmentStatus(a.id, e.target.value as AdminAppointment['status'])}
                    className="shrink-0 rounded-lg border border-[#2B2D35] bg-[#121316] px-2.5 py-1.5 text-[11px] font-semibold text-white"
                  >
                    <option value="pending">En attente</option>
                    <option value="confirmed">Confirmé</option>
                    <option value="completed">Terminé</option>
                    <option value="cancelled">Annulé</option>
                  </select>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#2B2D35] pt-2 text-[11px] text-gray-300">
                  <span>Garage : <strong className="text-white">{a.garage?.company_name || a.garage?.name}</strong></span>
                  <span className="text-gray-400">{a.specialty} · {a.preferred_date}</span>
                </div>
              </div>
            ))}
          </div>

          {/* Vue desktop en tableau */}
          <div className="hidden overflow-x-auto rounded-xl border border-[#2B2D35] bg-[#1C1D22] md:block">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#2B2D35] bg-[#141519] text-[11px] uppercase text-gray-400">
                <tr>
                  <th className="px-4 py-3">Client / Véhicule</th>
                  <th className="px-4 py-3">Garage</th>
                  <th className="px-4 py-3">Service & Date</th>
                  <th className="px-4 py-3">Statut</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#2B2D35]">
                {appointments.length === 0 ? (
                  <tr><td colSpan={4} className="px-4 py-8 text-center text-gray-400">Aucun rendez-vous.</td></tr>
                ) : appointments.map((a) => (
                  <tr key={a.id} className="hover:bg-[#23252C]/50">
                    <td className="px-4 py-3">
                      <p className="font-bold text-white">{a.client?.name || 'Client'}</p>
                      <p className="text-[11px] text-gray-400">
                        {a.park_vehicle ? `${a.park_vehicle.brand_name} ${a.park_vehicle.model_name}` : 'Véhicule non précisé'}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-gray-200">{a.garage?.company_name || a.garage?.name}</td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-white">{a.specialty}</p>
                      <p className="text-[11px] text-gray-400">{a.preferred_date}</p>
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={a.status}
                        onChange={(e) => updateAppointmentStatus(a.id, e.target.value as AdminAppointment['status'])}
                        className="rounded border border-[#2B2D35] bg-[#121316] px-2 py-1 text-[11px] font-semibold text-white"
                      >
                        <option value="pending">En attente</option>
                        <option value="confirmed">Confirmé</option>
                        <option value="completed">Terminé</option>
                        <option value="cancelled">Annulé</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <>
          {/* Vue mobile en cartes */}
          <div className="space-y-3 md:hidden">
            {inspections.length === 0 ? (
              <div className="rounded-xl border border-[#2B2D35] bg-[#1C1D22] p-6 text-center text-xs text-gray-400">Aucune inspection.</div>
            ) : inspections.map((i) => (
              <div key={i.id} className="space-y-2.5 rounded-xl border border-[#2B2D35] bg-[#1C1D22] p-4 text-xs">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="font-bold text-white">{i.vehicle?.title || `Annonce #${i.id}`}</p>
                    <p className="text-[11px] text-gray-400">{i.vehicle?.city}</p>
                  </div>
                  <select
                    value={i.status}
                    onChange={(e) => updateInspectionStatus(i.id, e.target.value as AdminInspection['status'])}
                    className="shrink-0 rounded-lg border border-[#2B2D35] bg-[#121316] px-2.5 py-1.5 text-[11px] font-semibold text-white"
                  >
                    <option value="pending">En attente</option>
                    <option value="accepted">Acceptée</option>
                    <option value="completed">Terminée</option>
                    <option value="cancelled">Annulée</option>
                  </select>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#2B2D35] pt-2 text-[11px] text-gray-300">
                  <span>Demandeur : <strong className="text-white">{i.buyer?.name}</strong></span>
                  <span className="text-gray-400">{i.inspector?.company_name || i.inspector?.name || 'À assigner'}</span>
                </div>
              </div>
            ))}
          </div>

          {/* Vue desktop en tableau */}
          <div className="hidden overflow-x-auto rounded-xl border border-[#2B2D35] bg-[#1C1D22] md:block">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#2B2D35] bg-[#141519] text-[11px] uppercase text-gray-400">
                <tr>
                  <th className="px-4 py-3">Annonce</th>
                  <th className="px-4 py-3">Demandeur</th>
                  <th className="px-4 py-3">Garage</th>
                  <th className="px-4 py-3">Statut</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#2B2D35]">
                {inspections.length === 0 ? (
                  <tr><td colSpan={4} className="px-4 py-8 text-center text-gray-400">Aucune inspection.</td></tr>
                ) : inspections.map((i) => (
                  <tr key={i.id} className="hover:bg-[#23252C]/50">
                    <td className="px-4 py-3">
                      <p className="font-bold text-white">{i.vehicle?.title || `Annonce #${i.id}`}</p>
                      <p className="text-[11px] text-gray-400">{i.vehicle?.city}</p>
                    </td>
                    <td className="px-4 py-3 text-gray-200">{i.buyer?.name}</td>
                    <td className="px-4 py-3 text-gray-300">{i.inspector?.company_name || i.inspector?.name || 'À assigner'}</td>
                    <td className="px-4 py-3">
                      <select
                        value={i.status}
                        onChange={(e) => updateInspectionStatus(i.id, e.target.value as AdminInspection['status'])}
                        className="rounded border border-[#2B2D35] bg-[#121316] px-2 py-1 text-[11px] font-semibold text-white"
                      >
                        <option value="pending">En attente</option>
                        <option value="accepted">Acceptée</option>
                        <option value="completed">Terminée</option>
                        <option value="cancelled">Annulée</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
