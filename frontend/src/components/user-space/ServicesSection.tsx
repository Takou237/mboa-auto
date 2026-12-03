import { Calendar, CheckCircle2, ClipboardCheck, Mic, Square } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { apiRequest } from '../../lib/api';
import { DARK_INPUT_CLS, getWorkCategoryLabel } from '../../lib/userSpace';
import type { ParkVehicle, User, VehicleConstat } from '../../types';

interface Appointment {
  id: number;
  garage_id: number;
  client_id: number;
  specialty: string;
  preferred_date: string;
  message: string | null;
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled';
  garage?: User;
  client?: User;
  park_vehicle?: ParkVehicle | null;
  parkVehicle?: ParkVehicle | null;
}

interface Inspection {
  id: number;
  vehicle_id: number;
  buyer_id: number;
  inspector_id: number | null;
  status: 'pending' | 'in_progress' | 'completed' | 'cancelled';
  buyer_notes: string | null;
  inspector_recommendation: 'recommended' | 'with_reserves' | 'not_recommended' | null;
  completed_at: string | null;
  vehicle?: { id: number; title: string; price_fcfa: number; city: string; year: number };
  buyer?: User;
  inspector?: User;
  constat?: VehicleConstat | null;
}

export function ServicesSection({ currentUserId }: { currentUserId: number }) {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [myInspections, setMyInspections] = useState<Inspection[]>([]);
  const [missions, setMissions] = useState<Inspection[]>([]);
  const [loading, setLoading] = useState(true);

  const [completingId, setCompletingId] = useState<number | null>(null);
  const [reportTitle, setReportTitle] = useState('');
  const [reportDesc, setReportDesc] = useState('');
  const [recommendation, setRecommendation] = useState<'recommended' | 'with_reserves' | 'not_recommended'>('recommended');
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [audioPreview, setAudioPreview] = useState<string | null>(null);
  const [recording, setRecording] = useState(false);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [appRes, inspRes] = await Promise.all([
        apiRequest<{ appointments: Appointment[] }>('/appointments'),
        apiRequest<{ my_requests: Inspection[]; inspector_missions: Inspection[] }>('/inspections'),
      ]);
      setAppointments(appRes.appointments);
      setMyInspections(inspRes.my_requests);
      setMissions(inspRes.inspector_missions);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const updateAppointmentStatus = async (id: number, status: Appointment['status']) => {
    await apiRequest(`/appointments/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    loadAll();
  };

  const startRec = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      chunksRef.current = [];
      rec.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      rec.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        setAudioFile(new File([blob], `inspection-${Date.now()}.webm`, { type: 'audio/webm' }));
        setAudioPreview(URL.createObjectURL(blob));
      };
      rec.start();
      recorderRef.current = rec;
      setRecording(true);
    } catch {
      // ignore
    }
  };

  const stopRec = () => {
    recorderRef.current?.stop();
    setRecording(false);
  };

  const submitInspection = async (e: React.FormEvent, inspectionId: number) => {
    e.preventDefault();
    const fd = new FormData();
    fd.append('title', reportTitle);
    if (reportDesc) fd.append('description', reportDesc);
    fd.append('inspector_recommendation', recommendation);
    if (audioFile) fd.append('audio', audioFile);

    await apiRequest(`/inspections/${inspectionId}/complete`, { method: 'POST', body: fd });
    setCompletingId(null);
    setReportTitle('');
    setReportDesc('');
    setAudioFile(null);
    setAudioPreview(null);
    loadAll();
  };

  const recBadge = (rec: Inspection['inspector_recommendation']) => {
    if (rec === 'recommended') return <span className="rounded bg-emerald-500/20 px-2 py-0.5 text-[11px] font-bold text-emerald-400">Recommandé</span>;
    if (rec === 'with_reserves') return <span className="rounded bg-orange-500/20 px-2 py-0.5 text-[11px] font-bold text-orange-400">Avec réserves</span>;
    if (rec === 'not_recommended') return <span className="rounded bg-red-500/20 px-2 py-0.5 text-[11px] font-bold text-red-400">Déconseillé</span>;
    return null;
  };

  if (loading) return <p className="py-8 text-center text-sm text-[#9CA3AF]">Chargement...</p>;

  return (
    <div className="space-y-6">
      {/* Rendez-vous */}
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <Calendar className="h-5 w-5 text-[#FA3C00]" />
          <h2 className="text-lg font-extrabold text-white">Rendez-vous Garages ({appointments.length})</h2>
        </div>
        {appointments.length === 0 ? (
          <p className="rounded-xl border border-[#2B2D35] bg-[#1C1D22] p-6 text-center text-xs text-[#9CA3AF]">
            Aucun rendez-vous pour le moment. Consultez l’annuaire des garages pour prendre RDV.
          </p>
        ) : (
          appointments.map((a) => {
            const isGarage = a.garage_id === currentUserId;
            const pv = a.park_vehicle || a.parkVehicle;
            return (
              <div key={a.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#2B2D35] bg-[#1C1D22] p-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded bg-[#25262E] px-2 py-0.5 text-[11px] font-bold text-[#FA3C00]">
                      {getWorkCategoryLabel(a.specialty)}
                    </span>
                    <span className="text-xs font-bold text-white">
                      {new Date(a.preferred_date).toLocaleString('fr-FR')}
                    </span>
                  </div>
                  <p className="mt-1 text-sm font-bold text-white">
                    {isGarage ? `Client : ${a.client?.name}` : `Garage : ${a.garage?.company_name || a.garage?.name}`}
                  </p>
                  {pv && (
                    <p className="text-xs text-[#9CA3AF]">
                      Véhicule : {pv.brand_name} {pv.model_name} ({pv.vehicle_code})
                    </p>
                  )}
                  {a.message && <p className="mt-1 text-xs text-gray-400">{a.message}</p>}
                </div>
                <select
                  value={a.status}
                  onChange={(e) => updateAppointmentStatus(a.id, e.target.value as Appointment['status'])}
                  className="rounded-md border border-[#2B2D35] bg-[#141519] px-2.5 py-1.5 text-xs font-bold text-white"
                >
                  <option value="pending">En attente</option>
                  <option value="confirmed">Confirmé</option>
                  <option value="completed">Terminé</option>
                  <option value="cancelled">Annulé</option>
                </select>
              </div>
            );
          })
        )}
      </div>

      {/* Mes demandes d'inspection pré-achat */}
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <ClipboardCheck className="h-5 w-5 text-purple-400" />
          <h2 className="text-lg font-extrabold text-white">Mes inspections pré-achat ({myInspections.length})</h2>
        </div>
        {myInspections.length === 0 ? (
          <p className="rounded-xl border border-[#2B2D35] bg-[#1C1D22] p-6 text-center text-xs text-[#9CA3AF]">
            Aucune demande d’inspection pré-achat effectuée.
          </p>
        ) : (
          myInspections.map((insp) => (
            <div key={insp.id} className="rounded-xl border border-[#2B2D35] bg-[#1C1D22] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-white">{insp.vehicle?.title}</h3>
                <div className="flex items-center gap-2">
                  {recBadge(insp.inspector_recommendation)}
                  <span className="rounded bg-[#25262E] px-2 py-0.5 text-[11px] font-bold text-gray-300">{insp.status}</span>
                </div>
              </div>
              {insp.constat && (
                <div className="mt-3 rounded-lg bg-[#141519] p-3">
                  <p className="text-xs font-bold text-purple-300">{insp.constat.title}</p>
                  {insp.constat.description && <p className="mt-1 text-xs text-gray-300">{insp.constat.description}</p>}
                  {insp.constat.audio_path && <audio controls src={insp.constat.audio_path} className="mt-2 h-9 w-full max-w-md" />}
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {/* Missions d'inspection disponibles / assignées */}
      {missions.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-emerald-400" />
            <h2 className="text-lg font-extrabold text-white">Missions d’inspection à réaliser ({missions.length})</h2>
          </div>
          {missions.map((m) => (
            <div key={m.id} className="rounded-xl border border-[#2B2D35] bg-[#1C1D22] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-white">
                    {m.vehicle?.title} ({m.vehicle?.city})
                  </h3>
                  <p className="text-xs text-[#9CA3AF]">Demandé par : {m.buyer?.name}</p>
                  {m.buyer_notes && <p className="mt-1 text-xs text-gray-300">Notes : {m.buyer_notes}</p>}
                </div>
                {m.status !== 'completed' && (
                  <button
                    type="button"
                    onClick={() => setCompletingId(completingId === m.id ? null : m.id)}
                    className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-500"
                  >
                    Rédiger le rapport
                  </button>
                )}
              </div>

              {completingId === m.id && (
                <form onSubmit={(e) => submitInspection(e, m.id)} className="mt-4 space-y-3 border-t border-[#2B2D35] pt-3">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <input
                      type="text"
                      required
                      placeholder="Titre du rapport d'inspection"
                      value={reportTitle}
                      onChange={(e) => setReportTitle(e.target.value)}
                      className={DARK_INPUT_CLS}
                    />
                    <select
                      value={recommendation}
                      onChange={(e) => setRecommendation(e.target.value as typeof recommendation)}
                      className={DARK_INPUT_CLS}
                    >
                      <option value="recommended">Recommandé à l’achat</option>
                      <option value="with_reserves">Achat avec réserves</option>
                      <option value="not_recommended">Déconseillé</option>
                    </select>
                  </div>
                  <textarea
                    rows={2}
                    placeholder="Observations détaillées (moteur, carrosserie, papiers)..."
                    value={reportDesc}
                    onChange={(e) => setReportDesc(e.target.value)}
                    className={DARK_INPUT_CLS}
                  />
                  <div className="flex flex-wrap items-center gap-2">
                    {!recording ? (
                      <button
                        type="button"
                        onClick={startRec}
                        className="inline-flex items-center gap-1 rounded-md bg-purple-600 px-3 py-1.5 text-xs font-bold text-white"
                      >
                        <Mic className="h-3.5 w-3.5" /> Vocal
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={stopRec}
                        className="inline-flex items-center gap-1 rounded-md bg-red-600 px-3 py-1.5 text-xs font-bold text-white animate-pulse"
                      >
                        <Square className="h-3.5 w-3.5" /> Arrêter
                      </button>
                    )}
                    {audioPreview && <audio controls src={audioPreview} className="h-8" />}
                  </div>
                  <button type="submit" className="rounded-lg bg-[#FA3C00] px-4 py-2 text-xs font-bold text-white">
                    Envoyer le rapport au client
                  </button>
                </form>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
