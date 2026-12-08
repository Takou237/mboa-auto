import {
  Building2,
  Car,
  CheckCircle2,
  Edit3,
  Eye,
  FileText,
  MessageCircle,
  Mic,
  Plus,
  Printer,
  Search,
  Square,
  Trash2,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { apiRequest } from '../../lib/api';
import { formatFcfa, formatKm } from '../../lib/format';
import { buildQuoteDocumentHtml, DARK_INPUT_CLS, getWorkCategoryLabel, printQuotePdf, WORK_CATEGORIES } from '../../lib/userSpace';
import type { Quote, QuoteHeader, QuoteItem } from '../../types';

interface LookupResult {
  client: { id: number; name: string; client_code: string };
  vehicle: { id: number; vehicle_code: string; brand_name: string; model_name: string; plate_number: string | null; year: number | null };
}

interface ClientSearchRow {
  id: number;
  name: string;
  company_name: string | null;
  client_code: string;
  phone: string | null;
  city: string | null;
  park_vehicles_count: number;
}

interface ClientVehicleRow {
  id: number;
  vehicle_code: string;
  brand_name: string;
  model_name: string;
  plate_number: string | null;
  year: number | null;
  mileage_km: number;
  fuel_type: string;
}

const emptyItem = (): QuoteItem => ({
  designation: '',
  item_type: 'part',
  quantity: 1,
  unit_price_fcfa: 0,
  is_part_replaced: true,
});

export function QuotesSection({ hasGarage = false }: { hasGarage?: boolean }) {
  const { refreshNotifications } = useApp();
  const [subTab, setSubTab] = useState<'received' | 'created' | 'requests' | 'header'>('received');
  const [receivedQuotes, setReceivedQuotes] = useState<Quote[]>([]);
  const [createdQuotes, setCreatedQuotes] = useState<Quote[]>([]);
  const [loading, setLoading] = useState(true);

  // Create / Edit quote state
  const [showForm, setShowForm] = useState(false);
  const [editingQuote, setEditingQuote] = useState<Quote | null>(null);
  const [isStandalone, setIsStandalone] = useState(false);
  const [clientCode, setClientCode] = useState('');
  const [vehicleCode, setVehicleCode] = useState('');
  const [lookup, setLookup] = useState<LookupResult | null>(null);
  const [lookupError, setLookupError] = useState('');

  // Modales recherche client / véhicule & aperçu devis/facture
  const [clientPickerOpen, setClientPickerOpen] = useState(false);
  const [clientSearchQ, setClientSearchQ] = useState('');
  const [clientResults, setClientResults] = useState<ClientSearchRow[]>([]);
  const [clientLoading, setClientLoading] = useState(false);

  const [vehiclePickerOpen, setVehiclePickerOpen] = useState(false);
  const [vehicleSearchQ, setVehicleSearchQ] = useState('');
  const [vehicleResults, setVehicleResults] = useState<ClientVehicleRow[]>([]);
  const [vehicleLoading, setVehicleLoading] = useState(false);
  const [vehiclePickerClientName, setVehiclePickerClientName] = useState('');

  const [previewQuote, setPreviewQuote] = useState<Quote | null>(null);
  const [standaloneClientName, setStandaloneClientName] = useState('');
  const [standaloneClientPhone, setStandaloneClientPhone] = useState('');
  const [standaloneVehicleLabel, setStandaloneVehicleLabel] = useState('');
  const [title, setTitle] = useState('');
  const [workCategory, setWorkCategory] = useState('mecanique');
  const [notes, setNotes] = useState('');
  const [items, setItems] = useState<QuoteItem[]>([emptyItem()]);

  // Constat inline (écrit / audio)
  const [constatTitle, setConstatTitle] = useState('');
  const [constatDescription, setConstatDescription] = useState('');
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [audioPreviewUrl, setAudioPreviewUrl] = useState<string | null>(null);
  const [audioDuration, setAudioDuration] = useState(0);
  const [recording, setRecording] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);

  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  // Validate modal state
  const [validatingQuote, setValidatingQuote] = useState<Quote | null>(null);
  const [validateCategory, setValidateCategory] = useState('mecanique');
  const [validateAdvance, setValidateAdvance] = useState('0');
  const [validating, setValidating] = useState(false);

  // Quote Header state
  const [headerForm, setHeaderForm] = useState<QuoteHeader>({
    company_name: '',
    activity_label: '',
    logo_path: null,
    phone: '',
    email: '',
    address: '',
    city: 'Douala',
    tax_id: '',
    footer_note: '',
  });
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [headerSaved, setHeaderSaved] = useState(false);

  const loadQuotes = async () => {
    setLoading(true);
    try {
      const [rec, cre, hdr] = await Promise.all([
        apiRequest<{ quotes: Quote[] }>('/quotes?scope=received'),
        apiRequest<{ quotes: Quote[] }>('/quotes?scope=created'),
        apiRequest<{ header: QuoteHeader | null }>('/quote-header'),
      ]);
      setReceivedQuotes(rec.quotes);
      setCreatedQuotes(cre.quotes);
      if (hdr.header) {
        setHeaderForm({
          company_name: hdr.header.company_name || '',
          activity_label: hdr.header.activity_label || '',
          logo_path: hdr.header.logo_path || null,
          phone: hdr.header.phone || '',
          email: hdr.header.email || '',
          address: hdr.header.address || '',
          city: hdr.header.city || '',
          tax_id: hdr.header.tax_id || '',
          footer_note: hdr.header.footer_note || '',
        });
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadQuotes();
  }, []);

  const handleLookup = async () => {
    setLookup(null);
    setLookupError('');
    if (!clientCode.trim() || !vehicleCode.trim()) {
      setLookupError('Veuillez saisir le code client et le code véhicule.');
      return;
    }
    try {
      const res = await apiRequest<LookupResult>(
        `/park/lookup?client_code=${encodeURIComponent(clientCode.trim())}&vehicle_code=${encodeURIComponent(vehicleCode.trim())}`
      );
      setLookup(res);
    } catch (err) {
      setLookupError(err instanceof Error ? err.message : 'Client ou véhicule introuvable.');
    }
  };

  const fetchClients = async (query = clientSearchQ) => {
    setClientLoading(true);
    try {
      const res = await apiRequest<{ clients: ClientSearchRow[] }>(
        `/park/clients?q=${encodeURIComponent(query.trim())}`,
      );
      setClientResults(res.clients);
    } catch {
      setClientResults([]);
    } finally {
      setClientLoading(false);
    }
  };

  const fetchClientVehicles = async (code = clientCode, query = vehicleSearchQ) => {
    if (!code.trim()) {
      setVehicleResults([]);
      setVehiclePickerClientName('');
      return;
    }
    setVehicleLoading(true);
    try {
      const res = await apiRequest<{ client: { name: string; company_name: string | null } | null; vehicles: ClientVehicleRow[] }>(
        `/park/client-vehicles?client_code=${encodeURIComponent(code.trim())}&q=${encodeURIComponent(query.trim())}`,
      );
      setVehicleResults(res.vehicles);
      setVehiclePickerClientName(res.client?.company_name || res.client?.name || '');
    } catch {
      setVehicleResults([]);
      setVehiclePickerClientName('');
    } finally {
      setVehicleLoading(false);
    }
  };

  const openClientPicker = () => {
    setClientPickerOpen(true);
    void fetchClients(clientSearchQ);
  };

  const openVehiclePicker = () => {
    if (!clientCode.trim()) {
      setLookupError('Veuillez d’abord saisir ou sélectionner un Code Client.');
      return;
    }
    setLookupError('');
    setVehiclePickerOpen(true);
    void fetchClientVehicles(clientCode, vehicleSearchQ);
  };

  const selectClientRow = async (c: ClientSearchRow) => {
    setClientCode(c.client_code);
    setClientPickerOpen(false);
    setLookupError('');
    setLookup(null);
    try {
      const res = await apiRequest<{ vehicles: ClientVehicleRow[] }>(
        `/park/client-vehicles?client_code=${encodeURIComponent(c.client_code)}`,
      );
      if (res.vehicles.length === 1) {
        const v = res.vehicles[0];
        setVehicleCode(v.vehicle_code);
        setLookup({
          client: { id: c.id, name: c.company_name || c.name, client_code: c.client_code },
          vehicle: {
            id: v.id,
            vehicle_code: v.vehicle_code,
            brand_name: v.brand_name,
            model_name: v.model_name,
            plate_number: v.plate_number,
            year: v.year,
          },
        });
      } else {
        setVehicleCode('');
        setVehicleResults(res.vehicles);
        setVehiclePickerClientName(c.company_name || c.name);
        if (res.vehicles.length > 1) {
          setVehiclePickerOpen(true);
        }
      }
    } catch {
      // ignore
    }
  };

  const selectVehicleRow = (v: ClientVehicleRow, clientNameOverride?: string) => {
    setVehicleCode(v.vehicle_code);
    setVehiclePickerOpen(false);
    setLookupError('');
    setLookup({
      client: { id: 0, name: clientNameOverride || vehiclePickerClientName || clientCode, client_code: clientCode },
      vehicle: {
        id: v.id,
        vehicle_code: v.vehicle_code,
        brand_name: v.brand_name,
        model_name: v.model_name,
        plate_number: v.plate_number,
        year: v.year,
      },
    });
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      audioChunksRef.current = [];
      setAudioDuration(0);

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const file = new File([blob], `constat-${Date.now()}.webm`, { type: 'audio/webm' });
        setAudioFile(file);
        setAudioPreviewUrl(URL.createObjectURL(blob));
      };

      recorder.start();
      mediaRecorderRef.current = recorder;
      setRecording(true);
      timerRef.current = window.setInterval(() => {
        setAudioDuration((prev) => prev + 1);
      }, 1000);
    } catch {
      setFormError("Impossible d'accéder au microphone. Vous pouvez importer un fichier audio.");
    }
  };

  const stopRecording = () => {
    mediaRecorderRef.current?.stop();
    setRecording(false);
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const openNewQuote = () => {
    setEditingQuote(null);
    setIsStandalone(false);
    setClientCode('');
    setVehicleCode('');
    setLookup(null);
    setLookupError('');
    setStandaloneClientName('');
    setStandaloneClientPhone('');
    setStandaloneVehicleLabel('');
    setTitle('');
    setWorkCategory('mecanique');
    setNotes('');
    setItems([emptyItem()]);
    setConstatTitle('');
    setConstatDescription('');
    setAudioFile(null);
    setAudioPreviewUrl(null);
    setAudioDuration(0);
    setFormError('');
    setShowForm(true);
    setSubTab('created');
  };

  const openEditQuote = (q: Quote) => {
    setEditingQuote(q);
    setIsStandalone(q.is_standalone);
    setClientCode(q.client?.client_code || '');
    setVehicleCode((q.park_vehicle || q.parkVehicle)?.vehicle_code || '');
    setLookup(null);
    setStandaloneClientName(q.standalone_client_name || '');
    setStandaloneClientPhone(q.standalone_client_phone || '');
    setStandaloneVehicleLabel(q.standalone_vehicle_label || '');
    setTitle(q.title);
    setWorkCategory(q.work_category);
    setNotes(q.notes || '');
    setItems(
      q.items.map((it) => ({
        designation: it.designation,
        item_type: it.item_type,
        quantity: it.quantity,
        unit_price_fcfa: it.unit_price_fcfa,
        is_part_replaced: it.is_part_replaced,
      }))
    );
    setConstatTitle(q.constat?.title || '');
    setConstatDescription(q.constat?.description || '');
    setAudioFile(null);
    setAudioPreviewUrl(q.constat?.audio_path || null);
    setAudioDuration(q.constat?.audio_duration_sec || 0);
    setFormError('');
    setShowForm(true);
  };

  const totalPreview = items.reduce((sum, it) => sum + Number(it.quantity || 0) * Number(it.unit_price_fcfa || 0), 0);

  const handleSubmitQuote = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFormError('');
    try {
      const fd = new FormData();
      fd.append('is_standalone', isStandalone ? '1' : '0');
      if (!isStandalone) {
        fd.append('client_code', clientCode.trim());
        fd.append('vehicle_code', vehicleCode.trim());
      } else {
        fd.append('standalone_client_name', standaloneClientName);
        fd.append('standalone_client_phone', standaloneClientPhone);
        fd.append('standalone_vehicle_label', standaloneVehicleLabel);
      }
      fd.append('title', title);
      fd.append('work_category', workCategory);
      if (notes) fd.append('notes', notes);
      if (constatTitle) fd.append('constat_title', constatTitle);
      if (constatDescription) fd.append('constat_description', constatDescription);
      if (audioFile) {
        fd.append('constat_audio', audioFile);
        fd.append('constat_audio_duration_sec', String(audioDuration));
      }
      fd.append('items', JSON.stringify(items));

      if (editingQuote) {
        fd.append('_method', 'PUT');
        await apiRequest(`/quotes/${editingQuote.id}`, { method: 'POST', body: fd });
      } else {
        await apiRequest('/quotes', { method: 'POST', body: fd });
      }
      setShowForm(false);
      await loadQuotes();
      await refreshNotifications();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Erreur lors de la création du devis.');
    } finally {
      setSaving(false);
    }
  };

  const handleValidateQuote = async (action: 'validate' | 'reject', quote: Quote) => {
    setValidating(true);
    try {
      await apiRequest(`/quotes/${quote.id}/validate`, {
        method: 'POST',
        body: JSON.stringify({
          action,
          work_category: validateCategory,
          advance_paid_fcfa: Number(validateAdvance || 0),
        }),
      });
      setValidatingQuote(null);
      await loadQuotes();
      await refreshNotifications();
    } finally {
      setValidating(false);
    }
  };

  const handleDeleteQuote = async (id: number) => {
    if (!confirm('Supprimer ce devis ?')) return;
    await apiRequest(`/quotes/${id}`, { method: 'DELETE' });
    loadQuotes();
  };

  const handleSaveHeader = async (e: React.FormEvent) => {
    e.preventDefault();
    setHeaderSaved(false);
    const fd = new FormData();
    fd.append('company_name', headerForm.company_name);
    if (headerForm.activity_label) fd.append('activity_label', headerForm.activity_label);
    if (headerForm.phone) fd.append('phone', headerForm.phone);
    if (headerForm.email) fd.append('email', headerForm.email);
    if (headerForm.address) fd.append('address', headerForm.address);
    if (headerForm.city) fd.append('city', headerForm.city);
    if (headerForm.tax_id) fd.append('tax_id', headerForm.tax_id);
    if (headerForm.footer_note) fd.append('footer_note', headerForm.footer_note);
    if (logoFile) fd.append('logo', logoFile);

    const res = await apiRequest<{ header: QuoteHeader }>('/quote-header', { method: 'POST', body: fd });
    setHeaderForm((prev) => ({ ...prev, logo_path: res.header.logo_path }));
    setLogoFile(null);
    setHeaderSaved(true);
  };

  const shareWhatsapp = (q: Quote) => {
    const msg = encodeURIComponent(
      `Bonjour, voici le devis ${q.quote_number} (${q.title}) d'un montant de ${formatFcfa(q.total_fcfa)} via MboaAuto.cm.`
    );
    const phone = (q.standalone_client_phone || q.client?.whatsapp_number || q.client?.phone || '').replaceAll(/\D+/g, '');
    window.open(`https://wa.me/${phone}?text=${msg}`, '_blank');
  };

  const renderQuoteCard = (q: Quote, mode: 'received' | 'created') => {
    const vehicle = q.park_vehicle || q.parkVehicle;
    const statusMap: Record<string, { label: string; cls: string }> = {
      draft: { label: 'Brouillon', cls: 'bg-gray-500/20 text-gray-300' },
      pending_validation: { label: 'En attente de validation', cls: 'bg-yellow-500/20 text-yellow-300' },
      validated: { label: 'Validé', cls: 'bg-emerald-500/20 text-emerald-400' },
      rejected: { label: 'Refusé', cls: 'bg-red-500/20 text-red-400' },
      completed: { label: 'Terminé', cls: 'bg-blue-500/20 text-blue-300' },
    };
    const st = statusMap[q.status] || statusMap.draft;

    return (
      <div key={q.id} className="rounded-xl border border-[#2B2D35] bg-[#1C1D22] p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-extrabold text-[#FA3C00]">{q.quote_number}</span>
              <span className={`rounded px-2 py-0.5 text-[11px] font-bold ${st.cls}`}>{st.label}</span>
              <span className="rounded bg-[#25262E] px-2 py-0.5 text-[11px] font-semibold text-gray-300">
                {getWorkCategoryLabel(q.work_category)}
              </span>
              {q.is_standalone && (
                <span className="rounded bg-purple-500/20 px-2 py-0.5 text-[11px] font-semibold text-purple-300">
                  Devis libre
                </span>
              )}
              {q.updated_count > 0 && (
                <span className="rounded bg-orange-500/20 px-2 py-0.5 text-[11px] font-semibold text-orange-300">
                  Modifié ({q.updated_count}×)
                </span>
              )}
            </div>
            <h3 className="mt-1 text-base font-bold text-white">{q.title}</h3>
            <p className="text-xs text-[#9CA3AF]">
              {mode === 'received'
                ? `De : ${q.author?.company_name || q.author?.name}`
                : q.is_standalone
                  ? `Client : ${q.standalone_client_name || 'Libre'}`
                  : `Client : ${q.client?.name} (${q.client?.client_code})`}
              {' • '}
              {vehicle
                ? `${vehicle.brand_name} ${vehicle.model_name} (${vehicle.vehicle_code})`
                : q.standalone_vehicle_label || 'Véhicule libre'}
            </p>
          </div>
          <div className="text-right">
            <p className="text-lg font-extrabold text-white">{formatFcfa(q.total_fcfa)}</p>
            {q.advance_paid_fcfa > 0 && (
              <p className="text-xs text-emerald-400">Avance : {formatFcfa(q.advance_paid_fcfa)}</p>
            )}
          </div>
        </div>

        {q.constat && (
          <div className="mt-3 rounded-lg border border-[#2B2D35] bg-[#141519] p-3">
            <p className="text-xs font-bold text-purple-300">Constat joint : {q.constat.title}</p>
            {q.constat.description && <p className="mt-1 text-xs text-gray-300">{q.constat.description}</p>}
            {q.constat.audio_path && <audio controls src={q.constat.audio_path} className="mt-2 h-9 w-full max-w-md" />}
          </div>
        )}

        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[#2B2D35] pt-3">
          <button
            type="button"
            onClick={() => setPreviewQuote(q)}
            className="inline-flex items-center gap-1 rounded-md border border-[#FA3C00]/40 bg-[#FA3C00]/15 px-3 py-1.5 text-xs font-bold text-[#FA3C00] hover:bg-[#FA3C00]/25"
          >
            <Eye className="h-3.5 w-3.5" />
            Aperçu
          </button>

          <button
            type="button"
            onClick={() => printQuotePdf(q)}
            className="inline-flex items-center gap-1 rounded-md border border-[#2B2D35] bg-[#25262E] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#2F313B]"
          >
            <FileText className="h-3.5 w-3.5 text-[#FA3C00]" />
            PDF
          </button>

          {mode === 'created' && (
            <>
              <button
                type="button"
                onClick={() => shareWhatsapp(q)}
                className="inline-flex items-center gap-1 rounded-md bg-emerald-600/20 px-3 py-1.5 text-xs font-semibold text-emerald-400 hover:bg-emerald-600/30"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                WhatsApp
              </button>
              <button
                type="button"
                onClick={() => openEditQuote(q)}
                className="inline-flex items-center gap-1 rounded-md border border-[#2B2D35] bg-[#25262E] px-3 py-1.5 text-xs font-semibold text-gray-200 hover:bg-[#2F313B]"
              >
                <Edit3 className="h-3.5 w-3.5" />
                Modifier
              </button>
              <button
                type="button"
                onClick={() => handleDeleteQuote(q.id)}
                className="inline-flex items-center gap-1 rounded-md border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-xs font-semibold text-red-400 hover:bg-red-500/20"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Supprimer
              </button>
            </>
          )}

          {(mode === 'received' || q.is_standalone) && q.status === 'pending_validation' && (
            <>
              <button
                type="button"
                onClick={() => {
                  setValidatingQuote(q);
                  setValidateCategory(q.work_category);
                  setValidateAdvance('0');
                }}
                className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-500"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                Valider & envoyer en Travaux
              </button>
              {mode === 'received' && (
                <button
                  type="button"
                  onClick={() => handleValidateQuote('reject', q)}
                  className="inline-flex items-center gap-1 rounded-md border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-xs font-semibold text-red-400 hover:bg-red-500/20"
                >
                  <XCircle className="h-3.5 w-3.5" />
                  Refuser
                </button>
              )}
            </>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-extrabold text-white">Mes Devis & Factures</h2>
          <p className="text-xs text-[#9CA3AF]">
            Créez des devis avec constat écrit/audio, validez les devis reçus et personnalisez votre en-tête PDF.
          </p>
        </div>
        <button
          type="button"
          onClick={openNewQuote}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#FA3C00] px-4 py-2 text-xs font-bold text-white hover:bg-[#e03600]"
        >
          <Plus className="h-4 w-4" />
          Nouveau devis
        </button>
      </div>

      {/* Compteurs numériques Devis reçus / Devis créés */}
      <div className={`grid grid-cols-2 gap-3 ${hasGarage ? 'sm:grid-cols-5' : 'sm:grid-cols-4'}`}>
        <button
          type="button"
          onClick={() => setSubTab('received')}
          className="rounded-xl border border-[#2B2D35] bg-[#1C1D22] p-3.5 text-left transition hover:border-[#FA3C00]"
        >
          <p className="text-[11px] font-semibold text-[#9CA3AF]">Devis reçus</p>
          <p className="mt-1 text-2xl font-extrabold text-white">{receivedQuotes.length}</p>
        </button>
        <button
          type="button"
          onClick={() => setSubTab('received')}
          className="rounded-xl border border-[#2B2D35] bg-[#1C1D22] p-3.5 text-left transition hover:border-amber-400"
        >
          <p className="text-[11px] font-semibold text-[#9CA3AF]">Reçus en attente</p>
          <p className="mt-1 text-2xl font-extrabold text-amber-400">
            {receivedQuotes.filter((q) => q.status === 'pending_validation').length}
          </p>
        </button>
        {hasGarage && (
          <button
            type="button"
            onClick={() => setSubTab('requests')}
            className="rounded-xl border border-[#FA3C00]/40 bg-[#1C1D22] p-3.5 text-left transition hover:border-[#FA3C00]"
          >
            <p className="text-[11px] font-semibold text-[#FA3C00]">Demandes de devis</p>
            <p className="mt-1 text-2xl font-extrabold text-white">
              {createdQuotes.filter((q) => q.status === 'draft').length}
            </p>
          </button>
        )}
        <button
          type="button"
          onClick={() => setSubTab('created')}
          className="rounded-xl border border-[#2B2D35] bg-[#1C1D22] p-3.5 text-left transition hover:border-[#FA3C00]"
        >
          <p className="text-[11px] font-semibold text-[#9CA3AF]">Devis créés</p>
          <p className="mt-1 text-2xl font-extrabold text-[#FA3C00]">{createdQuotes.length}</p>
        </button>
        <button
          type="button"
          onClick={() => setSubTab('created')}
          className="rounded-xl border border-[#2B2D35] bg-[#1C1D22] p-3.5 text-left transition hover:border-emerald-400"
        >
          <p className="text-[11px] font-semibold text-[#9CA3AF]">Créés validés / facturés</p>
          <p className="mt-1 text-2xl font-extrabold text-emerald-400">
            {createdQuotes.filter((q) => q.status === 'validated' || q.status === 'completed').length}
          </p>
        </button>
      </div>

      {/* Sous-onglets */}
      <div className="flex flex-wrap gap-2 border-b border-[#2B2D35] pb-2">
        <button
          type="button"
          onClick={() => setSubTab('received')}
          className={`rounded-lg px-3.5 py-2 text-xs font-bold ${
            subTab === 'received' ? 'bg-[#FA3C00] text-white' : 'bg-[#1C1D22] text-[#9CA3AF] hover:text-white'
          }`}
        >
          Devis reçus ({receivedQuotes.length})
        </button>
        {hasGarage && (
          <button
            type="button"
            onClick={() => setSubTab('requests')}
            className={`rounded-lg px-3.5 py-2 text-xs font-bold ${
              subTab === 'requests' ? 'bg-[#FA3C00] text-white' : 'bg-[#1C1D22] text-[#9CA3AF] hover:text-white'
            }`}
          >
            Demandes de devis ({createdQuotes.filter((q) => q.status === 'draft').length})
          </button>
        )}
        <button
          type="button"
          onClick={() => setSubTab('created')}
          className={`rounded-lg px-3.5 py-2 text-xs font-bold ${
            subTab === 'created' ? 'bg-[#FA3C00] text-white' : 'bg-[#1C1D22] text-[#9CA3AF] hover:text-white'
          }`}
        >
          Devis créés ({createdQuotes.length})
        </button>
        <button
          type="button"
          onClick={() => setSubTab('header')}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold ${
            subTab === 'header' ? 'bg-[#FA3C00] text-white' : 'bg-[#1C1D22] text-[#9CA3AF] hover:text-white'
          }`}
        >
          <Building2 className="h-3.5 w-3.5" />
          En-tête des devis
        </button>
      </div>

      {/* Modal Validation */}
      {validatingQuote && (
        <div className="rounded-xl border border-emerald-500/40 bg-[#1C1D22] p-5">
          <h3 className="text-base font-bold text-white">Valider le devis {validatingQuote.quote_number}</h3>
          <p className="mt-1 text-xs text-[#9CA3AF]">
            Choisissez le menu Travaux dans lequel classer cette intervention et saisissez une avance éventuelle.
          </p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-[#9CA3AF]">Catégorie dans Travaux</label>
              <select
                value={validateCategory}
                onChange={(e) => setValidateCategory(e.target.value)}
                className={DARK_INPUT_CLS}
              >
                {WORK_CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-[#9CA3AF]">
                Avance versée (FCFA) — Total : {formatFcfa(validatingQuote.total_fcfa)}
              </label>
              <input
                type="number"
                min={0}
                max={validatingQuote.total_fcfa}
                value={validateAdvance}
                onChange={(e) => setValidateAdvance(e.target.value)}
                className={DARK_INPUT_CLS}
              />
            </div>
          </div>
          <div className="mt-4 flex gap-2">
            <button
              type="button"
              disabled={validating}
              onClick={() => handleValidateQuote('validate', validatingQuote)}
              className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-500"
            >
              {validating ? 'Validation...' : 'Confirmer la validation'}
            </button>
            <button
              type="button"
              onClick={() => setValidatingQuote(null)}
              className="rounded-lg border border-[#2B2D35] bg-[#25262E] px-4 py-2 text-xs font-semibold text-gray-300"
            >
              Annuler
            </button>
          </div>
        </div>
      )}

      {/* Formulaire Nouveau / Modifier Devis */}
      {showForm && (
        <form onSubmit={handleSubmitQuote} className="space-y-5 rounded-xl border border-[#2B2D35] bg-[#1C1D22] p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-extrabold text-white">
              {editingQuote ? `Modifier le devis ${editingQuote.quote_number}` : 'Nouveau Devis'}
            </h3>
            {!editingQuote && (
              <div className="flex rounded-lg border border-[#2B2D35] bg-[#141519] p-1 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setIsStandalone(false)}
                  className={`rounded-md px-3 py-1 ${!isStandalone ? 'bg-[#FA3C00] text-white' : 'text-[#9CA3AF]'}`}
                >
                  Client & Véhicule du parc
                </button>
                <button
                  type="button"
                  onClick={() => setIsStandalone(true)}
                  className={`rounded-md px-3 py-1 ${isStandalone ? 'bg-[#FA3C00] text-white' : 'text-[#9CA3AF]'}`}
                >
                  Devis libre (PDF sans indexation)
                </button>
              </div>
            )}
          </div>

          {formError && <div className="rounded-md border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-400">{formError}</div>}

          {!isStandalone ? (
            <div className="space-y-3 rounded-lg border border-[#2B2D35] bg-[#141519] p-4">
              {/* Ligne 1 : Code Client + Recherche base de données */}
              <div>
                <label className="mb-1 block text-xs font-bold text-[#9CA3AF]">Code Client *</label>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <input
                    type="text"
                    required
                    disabled={!!editingQuote}
                    placeholder="Ex: CLI-8F2A91"
                    value={clientCode}
                    onChange={(e) => setClientCode(e.target.value.toUpperCase())}
                    className={`${DARK_INPUT_CLS} flex-1`}
                  />
                  {!editingQuote && (
                    <button
                      type="button"
                      onClick={openClientPicker}
                      className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-md border border-[#6D28D9]/50 bg-[#6D28D9]/20 px-3.5 py-2 text-xs font-bold text-purple-300 hover:bg-[#6D28D9]/30"
                    >
                      <Users className="h-3.5 w-3.5" />
                      Rechercher un client
                    </button>
                  )}
                </div>
              </div>

              {/* Ligne 2 : Code Auto (Véhicule) + Recherche véhicules du client */}
              <div>
                <label className="mb-1 block text-xs font-bold text-[#9CA3AF]">Code Auto (Véhicule) *</label>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <input
                    type="text"
                    required
                    disabled={!!editingQuote}
                    placeholder="Ex: VEH-4K92B1"
                    value={vehicleCode}
                    onChange={(e) => setVehicleCode(e.target.value.toUpperCase())}
                    className={`${DARK_INPUT_CLS} flex-1`}
                  />
                  {!editingQuote && (
                    <button
                      type="button"
                      onClick={openVehiclePicker}
                      className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-md border border-[#FA3C00]/50 bg-[#FA3C00]/15 px-3.5 py-2 text-xs font-bold text-[#FA3C00] hover:bg-[#FA3C00]/25"
                    >
                      <Car className="h-3.5 w-3.5" />
                      Rechercher un véhicule
                    </button>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleLookup}
                  className="inline-flex items-center justify-center gap-1.5 rounded-md border border-[#2B2D35] bg-[#1C1D22] px-3 py-1.5 text-xs font-bold text-gray-200 hover:border-white"
                >
                  <Search className="h-3.5 w-3.5" />
                  Vérifier client & véhicule
                </button>
                {lookupError && <p className="text-xs text-red-400">{lookupError}</p>}
                {lookup && (
                  <p className="text-xs font-semibold text-emerald-400">
                    Client trouvé : {lookup.client.name} — Véhicule : {lookup.vehicle.brand_name} {lookup.vehicle.model_name}{' '}
                    ({lookup.vehicle.plate_number || 'Sans immat.'})
                  </p>
                )}
              </div>
            </div>
          ) : (
            <div className="grid gap-3 rounded-lg border border-[#2B2D35] bg-[#141519] p-4 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-bold text-[#9CA3AF]">Nom du client *</label>
                <input
                  type="text"
                  required
                  value={standaloneClientName}
                  onChange={(e) => setStandaloneClientName(e.target.value)}
                  className={DARK_INPUT_CLS}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-[#9CA3AF]">Téléphone client</label>
                <input
                  type="text"
                  value={standaloneClientPhone}
                  onChange={(e) => setStandaloneClientPhone(e.target.value)}
                  placeholder="+237 6XX XX XX XX"
                  className={DARK_INPUT_CLS}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-[#9CA3AF]">Véhicule</label>
                <input
                  type="text"
                  value={standaloneVehicleLabel}
                  onChange={(e) => setStandaloneVehicleLabel(e.target.value)}
                  placeholder="Ex: Mercedes C300 2018"
                  className={DARK_INPUT_CLS}
                />
              </div>
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-[#9CA3AF]">Titre du devis *</label>
              <input
                type="text"
                required
                placeholder="Ex: Remplacement disques et plaquettes avant"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className={DARK_INPUT_CLS}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-[#9CA3AF]">Catégorie de travaux *</label>
              <select value={workCategory} onChange={(e) => setWorkCategory(e.target.value)} className={DARK_INPUT_CLS}>
                {WORK_CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Bloc Constat écrit / audio intégré */}
          <div className="space-y-3 rounded-lg border border-[#2B2D35] bg-[#141519] p-4">
            <p className="text-xs font-extrabold uppercase tracking-wide text-purple-300">
              Constat du véhicule (écrit et/ou audio — joint au devis)
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold text-[#9CA3AF]">Titre du constat</label>
                <input
                  type="text"
                  placeholder="Ex: Usure avancée disques avant + fuite amortisseur"
                  value={constatTitle}
                  onChange={(e) => setConstatTitle(e.target.value)}
                  className={DARK_INPUT_CLS}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-[#9CA3AF]">Constat audio (micro ou fichier)</label>
                <div className="flex flex-wrap items-center gap-2">
                  {!recording ? (
                    <button
                      type="button"
                      onClick={startRecording}
                      className="inline-flex items-center gap-1.5 rounded-md bg-purple-600 px-3 py-2 text-xs font-bold text-white hover:bg-purple-500"
                    >
                      <Mic className="h-3.5 w-3.5" />
                      Enregistrer un vocal
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={stopRecording}
                      className="inline-flex items-center gap-1.5 rounded-md bg-red-600 px-3 py-2 text-xs font-bold text-white animate-pulse"
                    >
                      <Square className="h-3.5 w-3.5" />
                      Arrêter ({audioDuration}s)
                    </button>
                  )}
                  <label className="cursor-pointer rounded-md border border-[#2B2D35] bg-[#1C1D22] px-3 py-2 text-xs font-semibold text-gray-300 hover:text-white">
                    Importer audio
                    <input
                      type="file"
                      accept="audio/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) {
                          setAudioFile(f);
                          setAudioPreviewUrl(URL.createObjectURL(f));
                        }
                      }}
                    />
                  </label>
                </div>
              </div>
            </div>
            <textarea
              rows={2}
              placeholder="Observations écrites du constat..."
              value={constatDescription}
              onChange={(e) => setConstatDescription(e.target.value)}
              className={DARK_INPUT_CLS}
            />
            {audioPreviewUrl && <audio controls src={audioPreviewUrl} className="h-9 w-full max-w-md" />}
          </div>

          {/* Lignes du devis */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold uppercase tracking-wide text-[#9CA3AF]">Pièces & Prestations</label>
              <button
                type="button"
                onClick={() => setItems([...items, emptyItem()])}
                className="text-xs font-bold text-[#FA3C00] hover:underline"
              >
                + Ajouter une ligne
              </button>
            </div>
            {items.map((it, idx) => (
              <div key={idx} className="grid gap-2 rounded-lg border border-[#2B2D35] bg-[#141519] p-3 sm:grid-cols-12 sm:items-center">
                <input
                  type="text"
                  required
                  placeholder="Désignation"
                  value={it.designation}
                  onChange={(e) => {
                    const next = [...items];
                    next[idx] = { ...it, designation: e.target.value };
                    setItems(next);
                  }}
                  className={`${DARK_INPUT_CLS} sm:col-span-4`}
                />
                <select
                  value={it.item_type}
                  onChange={(e) => {
                    const next = [...items];
                    const itemType = e.target.value as 'part' | 'labor';
                    next[idx] = { ...it, item_type: itemType, is_part_replaced: itemType === 'part' };
                    setItems(next);
                  }}
                  className={`${DARK_INPUT_CLS} sm:col-span-2`}
                >
                  <option value="part">Pièce</option>
                  <option value="labor">Main-d'œuvre</option>
                </select>
                <input
                  type="number"
                  min={1}
                  required
                  value={it.quantity}
                  onChange={(e) => {
                    const next = [...items];
                    next[idx] = { ...it, quantity: Number(e.target.value) };
                    setItems(next);
                  }}
                  className={`${DARK_INPUT_CLS} sm:col-span-1`}
                />
                <input
                  type="number"
                  min={0}
                  required
                  placeholder="P.U. FCFA"
                  value={it.unit_price_fcfa}
                  onChange={(e) => {
                    const next = [...items];
                    next[idx] = { ...it, unit_price_fcfa: Number(e.target.value) };
                    setItems(next);
                  }}
                  className={`${DARK_INPUT_CLS} sm:col-span-2`}
                />
                <label className="flex items-center gap-1.5 text-[11px] text-gray-300 sm:col-span-2">
                  <input
                    type="checkbox"
                    checked={it.is_part_replaced}
                    onChange={(e) => {
                      const next = [...items];
                      next[idx] = { ...it, is_part_replaced: e.target.checked };
                      setItems(next);
                    }}
                  />
                  Pièce changée
                </label>
                <button
                  type="button"
                  disabled={items.length === 1}
                  onClick={() => setItems(items.filter((_, i) => i !== idx))}
                  className="text-xs text-red-400 hover:text-red-300 disabled:opacity-40 sm:col-span-1"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
            <div className="text-right text-sm font-extrabold text-white">
              Total estimé : <span className="text-[#FA3C00]">{formatFcfa(totalPreview)}</span>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-[#9CA3AF]">Notes / Conditions</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Garantie pièces, délai d'intervention..."
              className={DARK_INPUT_CLS}
            />
          </div>

          <div className="flex gap-2">
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-[#FA3C00] px-5 py-2 text-xs font-bold text-white hover:bg-[#e03600] disabled:opacity-60"
            >
              {saving ? 'Enregistrement...' : editingQuote ? 'Enregistrer et notifier le client' : 'Envoyer / Enregistrer le devis'}
            </button>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-lg border border-[#2B2D35] bg-[#25262E] px-4 py-2 text-xs font-semibold text-gray-300"
            >
              Annuler
            </button>
          </div>
        </form>
      )}

      {/* Contenu des sous-onglets */}
      {subTab === 'received' && (
        <div className="space-y-3">
          {loading ? (
            <p className="py-8 text-center text-sm text-[#9CA3AF]">Chargement...</p>
          ) : receivedQuotes.length === 0 ? (
            <p className="rounded-xl border border-[#2B2D35] bg-[#1C1D22] p-8 text-center text-sm text-[#9CA3AF]">
              Aucun devis reçu pour le moment.
            </p>
          ) : (
            receivedQuotes.map((q) => renderQuoteCard(q, 'received'))
          )}
        </div>
      )}

      {hasGarage && subTab === 'requests' && (
        <div className="space-y-3">
          {loading ? (
            <p className="py-8 text-center text-sm text-[#9CA3AF]">Chargement...</p>
          ) : createdQuotes.filter((q) => q.status === 'draft').length === 0 ? (
            <p className="rounded-xl border border-[#2B2D35] bg-[#1C1D22] p-8 text-center text-sm text-[#9CA3AF]">
              Aucune demande de devis en attente de chiffrage pour vos garages.
            </p>
          ) : (
            createdQuotes
              .filter((q) => q.status === 'draft')
              .map((q) => renderQuoteCard(q, 'created'))
          )}
        </div>
      )}

      {subTab === 'created' && (
        <div className="space-y-3">
          {loading ? (
            <p className="py-8 text-center text-sm text-[#9CA3AF]">Chargement...</p>
          ) : createdQuotes.length === 0 ? (
            <p className="rounded-xl border border-[#2B2D35] bg-[#1C1D22] p-8 text-center text-sm text-[#9CA3AF]">
              Vous n’avez encore créé aucun devis.
            </p>
          ) : (
            createdQuotes.map((q) => renderQuoteCard(q, 'created'))
          )}
        </div>
      )}

      {subTab === 'header' && (
        <form onSubmit={handleSaveHeader} className="space-y-4 rounded-xl border border-[#2B2D35] bg-[#1C1D22] p-5">
          <h3 className="text-base font-bold text-white">En-tête personnalisée de vos devis & PDF</h3>
          {headerSaved && (
            <div className="rounded-md border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs font-semibold text-emerald-400">
              En-tête enregistrée avec succès !
            </div>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-[#9CA3AF]">Nom de l’entreprise / Garage *</label>
              <input
                type="text"
                required
                value={headerForm.company_name}
                onChange={(e) => setHeaderForm({ ...headerForm, company_name: e.target.value })}
                className={DARK_INPUT_CLS}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-[#9CA3AF]">Activité</label>
              <input
                type="text"
                placeholder="Ex: Mécanique générale & Diagnostic"
                value={headerForm.activity_label || ''}
                onChange={(e) => setHeaderForm({ ...headerForm, activity_label: e.target.value })}
                className={DARK_INPUT_CLS}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-[#9CA3AF]">Téléphone</label>
              <input
                type="text"
                value={headerForm.phone || ''}
                onChange={(e) => setHeaderForm({ ...headerForm, phone: e.target.value })}
                className={DARK_INPUT_CLS}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-[#9CA3AF]">Email</label>
              <input
                type="email"
                value={headerForm.email || ''}
                onChange={(e) => setHeaderForm({ ...headerForm, email: e.target.value })}
                className={DARK_INPUT_CLS}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-[#9CA3AF]">Adresse</label>
              <input
                type="text"
                value={headerForm.address || ''}
                onChange={(e) => setHeaderForm({ ...headerForm, address: e.target.value })}
                className={DARK_INPUT_CLS}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-[#9CA3AF]">Ville</label>
              <input
                type="text"
                value={headerForm.city || ''}
                onChange={(e) => setHeaderForm({ ...headerForm, city: e.target.value })}
                className={DARK_INPUT_CLS}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-[#9CA3AF]">NIU / Registre de commerce</label>
              <input
                type="text"
                value={headerForm.tax_id || ''}
                onChange={(e) => setHeaderForm({ ...headerForm, tax_id: e.target.value })}
                className={DARK_INPUT_CLS}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-[#9CA3AF]">Logo de l’entreprise</label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setLogoFile(e.target.files?.[0] || null)}
                className="block w-full text-xs text-gray-300 file:mr-3 file:rounded-md file:border-0 file:bg-[#25262E] file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white"
              />
              {headerForm.logo_path && (
                <img src={headerForm.logo_path} alt="Logo" className="mt-2 h-12 rounded border border-[#2B2D35] bg-white p-1" />
              )}
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-[#9CA3AF]">Pied de page du PDF</label>
            <input
              type="text"
              placeholder="Ex: Merci pour votre confiance — Devis valable 15 jours"
              value={headerForm.footer_note || ''}
              onChange={(e) => setHeaderForm({ ...headerForm, footer_note: e.target.value })}
              className={DARK_INPUT_CLS}
            />
          </div>
          <button type="submit" className="rounded-lg bg-[#FA3C00] px-5 py-2 text-xs font-bold text-white hover:bg-[#e03600]">
            Enregistrer l’en-tête
          </button>
        </form>
      )}

      {/* Modale Recherche Client */}
      {clientPickerOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4" onClick={() => setClientPickerOpen(false)}>
          <div
            className="w-full max-w-lg rounded-2xl border border-[#2B2D35] bg-[#1C1D22] p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 border-b border-[#2B2D35] pb-3">
              <div>
                <h3 className="text-base font-extrabold text-white">Rechercher un client</h3>
                <p className="text-xs text-[#9CA3AF]">Sélectionnez un client enregistré pour pré-remplir son Code Client.</p>
              </div>
              <button
                type="button"
                onClick={() => setClientPickerOpen(false)}
                className="rounded-lg p-1 text-gray-400 hover:bg-[#25262E] hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-3 flex gap-2">
              <input
                type="text"
                value={clientSearchQ}
                onChange={(e) => {
                  const val = e.target.value;
                  setClientSearchQ(val);
                  void fetchClients(val);
                }}
                placeholder="Nom, entreprise, téléphone ou CLI-..."
                className={`${DARK_INPUT_CLS} flex-1`}
              />
              <button
                type="button"
                onClick={() => fetchClients(clientSearchQ)}
                className="rounded-md bg-[#FA3C00] px-3 py-2 text-xs font-bold text-white"
              >
                <Search className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-3 max-h-72 space-y-2 overflow-y-auto pr-1">
              {clientLoading ? (
                <p className="py-6 text-center text-xs text-[#9CA3AF]">Recherche en cours...</p>
              ) : clientResults.length === 0 ? (
                <p className="py-6 text-center text-xs text-[#9CA3AF]">Aucun client trouvé.</p>
              ) : (
                clientResults.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => void selectClientRow(c)}
                    className="flex w-full items-center justify-between gap-3 rounded-xl border border-[#2B2D35] bg-[#141519] p-3 text-left transition hover:border-[#FA3C00]"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-white">{c.company_name || c.name}</p>
                      <p className="text-xs text-[#9CA3AF]">
                        {c.phone || 'Sans tél.'} {c.city ? `• ${c.city}` : ''}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <span className="inline-block rounded bg-[#6D28D9]/20 px-2 py-0.5 text-[11px] font-bold text-purple-300">
                        {c.client_code}
                      </span>
                      <p className="mt-1 text-[10px] text-[#9CA3AF]">{c.park_vehicles_count} véhicule(s)</p>
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modale Recherche Véhicules du Client */}
      {vehiclePickerOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4" onClick={() => setVehiclePickerOpen(false)}>
          <div
            className="w-full max-w-lg rounded-2xl border border-[#2B2D35] bg-[#1C1D22] p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 border-b border-[#2B2D35] pb-3">
              <div>
                <h3 className="text-base font-extrabold text-white">Véhicules de {vehiclePickerClientName || clientCode}</h3>
                <p className="text-xs text-[#9CA3AF]">Sélectionnez le véhicule concerné pour pré-remplir le Code Auto.</p>
              </div>
              <button
                type="button"
                onClick={() => setVehiclePickerOpen(false)}
                className="rounded-lg p-1 text-gray-400 hover:bg-[#25262E] hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-3 flex gap-2">
              <input
                type="text"
                value={vehicleSearchQ}
                onChange={(e) => {
                  const val = e.target.value;
                  setVehicleSearchQ(val);
                  void fetchClientVehicles(clientCode, val);
                }}
                placeholder="Marque, modèle, immatriculation ou VEH-..."
                className={`${DARK_INPUT_CLS} flex-1`}
              />
              <button
                type="button"
                onClick={() => fetchClientVehicles(clientCode, vehicleSearchQ)}
                className="rounded-md bg-[#FA3C00] px-3 py-2 text-xs font-bold text-white"
              >
                <Search className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-3 max-h-72 space-y-2 overflow-y-auto pr-1">
              {vehicleLoading ? (
                <p className="py-6 text-center text-xs text-[#9CA3AF]">Chargement des véhicules...</p>
              ) : vehicleResults.length === 0 ? (
                <p className="py-6 text-center text-xs text-[#9CA3AF]">Aucun véhicule trouvé dans le parc de ce client.</p>
              ) : (
                vehicleResults.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => selectVehicleRow(v)}
                    className="flex w-full items-center justify-between gap-3 rounded-xl border border-[#2B2D35] bg-[#141519] p-3 text-left transition hover:border-[#FA3C00]"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-white">
                        {v.brand_name} {v.model_name} {v.year ? `(${v.year})` : ''}
                      </p>
                      <p className="text-xs text-[#9CA3AF]">
                        {v.plate_number || 'Sans immat.'} • {formatKm(v.mileage_km)} • {v.fuel_type}
                      </p>
                    </div>
                    <span className="shrink-0 rounded bg-[#FA3C00]/15 px-2.5 py-1 text-[11px] font-bold text-[#FA3C00]">
                      {v.vehicle_code}
                    </span>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modale Aperçu fidèle Devis / Facture avant impression ou WhatsApp */}
      {previewQuote && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-6" onClick={() => setPreviewQuote(null)}>
          <div
            className="flex h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[#2B2D35] bg-[#1C1D22] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#2B2D35] px-5 py-3.5">
              <div>
                <h3 className="text-base font-extrabold text-white">
                  Aperçu — {previewQuote.status === 'validated' || previewQuote.status === 'completed' ? 'Facture / Devis validé' : 'Devis'}{' '}
                  {previewQuote.quote_number}
                </h3>
                <p className="text-xs text-[#9CA3AF]">{previewQuote.title}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => printQuotePdf(previewQuote)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#FA3C00] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#D93400]"
                >
                  <Printer className="h-3.5 w-3.5" />
                  Imprimer / PDF
                </button>
                <button
                  type="button"
                  onClick={() => shareWhatsapp(previewQuote)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-500"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  Partager WhatsApp
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewQuote(null)}
                  className="rounded-lg border border-[#2B2D35] p-1.5 text-gray-400 hover:bg-[#25262E] hover:text-white"
                  aria-label="Fermer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 bg-[#121316] p-3 sm:p-5">
              <iframe
                title={`Aperçu ${previewQuote.quote_number}`}
                srcDoc={buildQuoteDocumentHtml(previewQuote, false)}
                className="h-full w-full rounded-xl border border-[#2B2D35] bg-white"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
