import {
  ArrowLeft,
  Calendar,
  Car,
  Check,
  Copy,
  Download,
  Edit3,
  ExternalLink,
  FileText,
  Mic,
  Plus,
  Printer,
  QrCode,
  Tag,
  Trash2,
  Wallet,
  Wrench,
  X,
} from 'lucide-react';
import QRCode from 'qrcode';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { apiRequest } from '../../lib/api';
import { formatFcfa, formatKm } from '../../lib/format';
import { DARK_INPUT_CLS, getExpiryBadge, getWorkCategoryLabel, printQuotePdf } from '../../lib/userSpace';
import type { Expense, ParkVehicle, Quote, QuoteItem, VehicleConstat } from '../../types';
import { AddParkVehicleModal } from './AddParkVehicleModal';

interface ParkVehicleDetailPayload {
  vehicle: ParkVehicle;
  validated_quotes: Quote[];
  replaced_parts: QuoteItem[];
  constats: VehicleConstat[];
  expenses: Expense[];
}

interface ParkSectionProps {
  clientCode?: string;
}

const emptyForm = {
  brand_name: '',
  model_name: '',
  plate_number: '',
  year: '',
  mileage_km: '',
  fuel_type: 'essence',
  transmission: 'automatique',
  color: '',
  vin: '',
  insurance_expires_at: '',
  technical_visit_expires_at: '',
  vignette_expires_at: '',
  next_oil_change_date: '',
  next_oil_change_km: '',
  notes: '',
};

export function ParkSection({ clientCode }: ParkSectionProps) {
  const { refreshNotifications } = useApp();
  const navigate = useNavigate();
  const [vehicles, setVehicles] = useState<ParkVehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState<ParkVehicle | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const [detail, setDetail] = useState<ParkVehicleDetailPayload | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailTab, setDetailTab] = useState<'quotes' | 'parts' | 'constats' | 'expenses'>('quotes');
  const [payingQuoteId, setPayingQuoteId] = useState<number | null>(null);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [quickMileage, setQuickMileage] = useState('');
  const [mileageSaved, setMileageSaved] = useState(false);
  const [qrVehicle, setQrVehicle] = useState<ParkVehicle | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');

  const openQrModal = async (v: ParkVehicle) => {
    setQrVehicle(v);
    setQrDataUrl('');
    const url = `${window.location.origin}/parc-auto/${v.vehicle_code}`;
    try {
      const dataUrl = await QRCode.toDataURL(url, {
        width: 320,
        margin: 2,
        color: { dark: '#111827', light: '#FFFFFF' },
      });
      setQrDataUrl(dataUrl);
    } catch {
      // ignore QR generation error
    }
  };

  const printQrCode = () => {
    if (!qrVehicle || !qrDataUrl) return;
    const publicUrl = `${window.location.origin}/parc-auto/${qrVehicle.vehicle_code}`;
    const win = window.open('', '_blank', 'width=480,height=640');
    if (!win) return;
    win.document.write(`
      <html>
        <head><title>QR Code ${qrVehicle.vehicle_code}</title></head>
        <body style="font-family: Arial, sans-serif; text-align: center; padding: 32px;">
          <h2 style="margin: 0 0 4px;">${qrVehicle.brand_name} ${qrVehicle.model_name} ${qrVehicle.year || ''}</h2>
          <p style="margin: 0 0 16px; color: #555;">Code : <strong>${qrVehicle.vehicle_code}</strong>${qrVehicle.plate_number ? ' • ' + qrVehicle.plate_number : ''}</p>
          <img src="${qrDataUrl}" style="width: 240px; height: 240px; border: 1px solid #ddd; border-radius: 12px; padding: 8px;" />
          <p style="margin: 16px 0 4px; font-size: 13px; color: #333;">Scannez ce QR Code pour consulter l’historique d’entretien MboaAuto</p>
          <p style="margin: 0; font-size: 11px; color: #777; word-break: break-all;">${publicUrl}</p>
          <script>window.onload = () => { window.print(); };</script>
        </body>
      </html>
    `);
    win.document.close();
  };

  const qrModal = qrVehicle ? (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4" onClick={() => setQrVehicle(null)}>
      <div
        className="w-full max-w-md rounded-2xl border border-[#2B2D35] bg-[#1C1D22] p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-lg font-extrabold text-white">QR Code du véhicule</h3>
            <p className="text-xs text-[#9CA3AF]">
              {qrVehicle.brand_name} {qrVehicle.model_name} • {qrVehicle.vehicle_code}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setQrVehicle(null)}
            className="rounded-lg p-1 text-gray-400 hover:bg-[#25262E] hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 flex flex-col items-center rounded-xl bg-white p-5">
          {qrDataUrl ? (
            <img src={qrDataUrl} alt={`QR ${qrVehicle.vehicle_code}`} className="h-52 w-52" />
          ) : (
            <div className="flex h-52 w-52 items-center justify-center text-xs text-gray-500">Génération...</div>
          )}
          <p className="mt-2 text-xs font-bold text-gray-900">{qrVehicle.vehicle_code}</p>
          <p className="text-[11px] text-gray-500">Carnet d’entretien & interventions MboaAuto</p>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2.5 text-xs">
          <button
            type="button"
            onClick={() => copyText(`${window.location.origin}/parc-auto/${qrVehicle.vehicle_code}`)}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#2B2D35] bg-[#131418] px-3 py-2 font-semibold text-gray-200 hover:border-white"
          >
            {copiedCode === `${window.location.origin}/parc-auto/${qrVehicle.vehicle_code}` ? (
              <Check className="h-3.5 w-3.5 text-emerald-400" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
            Copier le lien
          </button>

          <a
            href={qrDataUrl || '#'}
            download={`qr-${qrVehicle.vehicle_code}.png`}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#2B2D35] bg-[#131418] px-3 py-2 font-semibold text-gray-200 hover:border-white"
          >
            <Download className="h-3.5 w-3.5" />
            Télécharger PNG
          </a>

          <button
            type="button"
            onClick={printQrCode}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#2B2D35] bg-[#131418] px-3 py-2 font-semibold text-gray-200 hover:border-white"
          >
            <Printer className="h-3.5 w-3.5" />
            Imprimer
          </button>

          <button
            type="button"
            onClick={() => {
              const code = qrVehicle.vehicle_code;
              setQrVehicle(null);
              navigate(`/parc-auto/${code}`);
            }}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#FA3C00] px-3 py-2 font-bold text-white hover:bg-[#D93400]"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Ouvrir la fiche
          </button>
        </div>
      </div>
    </div>
  ) : null;

  const loadVehicles = async () => {
    setLoading(true);
    try {
      const res = await apiRequest<{ vehicles: ParkVehicle[] }>('/park/vehicles');
      setVehicles(res.vehicles);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadVehicles();
  }, []);

  const openDetail = async (vehicleId: number) => {
    setDetailLoading(true);
    try {
      const res = await apiRequest<ParkVehicleDetailPayload>(`/park/vehicles/${vehicleId}`);
      setDetail(res);
      setQuickMileage(String(res.vehicle.mileage_km ?? 0));
      setMileageSaved(false);
      setDetailTab('quotes');
    } catch {
      // ignore
    } finally {
      setDetailLoading(false);
    }
  };

  const handleQuickMileage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!detail) return;
    const res = await apiRequest<{ vehicle: ParkVehicle }>(`/park/vehicles/${detail.vehicle.id}/mileage`, {
      method: 'PATCH',
      body: JSON.stringify({ mileage_km: Number(quickMileage) }),
    });
    setDetail({ ...detail, vehicle: res.vehicle });
    setMileageSaved(true);
    loadVehicles();
    refreshNotifications();
  };

  const copyText = (val: string) => {
    navigator.clipboard?.writeText(val);
    setCopiedCode(val);
    setTimeout(() => setCopiedCode(null), 1800);
  };

  const sellParkVehicle = (v: ParkVehicle) => {
    const params = new URLSearchParams({
      park_vehicle_id: String(v.id),
      brand_name: v.brand_name,
      model_name: v.model_name,
      year: v.year ? String(v.year) : '',
      mileage_km: String(v.mileage_km ?? 0),
      fuel_type: v.fuel_type || 'essence',
      transmission: v.transmission || 'automatique',
    });
    navigate(`/vendre?${params.toString()}`);
  };

  const openAddForm = () => {
    setShowAddModal(true);
  };

  const openEditForm = (v: ParkVehicle) => {
    setEditingVehicle(v);
    setForm({
      brand_name: v.brand_name || '',
      model_name: v.model_name || '',
      plate_number: v.plate_number || '',
      year: v.year ? String(v.year) : '',
      mileage_km: String(v.mileage_km ?? 0),
      fuel_type: v.fuel_type || 'essence',
      transmission: v.transmission || 'automatique',
      color: v.color || '',
      vin: v.vin || '',
      insurance_expires_at: v.insurance_expires_at?.slice(0, 10) || '',
      technical_visit_expires_at: v.technical_visit_expires_at?.slice(0, 10) || '',
      vignette_expires_at: v.vignette_expires_at?.slice(0, 10) || '',
      next_oil_change_date: v.next_oil_change_date?.slice(0, 10) || '',
      next_oil_change_km: v.next_oil_change_km ? String(v.next_oil_change_km) : '',
      notes: v.notes || '',
    });
    setPhotoFile(null);
    setError('');
    setShowForm(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      if (editingVehicle && !photoFile) {
        await apiRequest(`/park/vehicles/${editingVehicle.id}`, {
          method: 'PUT',
          body: JSON.stringify({
            ...form,
            year: form.year ? Number(form.year) : null,
            mileage_km: form.mileage_km ? Number(form.mileage_km) : 0,
            next_oil_change_km: form.next_oil_change_km ? Number(form.next_oil_change_km) : null,
            insurance_expires_at: form.insurance_expires_at || null,
            technical_visit_expires_at: form.technical_visit_expires_at || null,
            vignette_expires_at: form.vignette_expires_at || null,
            next_oil_change_date: form.next_oil_change_date || null,
          }),
        });
      } else {
        const fd = new FormData();
        Object.entries(form).forEach(([k, val]) => {
          if (val !== '') fd.append(k, val);
        });
        if (photoFile) fd.append('photo', photoFile);
        if (editingVehicle) {
          fd.append('_method', 'PUT');
          await apiRequest(`/park/vehicles/${editingVehicle.id}`, { method: 'POST', body: fd });
        } else {
          await apiRequest('/park/vehicles', { method: 'POST', body: fd });
        }
      }
      setShowForm(false);
      await loadVehicles();
      if (detail && editingVehicle && detail.vehicle.id === editingVehicle.id) {
        await openDetail(editingVehicle.id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors de la sauvegarde.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Supprimer ce véhicule de votre parc ?')) return;
    await apiRequest(`/park/vehicles/${id}`, { method: 'DELETE' });
    if (detail?.vehicle.id === id) setDetail(null);
    loadVehicles();
  };

  const handleAddPayment = async (quoteId: number) => {
    const amount = Number(paymentAmount);
    if (!amount || amount <= 0) return;
    await apiRequest(`/quotes/${quoteId}/payment`, {
      method: 'POST',
      body: JSON.stringify({ amount_fcfa: amount }),
    });
    setPayingQuoteId(null);
    setPaymentAmount('');
    if (detail) openDetail(detail.vehicle.id);
  };

  if (detailLoading) {
    return <p className="py-10 text-center text-sm text-[#9CA3AF]">Chargement du dossier véhicule...</p>;
  }

  if (detail) {
    const v = detail.vehicle;
    return (
      <div className="space-y-5">
        {qrModal}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setDetail(null)}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#9CA3AF] hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            Retour à Mon Parc
          </button>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => copyText(v.vehicle_code)}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#6D28D9]/50 bg-[#6D28D9]/15 px-3 py-1.5 text-xs font-bold text-purple-300 hover:bg-[#6D28D9]/25"
            >
              {copiedCode === v.vehicle_code ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              Code véhicule : {v.vehicle_code}
            </button>
            <button
              type="button"
              onClick={() => openQrModal(v)}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#FA3C00]/50 bg-[#FA3C00]/15 px-3 py-1.5 text-xs font-bold text-[#FA3C00] hover:bg-[#FA3C00]/25"
            >
              <QrCode className="h-3.5 w-3.5" />
              QR Code
            </button>
            <button
              type="button"
              onClick={() => openEditForm(v)}
              className="inline-flex items-center gap-1 rounded-md border border-[#2B2D35] bg-[#25262E] px-3 py-1.5 text-xs font-semibold text-gray-200 hover:bg-[#2F313B]"
            >
              <Edit3 className="h-3.5 w-3.5" />
              Modifier
            </button>
            <button
              type="button"
              onClick={() => sellParkVehicle(v)}
              className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-500"
            >
              <Tag className="h-3.5 w-3.5" />
              Mettre en vente
            </button>
          </div>
        </div>

        {/* En-tête fiche véhicule */}
        <div className="rounded-xl border border-[#2B2D35] bg-[#1C1D22] p-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <div className="flex h-24 w-32 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[#141519]">
              {v.photo_path ? (
                <img src={v.photo_path} alt={`${v.brand_name} ${v.model_name}`} className="h-full w-full object-cover" />
              ) : (
                <Car className="h-10 w-10 text-gray-600" />
              )}
            </div>
            <div className="flex-1">
              <h2 className="text-xl font-extrabold text-white">
                {v.brand_name} {v.model_name} {v.year ? `(${v.year})` : ''}
              </h2>
              <p className="mt-1 text-xs text-[#9CA3AF]">
                Immatriculation : <strong className="text-white">{v.plate_number || 'Non renseignée'}</strong> •{' '}
                {formatKm(v.mileage_km)} • {v.fuel_type} • {v.transmission}
              </p>
              {clientCode && (
                <p className="mt-1.5 text-xs text-purple-300">
                  Pour demander un devis à un mécanicien, donnez-lui votre Code Client <strong>{clientCode}</strong> et le
                  Code Véhicule <strong>{v.vehicle_code}</strong>.
                </p>
              )}
              <div className="mt-3 flex flex-wrap gap-2 text-[11px]">
                {v.insurance_expires_at && (
                  <span className={`rounded px-2 py-0.5 font-semibold ${getExpiryBadge(v.insurance_expires_at)?.cls}`}>
                    Assurance : {getExpiryBadge(v.insurance_expires_at)?.label}
                  </span>
                )}
                {v.technical_visit_expires_at && (
                  <span className={`rounded px-2 py-0.5 font-semibold ${getExpiryBadge(v.technical_visit_expires_at)?.cls}`}>
                    Visite technique : {getExpiryBadge(v.technical_visit_expires_at)?.label}
                  </span>
                )}
                {v.vignette_expires_at && (
                  <span className={`rounded px-2 py-0.5 font-semibold ${getExpiryBadge(v.vignette_expires_at)?.cls}`}>
                    Vignette : {getExpiryBadge(v.vignette_expires_at)?.label}
                  </span>
                )}
                {v.next_oil_change_km && (
                  <span
                    className={`rounded px-2 py-0.5 font-semibold ${
                      v.next_oil_change_km - v.mileage_km <= 500
                        ? 'border border-orange-500/30 bg-orange-500/20 text-orange-400'
                        : 'border border-emerald-500/20 bg-emerald-500/15 text-emerald-400'
                    }`}
                  >
                    Vidange : {formatKm(v.next_oil_change_km)}
                  </span>
                )}
              </div>
              <form onSubmit={handleQuickMileage} className="mt-3 flex flex-wrap items-center gap-2">
                <label className="text-[11px] font-bold text-[#9CA3AF]">Mise à jour km :</label>
                <input
                  type="number"
                  min={0}
                  value={quickMileage}
                  onChange={(e) => {
                    setQuickMileage(e.target.value);
                    setMileageSaved(false);
                  }}
                  className="w-32 rounded-md border border-[#2B2D35] bg-[#141519] px-2.5 py-1 text-xs text-white"
                />
                <button
                  type="submit"
                  className="rounded-md bg-[#25262E] px-2.5 py-1 text-xs font-bold text-white hover:bg-[#FA3C00]"
                >
                  Actualiser
                </button>
                {mileageSaved && <span className="text-[11px] font-semibold text-emerald-400">Kilométrage enregistré</span>}
              </form>
            </div>
          </div>
        </div>

        {/* Sous-onglets dossier véhicule */}
        <div className="flex flex-wrap gap-2 border-b border-[#2B2D35] pb-2">
          {[
            { id: 'quotes' as const, label: `Devis & Factures (${detail.validated_quotes.length})`, icon: FileText },
            { id: 'parts' as const, label: `Pièces changées (${detail.replaced_parts.length})`, icon: Wrench },
            { id: 'constats' as const, label: `Constats (${detail.constats.length})`, icon: Mic },
            { id: 'expenses' as const, label: `Dépenses (${detail.expenses.length})`, icon: Wallet },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setDetailTab(t.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition ${
                  detailTab === t.id
                    ? 'bg-[#FA3C00] text-white'
                    : 'bg-[#1C1D22] text-[#9CA3AF] hover:bg-[#25262E] hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>

        {detailTab === 'quotes' && (
          <div className="space-y-3">
            {detail.validated_quotes.length === 0 ? (
              <p className="rounded-xl border border-[#2B2D35] bg-[#1C1D22] p-6 text-center text-sm text-[#9CA3AF]">
                Aucun devis validé pour ce véhicule pour le moment.
              </p>
            ) : (
              detail.validated_quotes.map((q) => {
                const remaining = Math.max(0, q.total_fcfa - q.advance_paid_fcfa);
                return (
                  <div key={q.id} className="rounded-xl border border-[#2B2D35] bg-[#1C1D22] p-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-bold text-[#FA3C00]">{q.quote_number}</span>
                          <span className="rounded bg-[#25262E] px-2 py-0.5 text-[11px] font-semibold text-gray-300">
                            {getWorkCategoryLabel(q.work_category)}
                          </span>
                          <span
                            className={`rounded px-2 py-0.5 text-[11px] font-bold ${
                              q.payment_status === 'paid'
                                ? 'bg-emerald-500/20 text-emerald-400'
                                : q.payment_status === 'partial'
                                  ? 'bg-orange-500/20 text-orange-400'
                                  : 'bg-red-500/20 text-red-400'
                            }`}
                          >
                            {q.payment_status === 'paid' ? 'Soldé' : q.payment_status === 'partial' ? 'Avance versée' : 'Non payé'}
                          </span>
                        </div>
                        <h3 className="mt-1 text-base font-bold text-white">{q.title}</h3>
                        <p className="text-xs text-[#9CA3AF]">
                          Par : {q.author?.company_name || q.author?.name} • Validé le{' '}
                          {q.validated_at ? new Date(q.validated_at).toLocaleDateString('fr-FR') : '-'}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-base font-extrabold text-white">{formatFcfa(q.total_fcfa)}</p>
                        <p className="text-xs text-emerald-400">Avance : {formatFcfa(q.advance_paid_fcfa)}</p>
                        {remaining > 0 && <p className="text-xs text-orange-400">Reste : {formatFcfa(remaining)}</p>}
                      </div>
                    </div>

                    <div className="mt-3 flex flex-wrap gap-2 border-t border-[#2B2D35] pt-3">
                      <button
                        type="button"
                        onClick={() => printQuotePdf(q)}
                        className="inline-flex items-center gap-1 rounded-md border border-[#2B2D35] bg-[#25262E] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#2F313B]"
                      >
                        <FileText className="h-3.5 w-3.5 text-[#FA3C00]" />
                        Télécharger / Imprimer PDF
                      </button>
                      {remaining > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            setPayingQuoteId(payingQuoteId === q.id ? null : q.id);
                            setPaymentAmount(String(remaining));
                          }}
                          className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-500"
                        >
                          <Wallet className="h-3.5 w-3.5" />
                          Ajouter un versement
                        </button>
                      )}
                    </div>

                    {payingQuoteId === q.id && (
                      <div className="mt-3 flex flex-wrap items-center gap-2 rounded-lg bg-[#141519] p-3">
                        <input
                          type="number"
                          min={1}
                          max={remaining}
                          value={paymentAmount}
                          onChange={(e) => setPaymentAmount(e.target.value)}
                          placeholder="Montant en FCFA"
                          className="w-44 rounded-md border border-[#2B2D35] bg-[#1C1D22] px-3 py-1.5 text-xs text-white"
                        />
                        <button
                          type="button"
                          onClick={() => handleAddPayment(q.id)}
                          className="rounded-md bg-[#FA3C00] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#e03600]"
                        >
                          Enregistrer
                        </button>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}

        {detailTab === 'parts' && (
          <div className="rounded-xl border border-[#2B2D35] bg-[#1C1D22] p-4">
            {detail.replaced_parts.length === 0 ? (
              <p className="py-6 text-center text-sm text-[#9CA3AF]">Aucune pièce changée enregistrée sur ce véhicule.</p>
            ) : (
              <div className="divide-y divide-[#2B2D35]">
                {detail.replaced_parts.map((part) => (
                  <div key={part.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                    <div>
                      <p className="font-bold text-white">
                        {part.designation} <span className="text-xs font-normal text-[#9CA3AF]">× {part.quantity}</span>
                      </p>
                      <p className="text-xs text-[#9CA3AF]">
                        Devis {part.quote?.quote_number} ({getWorkCategoryLabel(part.quote?.work_category || '')}) •{' '}
                        {part.quote?.validated_at ? new Date(part.quote.validated_at).toLocaleDateString('fr-FR') : '-'}
                      </p>
                    </div>
                    <p className="font-bold text-[#FA3C00]">{formatFcfa(part.total_price_fcfa ?? part.quantity * part.unit_price_fcfa)}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {detailTab === 'constats' && (
          <div className="space-y-3">
            {detail.constats.length === 0 ? (
              <p className="rounded-xl border border-[#2B2D35] bg-[#1C1D22] p-6 text-center text-sm text-[#9CA3AF]">
                Aucun constat enregistré pour ce véhicule. Les constats créés par les mécaniciens lors des devis apparaîtront ici.
              </p>
            ) : (
              detail.constats.map((c) => (
                <div key={c.id} className="rounded-xl border border-[#2B2D35] bg-[#1C1D22] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="font-bold text-white">{c.title}</h4>
                    <span className="rounded bg-[#25262E] px-2 py-0.5 text-[11px] font-semibold text-purple-300">
                      {c.type === 'audio' ? 'Audio' : c.type === 'mixed' ? 'Écrit + Audio' : 'Écrit'}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#9CA3AF]">
                    Par {c.author?.company_name || c.author?.name} •{' '}
                    {c.constat_date ? new Date(c.constat_date).toLocaleDateString('fr-FR') : new Date(c.created_at).toLocaleDateString('fr-FR')}
                  </p>
                  {c.description && <p className="mt-2 whitespace-pre-line text-sm text-gray-200">{c.description}</p>}
                  {c.audio_path && (
                    <div className="mt-3">
                      <audio controls src={c.audio_path} className="w-full max-w-md" />
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {detailTab === 'expenses' && (
          <div className="rounded-xl border border-[#2B2D35] bg-[#1C1D22] p-4">
            {detail.expenses.length === 0 ? (
              <p className="py-6 text-center text-sm text-[#9CA3AF]">Aucune dépense enregistrée pour ce véhicule.</p>
            ) : (
              <div className="divide-y divide-[#2B2D35]">
                {detail.expenses.map((exp) => (
                  <div key={exp.id} className="flex items-center justify-between py-3 text-sm">
                    <div>
                      <p className="font-bold text-white">{exp.title}</p>
                      <p className="text-xs text-[#9CA3AF]">
                        {exp.expense_date} • {exp.category}
                      </p>
                    </div>
                    <span className="font-bold text-white">{formatFcfa(exp.amount_fcfa)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {qrModal}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-extrabold text-white">Mes véhicules — Mon Parc</h2>
          <p className="mt-1 text-xs text-[#9CA3AF]">
            MboaAuto vous offre un espace pour le jumeau numérique de votre véhicule : suivez vos échéances, constats, devis et pièces changées.
          </p>
        </div>
        <button
          type="button"
          onClick={openAddForm}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#7C3AED] px-4 py-2 text-xs font-bold text-white hover:bg-[#6D28D9]"
        >
          <Plus className="h-4 w-4" />
          Ajouter un véhicule
        </button>
      </div>

      {showAddModal && (
        <AddParkVehicleModal
          onClose={() => setShowAddModal(false)}
          onCreated={loadVehicles}
        />
      )}

      {showForm && (
        <form onSubmit={handleSave} className="space-y-4 rounded-xl border border-[#2B2D35] bg-[#1C1D22] p-5">
          <h3 className="text-base font-bold text-white">
            {editingVehicle ? `Modifier ${editingVehicle.brand_name} ${editingVehicle.model_name}` : 'Nouveau véhicule dans Mon Parc'}
          </h3>
          {error && <div className="rounded-md border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-400">{error}</div>}
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-bold text-[#9CA3AF]">Marque *</label>
              <input
                type="text"
                required
                placeholder="Ex: Toyota"
                value={form.brand_name}
                onChange={(e) => setForm({ ...form, brand_name: e.target.value })}
                className={DARK_INPUT_CLS}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-[#9CA3AF]">Modèle *</label>
              <input
                type="text"
                required
                placeholder="Ex: RAV4"
                value={form.model_name}
                onChange={(e) => setForm({ ...form, model_name: e.target.value })}
                className={DARK_INPUT_CLS}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-[#9CA3AF]">Immatriculation</label>
              <input
                type="text"
                placeholder="Ex: LT 458 AB"
                value={form.plate_number}
                onChange={(e) => setForm({ ...form, plate_number: e.target.value })}
                className={DARK_INPUT_CLS}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-[#9CA3AF]">Année</label>
              <input
                type="number"
                value={form.year}
                onChange={(e) => setForm({ ...form, year: e.target.value })}
                className={DARK_INPUT_CLS}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-[#9CA3AF]">Kilométrage (km)</label>
              <input
                type="number"
                value={form.mileage_km}
                onChange={(e) => setForm({ ...form, mileage_km: e.target.value })}
                className={DARK_INPUT_CLS}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-[#9CA3AF]">Carburant</label>
              <select value={form.fuel_type} onChange={(e) => setForm({ ...form, fuel_type: e.target.value })} className={DARK_INPUT_CLS}>
                <option value="essence">Essence</option>
                <option value="diesel">Diesel</option>
                <option value="hybride">Hybride</option>
                <option value="electrique">Électrique</option>
              </select>
            </div>
          </div>

          <div className="grid gap-3 border-t border-[#2B2D35] pt-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 flex items-center gap-1 text-xs font-bold text-[#9CA3AF]">
                <Calendar className="h-3.5 w-3.5 text-[#FA3C00]" /> Fin Assurance
              </label>
              <input
                type="date"
                value={form.insurance_expires_at}
                onChange={(e) => setForm({ ...form, insurance_expires_at: e.target.value })}
                className={DARK_INPUT_CLS}
              />
            </div>
            <div>
              <label className="mb-1 flex items-center gap-1 text-xs font-bold text-[#9CA3AF]">
                <Calendar className="h-3.5 w-3.5 text-[#FA3C00]" /> Fin Visite Technique
              </label>
              <input
                type="date"
                value={form.technical_visit_expires_at}
                onChange={(e) => setForm({ ...form, technical_visit_expires_at: e.target.value })}
                className={DARK_INPUT_CLS}
              />
            </div>
            <div>
              <label className="mb-1 flex items-center gap-1 text-xs font-bold text-[#9CA3AF]">
                <Calendar className="h-3.5 w-3.5 text-[#FA3C00]" /> Fin Vignette
              </label>
              <input
                type="date"
                value={form.vignette_expires_at}
                onChange={(e) => setForm({ ...form, vignette_expires_at: e.target.value })}
                className={DARK_INPUT_CLS}
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-[#9CA3AF]">Photo du véhicule</label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setPhotoFile(e.target.files?.[0] || null)}
                className="block w-full text-xs text-gray-300 file:mr-3 file:rounded-md file:border-0 file:bg-[#25262E] file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-[#9CA3AF]">Prochaine vidange (km)</label>
              <input
                type="number"
                placeholder="Ex: 125000"
                value={form.next_oil_change_km}
                onChange={(e) => setForm({ ...form, next_oil_change_km: e.target.value })}
                className={DARK_INPUT_CLS}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-[#9CA3AF]">Notes</label>
              <input
                type="text"
                placeholder="Ex: Prochaine vidange à 125 000 km..."
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                className={DARK_INPUT_CLS}
              />
            </div>
          </div>

          <div className="flex gap-2">
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-[#FA3C00] px-4 py-2 text-xs font-bold text-white hover:bg-[#e03600] disabled:opacity-60"
            >
              {saving ? 'Enregistrement...' : 'Enregistrer'}
            </button>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-lg border border-[#2B2D35] bg-[#25262E] px-4 py-2 text-xs font-semibold text-gray-300 hover:text-white"
            >
              Annuler
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <p className="py-10 text-center text-sm text-[#9CA3AF]">Chargement de votre parc...</p>
      ) : vehicles.length === 0 ? (
        <div className="overflow-hidden rounded-xl border border-[#2B2D35] bg-[#1B1C22]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#2B2D35] px-5 py-4">
            <div className="flex items-center gap-2.5 text-sm font-bold text-white">
              <Plus className="h-5 w-5 text-gray-300" />
              <span>Aucun véhicule enregistré pour le moment</span>
            </div>
            <button
              type="button"
              onClick={openAddForm}
              className="rounded-lg bg-[#7C3AED] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#6D28D9]"
            >
              Ajouter un véhicule
            </button>
          </div>
          <div className="px-5 py-5">
            <h3 className="text-sm font-bold text-white">Le jumeau numérique de votre véhicule</h3>
            <ul className="mt-3 space-y-2 text-xs text-gray-300">
              <li className="flex items-start gap-2">
                <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-400" />
                <span>Ne manquez plus aucune échéance : assurance, visite technique, vignette et vidange.</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-400" />
                <span>Toutes les données du véhicule, devis, constats et dépenses en un coup d’œil !</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-400" />
                <span>Valeur et historique vérifié MboaAuto pour revendre au meilleur prix.</span>
              </li>
            </ul>
          </div>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {vehicles.map((v) => {
            const ins = getExpiryBadge(v.insurance_expires_at);
            const tech = getExpiryBadge(v.technical_visit_expires_at);
            return (
              <div key={v.id} className="overflow-hidden rounded-xl border border-[#2B2D35] bg-[#1C1D22] transition hover:border-[#3B3E4A]">
                <div className="flex gap-4 p-4">
                  <div
                    onClick={() => openDetail(v.id)}
                    className="flex h-24 w-28 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-lg bg-[#141519]"
                  >
                    {v.photo_path ? (
                      <img src={v.photo_path} alt={v.brand_name} className="h-full w-full object-cover" />
                    ) : (
                      <Car className="h-8 w-8 text-gray-600" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <button type="button" onClick={() => openDetail(v.id)} className="text-left">
                        <h3 className="truncate text-base font-extrabold text-white hover:text-[#FA3C00]">
                          {v.brand_name} {v.model_name}
                        </h3>
                      </button>
                      <button
                        type="button"
                        onClick={() => copyText(v.vehicle_code)}
                        title="Copier le code véhicule"
                        className="inline-flex shrink-0 items-center gap-1 rounded bg-[#6D28D9]/20 px-2 py-0.5 text-[11px] font-bold text-purple-300 hover:bg-[#6D28D9]/30"
                      >
                        {copiedCode === v.vehicle_code ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                        {v.vehicle_code}
                      </button>
                    </div>
                    <p className="mt-0.5 text-xs text-[#9CA3AF]">
                      {v.plate_number || 'Sans immat.'} • {formatKm(v.mileage_km)}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1.5 text-[10px]">
                      {ins && <span className={`rounded px-1.5 py-0.5 font-semibold ${ins.cls}`}>Assur: {ins.label}</span>}
                      {tech && <span className={`rounded px-1.5 py-0.5 font-semibold ${tech.cls}`}>Visite: {tech.label}</span>}
                    </div>
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#2B2D35] pt-2 text-[11px] text-[#9CA3AF]">
                      <span>
                        {v.validated_quotes_count ?? 0} devis validé(s) • {v.constats_count ?? 0} constat(s)
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openQrModal(v)}
                          className="inline-flex items-center gap-1 font-bold text-purple-300 hover:text-purple-200"
                          title="Afficher le QR Code et la fiche publique"
                        >
                          <QrCode className="h-3.5 w-3.5" />
                          QR
                        </button>
                        <button
                          type="button"
                          onClick={() => openDetail(v.id)}
                          className="font-bold text-[#FA3C00] hover:underline"
                        >
                          Détails
                        </button>
                        <button
                          type="button"
                          onClick={() => sellParkVehicle(v)}
                          className="font-bold text-emerald-400 hover:underline"
                          title="Mettre en vente sur le marché"
                        >
                          Vendre
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditForm(v)}
                          className="text-gray-400 hover:text-white"
                          title="Modifier"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(v.id)}
                          className="text-gray-400 hover:text-red-400"
                          title="Supprimer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
