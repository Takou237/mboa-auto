import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  FlatList,
  Image,
  Linking,
  Modal,
  Share,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  Building2,
  Camera,
  Car,
  CheckCircle2,
  Download,
  Edit3,
  Eye,
  FileText,
  MessageCircle,
  Mic,
  Plus,
  Search,
  Share2,
  Sparkles,
  Square,
  Trash2,
  User,
  Wrench,
} from 'lucide-react-native';
import { EmptyStateCard } from '../components/EmptyStateCard';
import { ScreenHeader } from '../components/ScreenHeader';
import { FormModal } from '../components/FormModal';
import { SelectModal } from '../components/SelectModal';
import { resolveMediaUrl } from '../lib/config';
import { formatDate, formatFcfa } from '../lib/format';
import {
  ensureMicPermission,
  isVoiceRecordingSupported,
  startVoiceRecording,
  stopVoiceRecording,
} from '../lib/voiceRecorder';
import { appendPhotoToFormData, pickPhotos, type PickedPhoto } from '../lib/mediaPicker';
import { getWorkCategories, getWorkCategoryLabel } from '../lib/userSpace';
import type { RootStackParamList } from '../navigation/types';
import { useLanguage } from '../providers/LanguageProvider';
import { useTheme } from '../providers/ThemeProvider';
import { userSpaceService } from '../services/userSpaceService';
import type { ThemePalette } from '../theme/colors';
import { useThemedStyles } from '../theme/useThemedStyles';
import type { ParkClientOption, ParkVehicleOption, Quote, QuoteItem } from '../types';
import { appAlert } from '../providers/AlertProvider';

type Props = NativeStackScreenProps<RootStackParamList, 'Quotes'>;

export function QuotesScreen({ navigation, route }: Props) {
  const { lang, t } = useLanguage();
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const [scope, setScope] = useState<'created' | 'received'>(
    route.params?.initialScope ?? 'received',
  );
  const [statusFilter, setStatusFilter] = useState<'all' | 'validated'>('all');
  const [receivedQuotes, setReceivedQuotes] = useState<Quote[]>([]);
  const [createdQuotes, setCreatedQuotes] = useState<Quote[]>([]);
  const [loading, setLoading] = useState(true);
  const scopedQuotes = scope === 'received' ? receivedQuotes : createdQuotes;
  const quotes =
    statusFilter === 'validated'
      ? scopedQuotes.filter((q) => q.status === 'validated')
      : scopedQuotes;

  // Preview modal
  const [previewQuote, setPreviewQuote] = useState<Quote | null>(null);

  // Client & Vehicle pickers
  const [clientPickerOpen, setClientPickerOpen] = useState(false);
  const [clientQuery, setClientQuery] = useState('');
  const [clientResults, setClientResults] = useState<ParkClientOption[]>([]);
  const [searchingClients, setSearchingClients] = useState(false);

  const [vehiclePickerOpen, setVehiclePickerOpen] = useState(false);
  const [vehicleQuery, setVehicleQuery] = useState('');
  const [vehicleResults, setVehicleResults] = useState<ParkVehicleOption[]>([]);
  const [searchingVehicles, setSearchingVehicles] = useState(false);

  // Create / Edit quote modal
  const [createOpen, setCreateOpen] = useState(false);
  const [editingQuoteId, setEditingQuoteId] = useState<number | null>(null);
  const [isStandalone, setIsStandalone] = useState(false);
  const [clientCode, setClientCode] = useState('');
  const [vehicleCode, setVehicleCode] = useState('');
  const [lookupResult, setLookupResult] = useState<string | null>(null);
  const [standaloneClientName, setStandaloneClientName] = useState('');
  const [standaloneClientPhone, setStandaloneClientPhone] = useState('');
  const [standaloneVehicleLabel, setStandaloneVehicleLabel] = useState('');
  const [title, setTitle] = useState('');
  const [workCategory, setWorkCategory] = useState('mecanique');
  const [categoryPickerOpen, setCategoryPickerOpen] = useState(false);
  const [items, setItems] = useState<QuoteItem[]>([
    { designation: '', item_type: 'part', quantity: 1, unit_price_fcfa: 0, is_part_replaced: true },
  ]);
  const [saving, setSaving] = useState(false);

  // Voice IA -> Devis
  const [voiceModalOpen, setVoiceModalOpen] = useState(false);
  const [voiceRecording, setVoiceRecording] = useState(false);
  const [voiceGenerating, setVoiceGenerating] = useState(false);
  const [voiceSeconds, setVoiceSeconds] = useState(0);
  const [voiceTranscript, setVoiceTranscript] = useState('');
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (!voiceRecording) {
      pulseAnim.setValue(1);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.18,
          duration: 550,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 550,
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    const timer = setInterval(() => {
      setVoiceSeconds((s) => s + 1);
    }, 1000);
    return () => {
      loop.stop();
      clearInterval(timer);
    };
  }, [voiceRecording, pulseAnim]);

  // Header modal
  const [headerOpen, setHeaderOpen] = useState(false);
  const [companyName, setCompanyName] = useState('');
  const [activityLabel, setActivityLabel] = useState('');
  const [headerPhone, setHeaderPhone] = useState('');
  const [headerCity, setHeaderCity] = useState('');
  const [headerTaxId, setHeaderTaxId] = useState('');
  const [headerLogo, setHeaderLogo] = useState<PickedPhoto | null>(null);
  const [existingLogoPath, setExistingLogoPath] = useState<string | null>(null);

  // Validate / Payment modal
  const [validateQuote, setValidateQuote] = useState<Quote | null>(null);
  const [validateCat, setValidateCat] = useState('mecanique');
  const [advanceAmount, setAdvanceAmount] = useState('');
  const [paymentQuote, setPaymentQuote] = useState<Quote | null>(null);
  const [paymentAmount, setPaymentAmount] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [recRes, creRes] = await Promise.all([
        userSpaceService.getQuotes('received'),
        userSpaceService.getQuotes('created'),
      ]);
      setReceivedQuotes(recRes.quotes ?? []);
      setCreatedQuotes(creRes.quotes ?? []);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const openHeaderModal = async () => {
    try {
      const res = await userSpaceService.getQuoteHeader();
      if (res.header) {
        setCompanyName(res.header.company_name || '');
        setActivityLabel(res.header.activity_label || '');
        setHeaderPhone(res.header.phone || '');
        setHeaderCity(res.header.city || '');
        setHeaderTaxId(res.header.tax_id || '');
        setExistingLogoPath(res.header.logo_path || null);
      }
      setHeaderLogo(null);
    } catch {
      // ignore
    }
    setHeaderOpen(true);
  };

  const handlePickHeaderLogo = async () => {
    const picked = await pickPhotos({ lang, selectionLimit: 1 });
    if (picked[0]) setHeaderLogo(picked[0]);
  };

  const handleSaveHeader = async () => {
    if (!companyName.trim()) {
      appAlert(t.common.error, t.quotes.companyRequired);
      return;
    }
    setSaving(true);
    try {
      let payload: Record<string, unknown> | FormData;
      if (headerLogo) {
        const fd = new FormData();
        fd.append('company_name', companyName.trim());
        if (activityLabel.trim()) fd.append('activity_label', activityLabel.trim());
        if (headerPhone.trim()) fd.append('phone', headerPhone.trim());
        if (headerCity.trim()) fd.append('city', headerCity.trim());
        if (headerTaxId.trim()) fd.append('tax_id', headerTaxId.trim());
        appendPhotoToFormData(fd, 'logo', headerLogo);
        payload = fd;
      } else {
        payload = {
          company_name: companyName.trim(),
          activity_label: activityLabel.trim() || null,
          phone: headerPhone.trim() || null,
          city: headerCity.trim() || null,
          tax_id: headerTaxId.trim() || null,
        };
      }
      await userSpaceService.upsertQuoteHeader(payload);
      setHeaderOpen(false);
      appAlert(t.common.success, t.quotes.headerSaved);
    } catch (err) {
      appAlert(t.common.error, err instanceof Error ? err.message : t.common.error);
    } finally {
      setSaving(false);
    }
  };

  const openClientPicker = async (q = '') => {
    setClientPickerOpen(true);
    setSearchingClients(true);
    try {
      const res = await userSpaceService.searchParkClients(q);
      setClientResults(res.clients ?? []);
    } catch {
      setClientResults([]);
    } finally {
      setSearchingClients(false);
    }
  };

  const openVehiclePicker = async (code = clientCode, q = '') => {
    if (!code.trim()) {
      appAlert(
        t.common.error,
        lang === 'fr'
          ? 'Veuillez d’abord saisir ou sélectionner un code client.'
          : 'Please enter or select a client code first.',
      );
      return;
    }
    setVehiclePickerOpen(true);
    setSearchingVehicles(true);
    try {
      const res = await userSpaceService.fetchClientParkVehicles(code.trim(), q);
      setVehicleResults(res.vehicles ?? []);
    } catch (err) {
      setVehicleResults([]);
      appAlert(t.common.error, err instanceof Error ? err.message : t.quotes.codeNotFound);
    } finally {
      setSearchingVehicles(false);
    }
  };

  const formatQuoteShareText = (q: Quote) => {
    const header = q.author?.quote_header || q.author?.quoteHeader;
    const sender = header?.company_name || q.author?.company_name || q.author?.name || 'MboaAuto';
    const clientName =
      q.is_standalone
        ? q.standalone_client_name || '-'
        : q.client?.name || q.client?.company_name || '-';
    const vehicle =
      q.is_standalone
        ? q.standalone_vehicle_label || '-'
        : q.park_vehicle || q.parkVehicle
          ? `${(q.park_vehicle || q.parkVehicle)!.brand_name} ${(q.park_vehicle || q.parkVehicle)!.model_name}`
          : '-';
    const remaining = Math.max(0, q.total_fcfa - (q.advance_paid_fcfa || 0));
    const lines = (q.items ?? [])
      .map((it) => {
        const qty = Number(it.quantity) || 0;
        const unit = Number(it.unit_price_fcfa) || 0;
        return `• ${it.designation} (x${qty} × ${formatFcfa(unit)}) : ${formatFcfa(qty * unit)}`;
      })
      .join('\n');
    const handleStartWorkFromQuote = async (q: Quote) => {
    try {
      await userSpaceService.createWork({
        quote_id: q.id,
        park_vehicle_id: q.park_vehicle_id ?? null,
        category: q.work_category || 'mecanique',
        title: q.title,
        progress_status: 'in_progress',
      });
      appAlert(
        t.common.success,
        lang === 'fr'
          ? 'Travail démarré dans la liste des travaux.'
          : 'Work order started in Works.',
      );
      navigation.navigate('Works');
    } catch (err) {
      appAlert(t.common.error, err instanceof Error ? err.message : t.common.error);
    }
  };

  return (
      `${sender}\n` +
      `${lang === 'fr' ? 'Devis' : 'Quote'} ${q.quote_number} — ${q.title}\n` +
      `${lang === 'fr' ? 'Client' : 'Client'}: ${clientName}\n` +
      `${lang === 'fr' ? 'Véhicule' : 'Vehicle'}: ${vehicle}\n` +
      `---\n${lines}\n---\n` +
      `*Total: ${formatFcfa(q.total_fcfa)}*` +
      (q.advance_paid_fcfa > 0
        ? `\n${t.quotes.advance}: ${formatFcfa(q.advance_paid_fcfa)} | ${t.quotes.remaining}: ${formatFcfa(remaining)}`
        : '')
    );
  };

  const handleShareQuoteNative = (q: Quote) => {
    Share.share({ message: formatQuoteShareText(q) }).catch(() => {});
  };

  const handleShareQuoteWhatsApp = (q: Quote) => {
    const text = formatQuoteShareText(q);
    Linking.openURL(`https://wa.me/?text=${encodeURIComponent(text)}`).catch(() => {});
  };

  const handleDownloadPdf = async (q: Quote) => {
    try {
      const { url } = await userSpaceService.getQuotePdfUrl(q.id);
      await Linking.openURL(url);
    } catch (err) {
      appAlert(
        t.common.error,
        err instanceof Error
          ? err.message
          : lang === 'fr'
            ? 'Impossible de télécharger le PDF.'
            : 'Unable to download PDF.',
      );
    }
  };

  const draftTotal = items.reduce(
    (sum, it) => sum + (Number(it.quantity) || 0) * (Number(it.unit_price_fcfa) || 0),
    0,
  );

  const formatVoiceDuration = (sec: number) => {
    const m = String(Math.floor(sec / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    return `${m}:${s}`;
  };

  const handleStartVoiceModal = async () => {
    if (voiceGenerating) return;
    if (!isVoiceRecordingSupported()) {
      appAlert(
        lang === 'fr' ? 'Micro non disponible' : 'Mic unavailable',
        lang === 'fr'
          ? 'L’enregistrement vocal natif n’est pas supporté sur cet appareil.'
          : 'Native voice recording is not available on this device.',
      );
      return;
    }
    const ok = await ensureMicPermission(lang);
    if (!ok) {
      appAlert(
        t.common.error,
        lang === 'fr' ? 'Permission microphone refusée.' : 'Microphone permission denied.',
      );
      return;
    }
    try {
      setVoiceSeconds(0);
      setVoiceModalOpen(true);
      await startVoiceRecording();
      setVoiceRecording(true);
    } catch (err) {
      setVoiceModalOpen(false);
      setVoiceRecording(false);
      appAlert(t.common.error, err instanceof Error ? err.message : t.common.error);
    }
  };

  const handleCancelVoiceModal = async () => {
    if (voiceGenerating) return;
    setVoiceRecording(false);
    setVoiceModalOpen(false);
    try {
      await stopVoiceRecording();
    } catch {
      // ignore
    }
  };

  const handleStopAndGenerateVoice = async () => {
    if (voiceGenerating) return;
    setVoiceRecording(false);
    setVoiceGenerating(true);
    try {
      const fileUri = await stopVoiceRecording();
      const formData = new FormData();
      formData.append('lang', lang);
      formData.append('audio', {
        uri: fileUri,
        type: 'audio/mp4',
        name: `constat-${Date.now()}.m4a`,
      } as unknown as Blob);
      const res = await userSpaceService.generateQuoteFromVoice(formData);
      const d = res.draft;
      if (d.title) setTitle(d.title);
      if (d.work_category) setWorkCategory(d.work_category);
      if (d.items?.length) setItems(d.items);
      if (d.transcript) setVoiceTranscript(d.transcript);
      if (d.client_name || d.client_phone || d.vehicle_label) {
        if (!clientCode.trim()) setIsStandalone(true);
        if (d.client_name) setStandaloneClientName(d.client_name);
        if (d.client_phone) setStandaloneClientPhone(d.client_phone);
        if (d.vehicle_label) setStandaloneVehicleLabel(d.vehicle_label);
      }
      setVoiceModalOpen(false);
    } catch (err) {
      setVoiceModalOpen(false);
      appAlert(t.common.error, err instanceof Error ? err.message : t.common.error);
    } finally {
      setVoiceGenerating(false);
    }
  };

  const openNewQuoteModal = () => {
    setEditingQuoteId(null);
    setTitle('');
    setWorkCategory('mecanique');
    setVoiceTranscript('');
    setItems([
      { designation: '', item_type: 'part', quantity: 1, unit_price_fcfa: 0, is_part_replaced: true },
    ]);
    setCreateOpen(true);
  };

  const openEditQuote = (q: Quote) => {
    setEditingQuoteId(q.id);
    setIsStandalone(Boolean(q.is_standalone));
    setClientCode(q.client?.client_code || '');
    setVehicleCode(q.parkVehicle?.vehicle_code || q.park_vehicle?.vehicle_code || '');
    setStandaloneClientName(q.standalone_client_name || '');
    setStandaloneClientPhone(q.standalone_client_phone || '');
    setStandaloneVehicleLabel(q.standalone_vehicle_label || '');
    setTitle(q.title || '');
    setWorkCategory(q.work_category || 'mecanique');
    setVoiceTranscript('');
    setItems(
      q.items && q.items.length > 0
        ? q.items.map((it) => ({
            designation: it.designation,
            item_type: it.item_type,
            quantity: Number(it.quantity) || 1,
            unit_price_fcfa: Number(it.unit_price_fcfa) || 0,
            is_part_replaced: it.item_type === 'part',
          }))
        : [{ designation: '', item_type: 'part', quantity: 1, unit_price_fcfa: 0, is_part_replaced: true }],
    );
    setCreateOpen(true);
  };

  const handleCreateQuote = async () => {
    const validItems = items.filter((it) => it.designation.trim().length > 0);
    if (!title.trim() || validItems.length === 0) {
      appAlert(t.common.error, t.quotes.titleLineRequired);
      return;
    }
    setSaving(true);
    try {
      const payload = {
        is_standalone: isStandalone,
        client_code: !isStandalone ? clientCode.trim() : null,
        vehicle_code: !isStandalone ? vehicleCode.trim() : null,
        standalone_client_name: isStandalone ? standaloneClientName.trim() : null,
        standalone_client_phone: isStandalone ? standaloneClientPhone.trim() : null,
        standalone_vehicle_label: isStandalone ? standaloneVehicleLabel.trim() : null,
        title: title.trim(),
        work_category: workCategory,
        items: validItems.map((it) => ({
          designation: it.designation.trim(),
          item_type: it.item_type,
          quantity: Number(it.quantity) || 1,
          unit_price_fcfa: Number(it.unit_price_fcfa) || 0,
          is_part_replaced: it.item_type === 'part',
        })),
      };
      if (editingQuoteId !== null) {
        await userSpaceService.updateQuote(editingQuoteId, payload);
      } else {
        await userSpaceService.createQuote(payload);
      }
      setCreateOpen(false);
      setEditingQuoteId(null);
      setTitle('');
      setItems([{ designation: '', item_type: 'part', quantity: 1, unit_price_fcfa: 0, is_part_replaced: true }]);
      setScope('created');
      load();
    } catch (err) {
      appAlert(t.common.error, err instanceof Error ? err.message : t.common.error);
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmValidate = async () => {
    if (!validateQuote) return;
    setSaving(true);
    try {
      await userSpaceService.validateQuote(validateQuote.id, {
        work_category: validateCat,
        advance_paid_fcfa: advanceAmount ? Number(advanceAmount) : 0,
      });
      setValidateQuote(null);
      setAdvanceAmount('');
      load();
    } catch (err) {
      appAlert(t.common.error, err instanceof Error ? err.message : t.common.error);
    } finally {
      setSaving(false);
    }
  };

  const handleAddPayment = async () => {
    if (!paymentQuote || !paymentAmount) return;
    setSaving(true);
    try {
      await userSpaceService.addQuotePayment(paymentQuote.id, Number(paymentAmount));
      setPaymentQuote(null);
      setPaymentAmount('');
      load();
    } catch (err) {
      appAlert(t.common.error, err instanceof Error ? err.message : t.common.error);
    } finally {
      setSaving(false);
    }
  };

  const handleStartWorkFromQuote = async (q: Quote) => {
    try {
      await userSpaceService.createWork({
        quote_id: q.id,
        park_vehicle_id: q.park_vehicle_id ?? null,
        category: q.work_category || 'mecanique',
        title: q.title,
        progress_status: 'in_progress',
      });
      appAlert(
        t.common.success,
        lang === 'fr'
          ? 'Travail démarré dans la liste des travaux.'
          : 'Work order started in Works.',
      );
      navigation.navigate('Works');
    } catch (err) {
      appAlert(t.common.error, err instanceof Error ? err.message : t.common.error);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader
        title={t.userSpace.quotes}
        onBack={() => navigation.goBack()}
        rightElement={
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <TouchableOpacity style={styles.iconBtn} onPress={openHeaderModal}>
              <Building2 size={17} color={colors.text} />
            </TouchableOpacity>
            <TouchableOpacity style={styles.addBtn} onPress={openNewQuoteModal}>
              <Plus size={18} color={colors.white} />
            </TouchableOpacity>
          </View>
        }
      />

      <View style={styles.tabs}>
        <TouchableOpacity
          style={[styles.tab, scope === 'received' && styles.tabActive]}
          onPress={() => setScope('received')}
        >
          <Text style={[styles.tabText, scope === 'received' && styles.tabTextActive]}>
            {t.quotes.received} ({receivedQuotes.length})
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, scope === 'created' && styles.tabActive]}
          onPress={() => setScope('created')}
        >
          <Text style={[styles.tabText, scope === 'created' && styles.tabTextActive]}>
            {t.quotes.created} ({createdQuotes.length})
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.filterPillsRow}>
        {(
          [
            { key: 'all' as const, label: lang === 'fr' ? 'Tous' : 'All' },
            {
              key: 'validated' as const,
              label: `${lang === 'fr' ? 'Validés' : 'Validated'} (${scopedQuotes.filter((q) => q.status === 'validated').length})`,
            },
          ]
        ).map((pill) => (
          <TouchableOpacity
            key={pill.key}
            style={[styles.filterPill, statusFilter === pill.key && styles.filterPillActive]}
            onPress={() => setStatusFilter(pill.key)}
          >
            <Text style={[styles.filterPillText, statusFilter === pill.key && styles.filterPillTextActive]}>
              {pill.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.orange} size="large" />
        </View>
      ) : (
        <FlatList
          data={quotes}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={{ padding: 14, gap: 10 }}
          onRefresh={load}
          refreshing={loading}
          renderItem={({ item }) => {
            const remaining = Math.max(0, item.total_fcfa - (item.advance_paid_fcfa || 0));
              const statusLabel =
                item.status === 'validated'
                  ? t.quotes.statusValidated
                  : item.status === 'pending_validation'
                    ? t.quotes.statusPending
                    : item.status === 'rejected'
                      ? t.quotes.statusRejected
                      : item.status === 'completed'
                        ? t.quotes.statusCompleted
                        : t.quotes.statusDraft;
              const handleStartWorkFromQuote = async (q: Quote) => {
    try {
      await userSpaceService.createWork({
        quote_id: q.id,
        park_vehicle_id: q.park_vehicle_id ?? null,
        category: q.work_category || 'mecanique',
        title: q.title,
        progress_status: 'in_progress',
      });
      appAlert(
        t.common.success,
        lang === 'fr'
          ? 'Travail démarré dans la liste des travaux.'
          : 'Work order started in Works.',
      );
      navigation.navigate('Works');
    } catch (err) {
      appAlert(t.common.error, err instanceof Error ? err.message : t.common.error);
    }
  };

  return (
              <View style={styles.card}>
                <View style={styles.rowBetween}>
                  <Text style={styles.num}>{item.quote_number}</Text>
                  <Text style={styles.status}>{statusLabel}</Text>
                </View>
                <Text style={styles.title}>{item.title}</Text>
                <Text style={styles.meta}>
                  {getWorkCategoryLabel(item.work_category, lang)} • {formatDate(item.created_at, lang)}
                </Text>

                {item.advance_paid_fcfa > 0 && (
                  <Text style={styles.advanceText}>
                    {t.quotes.advance}: {formatFcfa(item.advance_paid_fcfa)} • {t.quotes.remaining}:{' '}
                    {formatFcfa(remaining)}
                  </Text>
                )}

                <View style={styles.rowBetween}>
                  <Text style={styles.total}>{formatFcfa(item.total_fcfa)}</Text>
                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    <TouchableOpacity
                      style={styles.previewBtn}
                      onPress={() => handleDownloadPdf(item)}
                    >
                      <Download size={14} color={colors.orange} />
                      <Text style={[styles.previewBtnText, { color: colors.orange }]}>PDF</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.previewBtn}
                      onPress={() => setPreviewQuote(item)}
                    >
                      <Eye size={14} color={colors.purple} />
                      <Text style={styles.previewBtnText}>
                        {lang === 'fr' ? 'Aperçu' : 'Preview'}
                      </Text>
                    </TouchableOpacity>
                    {scope === 'received' && item.status === 'pending_validation' && (
                      <TouchableOpacity
                        style={styles.validateBtn}
                        onPress={() => {
                          setValidateQuote(item);
                          setValidateCat(item.work_category || 'mecanique');
                        }}
                      >
                        <CheckCircle2 size={14} color={colors.white} />
                        <Text style={styles.validateText}>{t.quotes.validate}</Text>
                      </TouchableOpacity>
                    )}
                    {item.status === 'validated' && (
                      <TouchableOpacity
                        style={styles.workBtn}
                        onPress={() => handleStartWorkFromQuote(item)}
                      >
                        <Wrench size={13} color={colors.white} />
                        <Text style={styles.validateText}>
                          {lang === 'fr' ? 'Travail' : 'Work'}
                        </Text>
                      </TouchableOpacity>
                    )}
                    {item.status === 'validated' && remaining > 0 && (
                      <TouchableOpacity
                        style={styles.payBtn}
                        onPress={() => setPaymentQuote(item)}
                      >
                        <Text style={styles.validateText}>{t.quotes.addPayment}</Text>
                      </TouchableOpacity>
                    )}
                    {scope === 'created' && (item.status === 'draft' || item.status === 'pending_validation') && (
                      <TouchableOpacity
                        style={styles.previewBtn}
                        onPress={() => openEditQuote(item)}
                      >
                        <Edit3 size={14} color={colors.text} />
                      </TouchableOpacity>
                    )}
                    {scope === 'created' && (
                      <TouchableOpacity
                        style={styles.delBtn}
                        onPress={async () => {
                          await userSpaceService.deleteQuote(item.id);
                          load();
                        }}
                      >
                        <Trash2 size={15} color={colors.red} />
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              </View>
            );
          }}
          ListEmptyComponent={
            <EmptyStateCard
              icon={<FileText size={32} color={colors.orange} />}
              title={
                scope === 'created'
                  ? lang === 'fr'
                    ? 'Aucun devis créé'
                    : 'No quotes created yet'
                  : lang === 'fr'
                    ? 'Aucun devis reçu'
                    : 'No quotes received yet'
              }
              description={
                scope === 'created'
                  ? lang === 'fr'
                    ? 'Créez un devis professionnel avec votre en-tête et partagez-le à vos clients.'
                    : 'Create a professional quote with your header and share it with clients.'
                  : lang === 'fr'
                    ? 'Partagez votre code client et le code d’un véhicule de votre parc pour recevoir des devis.'
                    : 'Share your client code and a park vehicle code to receive quotes.'
              }
              ctaLabel={
                scope === 'created'
                  ? t.quotes.newQuote
                  : lang === 'fr'
                    ? 'Voir Mon Parc'
                    : 'View My Park'
              }
              ctaIcon={
                scope === 'created' ? (
                  <Plus size={16} color={colors.white} />
                ) : (
                  <Search size={16} color={colors.white} />
                )
              }
              onCtaPress={() =>
                scope === 'created'
                  ? setCreateOpen(true)
                  : navigation.navigate('MainTabs', { screen: 'ParkTab' })
              }
            />
          }
        />
      )}

      {/* Create Quote Modal */}
      <FormModal
        visible={createOpen}
        title={
          editingQuoteId !== null
            ? lang === 'fr'
              ? 'Modifier le devis'
              : 'Edit quote'
            : t.quotes.newQuote
        }
        onClose={() => {
          setCreateOpen(false);
          setEditingQuoteId(null);
        }}
      >
              <View style={styles.tabs}>
                <TouchableOpacity
                  style={[styles.tab, !isStandalone && styles.tabActive]}
                  onPress={() => setIsStandalone(false)}
                >
                  <Text style={[styles.tabText, !isStandalone && styles.tabTextActive]}>
                    {t.quotes.clientMboa}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.tab, isStandalone && styles.tabActive]}
                  onPress={() => setIsStandalone(true)}
                >
                  <Text style={[styles.tabText, isStandalone && styles.tabTextActive]}>
                    {t.quotes.standalone}
                  </Text>
                </TouchableOpacity>
              </View>

              {!isStandalone ? (
                <View style={{ gap: 8 }}>
                  <View style={styles.codeRow}>
                    <TextInput
                      value={clientCode}
                      onChangeText={(v) => {
                        setClientCode(v);
                        setLookupResult(null);
                      }}
                      placeholder={t.quotes.clientCodePh}
                      placeholderTextColor={colors.muted}
                      style={[styles.input, { flex: 1 }]}
                    />
                    <TouchableOpacity
                      style={styles.lookupBtn}
                      onPress={() => openClientPicker(clientQuery)}
                    >
                      <User size={16} color={colors.white} />
                    </TouchableOpacity>
                  </View>
                  <View style={styles.codeRow}>
                    <TextInput
                      value={vehicleCode}
                      onChangeText={(v) => {
                        setVehicleCode(v);
                        setLookupResult(null);
                      }}
                      placeholder={t.quotes.vehicleCodePh}
                      placeholderTextColor={colors.muted}
                      style={[styles.input, { flex: 1 }]}
                    />
                    <TouchableOpacity
                      style={styles.lookupBtn}
                      onPress={() => openVehiclePicker(clientCode, vehicleQuery)}
                    >
                      <Car size={16} color={colors.white} />
                    </TouchableOpacity>
                  </View>
                  {!!lookupResult && <Text style={styles.lookupOk}>{lookupResult}</Text>}
                </View>
              ) : (
                <View style={{ gap: 8 }}>
                  <TextInput
                    value={standaloneClientName}
                    onChangeText={setStandaloneClientName}
                    placeholder={t.quotes.clientNamePh}
                    placeholderTextColor={colors.muted}
                    style={styles.input}
                  />
                  <TextInput
                    value={standaloneClientPhone}
                    onChangeText={setStandaloneClientPhone}
                    placeholder={t.quotes.clientPhonePh}
                    placeholderTextColor={colors.muted}
                    style={styles.input}
                  />
                  <TextInput
                    value={standaloneVehicleLabel}
                    onChangeText={setStandaloneVehicleLabel}
                    placeholder={t.quotes.vehicleLabelPh}
                    placeholderTextColor={colors.muted}
                    style={styles.input}
                  />
                </View>
              )}

              {/* Voice IA -> Devis écrit (bouton mis en évidence) */}
              <View style={styles.voiceBox}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Sparkles size={16} color={colors.orange} />
                  <Text style={styles.voiceTitle}>
                    {lang === 'fr' ? 'Devis rapide par note vocale (IA)' : 'Quick AI Voice Quote'}
                  </Text>
                </View>
                <Text style={styles.meta}>
                  {lang === 'fr'
                    ? 'Dictez les pannes, pièces et prix : l’IA remplit automatiquement tout le devis.'
                    : 'Dictate parts & prices: AI automatically fills out the quote.'}
                </Text>
                <TouchableOpacity
                  activeOpacity={0.88}
                  style={styles.voicePrimaryBtn}
                  onPress={handleStartVoiceModal}
                  disabled={voiceGenerating}
                >
                  <Mic size={19} color={colors.white} />
                  <Text style={styles.voicePrimaryBtnText}>
                    {lang === 'fr'
                      ? 'Enregistrer un vocal (IA)'
                      : 'Record Voice Note (AI)'}
                  </Text>
                </TouchableOpacity>
                {!!voiceTranscript && (
                  <Text style={styles.voiceTranscript} numberOfLines={3}>
                    « {voiceTranscript} »
                  </Text>
                )}
              </View>

              <TextInput
                value={title}
                onChangeText={setTitle}
                placeholder={t.quotes.quoteTitlePh}
                placeholderTextColor={colors.muted}
                style={styles.input}
              />

              <TouchableOpacity
                style={styles.input}
                onPress={() => setCategoryPickerOpen(true)}
              >
                <Text style={{ color: colors.text, lineHeight: 42 }}>
                  {t.quotes.category}: {getWorkCategoryLabel(workCategory, lang)}
                </Text>
              </TouchableOpacity>

              <View style={styles.rowBetween}>
                <Text style={styles.modalTitle}>
                  {t.quotes.lines} ({items.length})
                </Text>
                <TouchableOpacity
                  onPress={() =>
                    setItems((prev) => [
                      ...prev,
                      {
                        designation: '',
                        item_type: 'part',
                        quantity: 1,
                        unit_price_fcfa: 0,
                        is_part_replaced: true,
                      },
                    ])
                  }
                >
                  <Text style={{ color: colors.orange, fontWeight: '700' }}>
                    {t.quotes.addLine}
                  </Text>
                </TouchableOpacity>
              </View>

              {items.map((it, idx) => (
                <View key={idx} style={styles.itemBox}>
                  <View style={{ flexDirection: 'row', gap: 6 }}>
                    {(['part', 'labor'] as const).map((kind) => (
                      <TouchableOpacity
                        key={kind}
                        style={[
                          styles.tab,
                          it.item_type === kind && styles.tabActive,
                          { paddingVertical: 5 },
                        ]}
                        onPress={() =>
                          setItems((prev) =>
                            prev.map((row, i) =>
                              i === idx
                                ? {
                                    ...row,
                                    item_type: kind,
                                    is_part_replaced: kind === 'part',
                                  }
                                : row,
                            ),
                          )
                        }
                      >
                        <Text
                          style={[
                            styles.tabText,
                            it.item_type === kind && styles.tabTextActive,
                            { fontSize: 11 },
                          ]}
                        >
                          {kind === 'part' ? t.quotes.part : t.quotes.labor}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                  <TextInput
                    value={it.designation}
                    onChangeText={(v) =>
                      setItems((prev) =>
                        prev.map((row, i) => (i === idx ? { ...row, designation: v } : row)),
                      )
                    }
                    placeholder={t.quotes.designationPh}
                    placeholderTextColor={colors.muted}
                    style={styles.input}
                  />
                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    <TextInput
                      value={it.quantity > 0 ? String(it.quantity) : ''}
                      onChangeText={(v) => {
                        const cleaned = v.replace(/\D/g, '');
                        setItems((prev) =>
                          prev.map((row, i) =>
                            i === idx ? { ...row, quantity: cleaned === '' ? 0 : Number(cleaned) } : row,
                          ),
                        );
                      }}
                      keyboardType="numeric"
                      placeholder={t.quotes.qtyPh}
                      placeholderTextColor={colors.muted}
                      style={[styles.input, { width: 70 }]}
                    />
                    <TextInput
                      value={it.unit_price_fcfa ? String(it.unit_price_fcfa) : ''}
                      onChangeText={(v) =>
                        setItems((prev) =>
                          prev.map((row, i) =>
                            i === idx ? { ...row, unit_price_fcfa: Number(v) || 0 } : row,
                          ),
                        )
                      }
                      keyboardType="numeric"
                      placeholder={t.quotes.unitPricePh}
                      placeholderTextColor={colors.muted}
                      style={[styles.input, { flex: 1 }]}
                    />
                  </View>
                </View>
              ))}

              <Text style={styles.draftTotal}>
                {t.quotes.total}: {formatFcfa(draftTotal)}
              </Text>

              <TouchableOpacity
                style={styles.saveBtn}
                onPress={handleCreateQuote}
                disabled={saving}
              >
                {saving ? (
                  <ActivityIndicator color={colors.white} />
                ) : (
                  <Text style={styles.saveBtnText}>
                    {editingQuoteId !== null ? t.common.save : t.quotes.createQuote}
                  </Text>
                )}
              </TouchableOpacity>
      </FormModal>

      {/* Quote Header Modal */}
      <FormModal
        visible={headerOpen}
        title={t.quotes.headerTitle}
        onClose={() => setHeaderOpen(false)}
      >
            <TextInput
              value={companyName}
              onChangeText={setCompanyName}
              placeholder={t.quotes.companyPh}
              placeholderTextColor={colors.muted}
              style={styles.input}
            />
            <TextInput
              value={activityLabel}
              onChangeText={setActivityLabel}
              placeholder={t.quotes.activityPh}
              placeholderTextColor={colors.muted}
              style={styles.input}
            />
            <TextInput
              value={headerPhone}
              onChangeText={setHeaderPhone}
              placeholder={t.quotes.phonePh}
              placeholderTextColor={colors.muted}
              style={styles.input}
            />
            <TextInput
              value={headerCity}
              onChangeText={setHeaderCity}
              placeholder={t.quotes.cityPh}
              placeholderTextColor={colors.muted}
              style={styles.input}
            />
            <TextInput
              value={headerTaxId}
              onChangeText={setHeaderTaxId}
              placeholder={t.quotes.taxIdPh}
              placeholderTextColor={colors.muted}
              style={styles.input}
            />
            <View style={styles.logoPickerRow}>
              {(headerLogo?.uri || existingLogoPath) ? (
                <Image
                  source={{ uri: headerLogo?.uri || resolveMediaUrl(existingLogoPath) }}
                  style={styles.logoPreview}
                />
              ) : null}
              <TouchableOpacity style={styles.logoPickerBtn} onPress={handlePickHeaderLogo}>
                <Camera size={16} color={colors.orange} />
                <Text style={styles.logoPickerText}>
                  {headerLogo || existingLogoPath
                    ? lang === 'fr'
                      ? 'Changer le logo'
                      : 'Change logo'
                    : lang === 'fr'
                      ? 'Logo du garage (optionnel)'
                      : 'Garage logo (optional)'}
                </Text>
              </TouchableOpacity>
            </View>
            <TouchableOpacity style={styles.saveBtn} onPress={handleSaveHeader} disabled={saving}>
              {saving ? (
                <ActivityIndicator color={colors.white} />
              ) : (
                <Text style={styles.saveBtnText}>{t.common.save}</Text>
              )}
            </TouchableOpacity>
      </FormModal>

      {/* Validate Modal */}
      <FormModal
        visible={validateQuote !== null}
        title={`${t.quotes.validateTitle} ${validateQuote?.quote_number ?? ''}`}
        onClose={() => setValidateQuote(null)}
      >
            <TextInput
              value={advanceAmount}
              onChangeText={setAdvanceAmount}
              keyboardType="numeric"
              placeholder={t.quotes.advancePh}
              placeholderTextColor={colors.muted}
              style={styles.input}
            />
            <TouchableOpacity
              style={styles.saveBtn}
              onPress={handleConfirmValidate}
              disabled={saving}
            >
              <Text style={styles.saveBtnText}>{t.quotes.confirmValidation}</Text>
            </TouchableOpacity>
      </FormModal>

      {/* Payment Modal */}
      <FormModal
        visible={paymentQuote !== null}
        title={`${t.quotes.paymentTitle} ${paymentQuote?.quote_number ?? ''}`}
        onClose={() => setPaymentQuote(null)}
      >
            <TextInput
              value={paymentAmount}
              onChangeText={setPaymentAmount}
              keyboardType="numeric"
              placeholder={t.quotes.amountPaidPh}
              placeholderTextColor={colors.muted}
              style={styles.input}
            />
            <TouchableOpacity style={styles.saveBtn} onPress={handleAddPayment} disabled={saving}>
              <Text style={styles.saveBtnText}>{t.quotes.savePayment}</Text>
            </TouchableOpacity>
      </FormModal>

      <SelectModal
        visible={categoryPickerOpen}
        title={t.quotes.workCategoryTitle}
        options={getWorkCategories(lang)}
        selectedValue={workCategory}
        searchable={false}
        allowClear={false}
        onSelect={setWorkCategory}
        onClose={() => setCategoryPickerOpen(false)}
      />

      {/* Client Picker Modal */}
      <FormModal
        visible={clientPickerOpen}
        title={lang === 'fr' ? 'Sélectionner un client' : 'Select a client'}
        onClose={() => setClientPickerOpen(false)}
      >
        <View style={styles.codeRow}>
          <TextInput
            value={clientQuery}
            onChangeText={setClientQuery}
            placeholder={lang === 'fr' ? 'Nom, code client, téléphone...' : 'Name, client code, phone...'}
            placeholderTextColor={colors.muted}
            style={[styles.input, { flex: 1 }]}
          />
          <TouchableOpacity
            style={styles.lookupBtn}
            onPress={() => openClientPicker(clientQuery)}
          >
            <Search size={16} color={colors.white} />
          </TouchableOpacity>
        </View>
        {searchingClients ? (
          <ActivityIndicator color={colors.orange} style={{ marginVertical: 16 }} />
        ) : clientResults.length === 0 ? (
          <Text style={styles.meta}>
            {lang === 'fr' ? 'Aucun client trouvé.' : 'No clients found.'}
          </Text>
        ) : (
          clientResults.map((c) => (
            <TouchableOpacity
              key={c.id}
              style={styles.pickerRow}
              onPress={() => {
                setClientCode(c.client_code);
                setVehicleCode('');
                setLookupResult(`${c.company_name || c.name} (${c.client_code})`);
                setClientPickerOpen(false);
              }}
            >
              <View style={{ flex: 1 }}>
                <Text style={styles.title}>{c.company_name || c.name}</Text>
                <Text style={styles.meta}>
                  {c.client_code}
                  {c.phone ? ` • ${c.phone}` : ''}
                  {c.city ? ` • ${c.city}` : ''}
                </Text>
              </View>
              {typeof c.park_vehicles_count === 'number' && (
                <Text style={styles.num}>{c.park_vehicles_count} véh.</Text>
              )}
            </TouchableOpacity>
          ))
        )}
      </FormModal>

      {/* Client Vehicle Picker Modal */}
      <FormModal
        visible={vehiclePickerOpen}
        title={lang === 'fr' ? `Véhicules de ${clientCode}` : `Vehicles for ${clientCode}`}
        onClose={() => setVehiclePickerOpen(false)}
      >
        <View style={styles.codeRow}>
          <TextInput
            value={vehicleQuery}
            onChangeText={setVehicleQuery}
            placeholder={lang === 'fr' ? 'Marque, modèle, immat., code...' : 'Make, model, plate, code...'}
            placeholderTextColor={colors.muted}
            style={[styles.input, { flex: 1 }]}
          />
          <TouchableOpacity
            style={styles.lookupBtn}
            onPress={() => openVehiclePicker(clientCode, vehicleQuery)}
          >
            <Search size={16} color={colors.white} />
          </TouchableOpacity>
        </View>
        {searchingVehicles ? (
          <ActivityIndicator color={colors.orange} style={{ marginVertical: 16 }} />
        ) : vehicleResults.length === 0 ? (
          <Text style={styles.meta}>
            {lang === 'fr' ? 'Aucun véhicule trouvé pour ce client.' : 'No vehicles found for this client.'}
          </Text>
        ) : (
          vehicleResults.map((v) => (
            <TouchableOpacity
              key={v.id}
              style={styles.pickerRow}
              onPress={() => {
                setVehicleCode(v.vehicle_code);
                setLookupResult(`${clientCode} • ${v.brand_name} ${v.model_name} (${v.vehicle_code})`);
                setVehiclePickerOpen(false);
              }}
            >
              <View style={{ flex: 1 }}>
                <Text style={styles.title}>
                  {v.brand_name} {v.model_name} {v.year ? `(${v.year})` : ''}
                </Text>
                <Text style={styles.meta}>
                  {v.vehicle_code}
                  {v.plate_number ? ` • ${v.plate_number}` : ''}
                </Text>
              </View>
            </TouchableOpacity>
          ))
        )}
      </FormModal>

      {/* Quote Preview Modal */}
      <FormModal
        visible={previewQuote !== null}
        title={
          previewQuote
            ? `${lang === 'fr' ? 'Aperçu' : 'Preview'} • ${previewQuote.quote_number}`
            : ''
        }
        onClose={() => setPreviewQuote(null)}
      >
        {previewQuote && (
          <View style={{ gap: 12 }}>
            {(() => {
              const hdr = previewQuote.author?.quote_header || previewQuote.author?.quoteHeader;
              const pv = previewQuote.park_vehicle || previewQuote.parkVehicle;
              const remaining = Math.max(
                0,
                previewQuote.total_fcfa - (previewQuote.advance_paid_fcfa || 0),
              );
              const handleStartWorkFromQuote = async (q: Quote) => {
    try {
      await userSpaceService.createWork({
        quote_id: q.id,
        park_vehicle_id: q.park_vehicle_id ?? null,
        category: q.work_category || 'mecanique',
        title: q.title,
        progress_status: 'in_progress',
      });
      appAlert(
        t.common.success,
        lang === 'fr'
          ? 'Travail démarré dans la liste des travaux.'
          : 'Work order started in Works.',
      );
      navigation.navigate('Works');
    } catch (err) {
      appAlert(t.common.error, err instanceof Error ? err.message : t.common.error);
    }
  };

  return (
                <>
                  <View style={styles.previewHeaderBox}>
                    {hdr?.logo_path ? (
                      <Image
                        source={{ uri: resolveMediaUrl(hdr.logo_path) }}
                        style={styles.logoPreview}
                      />
                    ) : null}
                    <View style={{ flex: 1 }}>
                      <Text style={styles.title}>
                        {hdr?.company_name ||
                          previewQuote.author?.company_name ||
                          previewQuote.author?.name ||
                          'MboaAuto'}
                      </Text>
                      {!!hdr?.activity_label && (
                        <Text style={styles.meta}>{hdr.activity_label}</Text>
                      )}
                      {!!(hdr?.phone || hdr?.city) && (
                        <Text style={styles.meta}>
                          {[hdr?.phone, hdr?.city].filter(Boolean).join(' • ')}
                        </Text>
                      )}
                    </View>
                  </View>

                  <View style={styles.previewMetaBox}>
                    <Text style={styles.title}>{previewQuote.title}</Text>
                    <Text style={styles.meta}>
                      {getWorkCategoryLabel(previewQuote.work_category, lang)} •{' '}
                      {formatDate(previewQuote.created_at, lang)}
                    </Text>
                    <Text style={styles.meta}>
                      {lang === 'fr' ? 'Client' : 'Client'}:{' '}
                      {previewQuote.is_standalone
                        ? previewQuote.standalone_client_name || '-'
                        : previewQuote.client?.company_name || previewQuote.client?.name || '-'}
                    </Text>
                    <Text style={styles.meta}>
                      {lang === 'fr' ? 'Véhicule' : 'Vehicle'}:{' '}
                      {previewQuote.is_standalone
                        ? previewQuote.standalone_vehicle_label || '-'
                        : pv
                          ? `${pv.brand_name} ${pv.model_name}${pv.plate_number ? ` (${pv.plate_number})` : ''}`
                          : '-'}
                    </Text>
                  </View>

                  <View style={{ gap: 6 }}>
                    {(previewQuote.items ?? []).map((it, i) => (
                      <View key={it.id ?? i} style={styles.previewLine}>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.previewLineTitle}>{it.designation}</Text>
                          <Text style={styles.meta}>
                            {it.item_type === 'part' ? t.quotes.part : t.quotes.labor} • x{it.quantity} ×{' '}
                            {formatFcfa(it.unit_price_fcfa)}
                          </Text>
                        </View>
                        <Text style={styles.num}>
                          {formatFcfa(
                            (Number(it.quantity) || 0) * (Number(it.unit_price_fcfa) || 0),
                          )}
                        </Text>
                      </View>
                    ))}
                  </View>

                  <View style={styles.previewTotalsBox}>
                    <View style={styles.rowBetween}>
                      <Text style={[styles.total, { fontSize: 15 }]}>Total</Text>
                      <Text style={styles.total}>{formatFcfa(previewQuote.total_fcfa)}</Text>
                    </View>
                    {previewQuote.advance_paid_fcfa > 0 && (
                      <>
                        <View style={styles.rowBetween}>
                          <Text style={styles.meta}>{t.quotes.advance}</Text>
                          <Text style={styles.advanceText}>
                            {formatFcfa(previewQuote.advance_paid_fcfa)}
                          </Text>
                        </View>
                        <View style={styles.rowBetween}>
                          <Text style={styles.meta}>{t.quotes.remaining}</Text>
                          <Text style={styles.num}>{formatFcfa(remaining)}</Text>
                        </View>
                      </>
                    )}
                  </View>

                  <View style={{ flexDirection: 'row', gap: 10 }}>
                    <TouchableOpacity
                      style={[styles.whatsappBtn, { flex: 1 }]}
                      onPress={() => handleShareQuoteWhatsApp(previewQuote)}
                    >
                      <MessageCircle size={16} color={colors.white} />
                      <Text style={styles.validateText}>WhatsApp</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.saveBtn, { flex: 1, marginTop: 0, flexDirection: 'row', gap: 6 }]}
                      onPress={() => handleDownloadPdf(previewQuote)}
                    >
                      <Download size={16} color={colors.white} />
                      <Text style={styles.validateText}>PDF</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.saveBtn, { flex: 1, marginTop: 0, flexDirection: 'row', gap: 6, backgroundColor: colors.purple }]}
                      onPress={() => handleShareQuoteNative(previewQuote)}
                    >
                      <Share2 size={16} color={colors.white} />
                      <Text style={styles.validateText}>
                        {lang === 'fr' ? 'Partager' : 'Share'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </>
              );
            })()}
          </View>
        )}
      </FormModal>

      {/* Dedicated Voice Recording Popup */}
      <Modal
        visible={voiceModalOpen}
        transparent
        animationType="fade"
        onRequestClose={handleCancelVoiceModal}
      >
        <View style={styles.voiceOverlay}>
          <View style={styles.voiceModalCard}>
            <Text style={styles.voiceModalHeading}>
              {voiceGenerating
                ? lang === 'fr'
                  ? 'Génération du devis...'
                  : 'Generating quote...'
                : lang === 'fr'
                  ? 'Enregistrement en cours'
                  : 'Recording in progress'}
            </Text>

            <Animated.View
              style={[
                styles.voicePulseRing,
                { transform: [{ scale: voiceGenerating ? 1 : pulseAnim }] },
              ]}
            >
              <View
                style={[
                  styles.voiceMicCircle,
                  voiceGenerating && { backgroundColor: colors.orange },
                ]}
              >
                {voiceGenerating ? (
                  <ActivityIndicator size="large" color={colors.white} />
                ) : (
                  <Mic size={34} color={colors.white} />
                )}
              </View>
            </Animated.View>

            <Text style={styles.voiceTimer}>
              {formatVoiceDuration(voiceSeconds)}
            </Text>

            <Text style={styles.voiceModalHint}>
              {voiceGenerating
                ? lang === 'fr'
                  ? 'L’IA Gemini transcrit votre constat et structure les lignes du devis...'
                  : 'Gemini AI is transcribing and structuring your quote...'
                : lang === 'fr'
                  ? 'Parlez clairement : indiquez les pièces, quantités, prix et main-d’œuvre.'
                  : 'Speak clearly: mention parts, quantities, prices and labor.'}
            </Text>

            {!voiceGenerating && (
              <View style={styles.voiceModalActions}>
                <TouchableOpacity
                  style={styles.voiceCancelBtn}
                  onPress={handleCancelVoiceModal}
                >
                  <Text style={styles.voiceCancelText}>
                    {t.common.cancel}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.voiceDoneBtn}
                  onPress={handleStopAndGenerateVoice}
                >
                  <Square size={15} color={colors.white} />
                  <Text style={styles.voiceDoneText}>
                    {lang === 'fr' ? 'Terminer & Générer' : 'Finish & Generate'}
                  </Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const createStyles = (COLORS: ThemePalette) => ({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  center: { flex: 1, alignItems: 'center' as const, justifyContent: 'center' as const },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  addBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: COLORS.orange,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  tabs: {
    flexDirection: 'row' as const,
    margin: 14,
    marginBottom: 4,
    backgroundColor: COLORS.card,
    borderRadius: 12,
    padding: 4,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  tab: { flex: 1, paddingVertical: 10, alignItems: 'center' as const, borderRadius: 9 },
  tabActive: { backgroundColor: COLORS.orange },
  tabText: { color: COLORS.muted, fontWeight: '600' as const, fontSize: 13 },
  tabTextActive: { color: COLORS.white, fontWeight: '700' as const },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    gap: 6,
  },
  rowBetween: { flexDirection: 'row' as const, justifyContent: 'space-between' as const, alignItems: 'center' as const },
  num: { color: COLORS.orange, fontSize: 12, fontWeight: '800' as const },
  status: { color: COLORS.muted, fontSize: 11, textTransform: 'uppercase' as const, fontWeight: '700' as const },
  title: { color: COLORS.heading, fontSize: 15, fontWeight: '700' as const },
  meta: { color: COLORS.muted, fontSize: 12 },
  advanceText: { color: COLORS.emerald, fontSize: 12, fontWeight: '600' as const },
  total: { color: COLORS.heading, fontSize: 16, fontWeight: '900' as const },
  validateBtn: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 5,
    backgroundColor: COLORS.emerald,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
  },
  payBtn: {
    backgroundColor: COLORS.orange,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
  },
  delBtn: { padding: 7, borderRadius: 8, backgroundColor: COLORS.redSoft },
  filterPillsRow: {
    flexDirection: 'row' as const,
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  filterPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 99,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  filterPillActive: { backgroundColor: COLORS.orange, borderColor: COLORS.orange },
  filterPillText: { color: COLORS.muted, fontSize: 12, fontWeight: '600' as const },
  filterPillTextActive: { color: COLORS.white, fontWeight: '700' as const },
  workBtn: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 4,
    backgroundColor: COLORS.purple,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
  },
  previewBtn: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 5,
    backgroundColor: COLORS.purpleSoft,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
  },
  previewBtnText: { color: COLORS.purple, fontSize: 12, fontWeight: '700' as const },
  codeRow: { flexDirection: 'row' as const, gap: 8, alignItems: 'center' as const },
  pickerRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    backgroundColor: COLORS.inputBg,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    padding: 12,
    gap: 8,
  },
  previewHeaderBox: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 10,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  previewMetaBox: {
    backgroundColor: COLORS.inputBg,
    borderRadius: 10,
    padding: 10,
    gap: 3,
  },
  previewLine: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    gap: 8,
  },
  previewLineTitle: { color: COLORS.text, fontSize: 13, fontWeight: '600' as const },
  previewTotalsBox: {
    backgroundColor: COLORS.inputBg,
    borderRadius: 10,
    padding: 10,
    gap: 4,
  },
  voiceBox: {
    backgroundColor: COLORS.orangeSoft,
    borderWidth: 1.5,
    borderColor: COLORS.orange,
    borderRadius: 14,
    padding: 12,
    gap: 8,
  },
  voiceTitle: {
    color: COLORS.heading,
    fontSize: 14,
    fontWeight: '800' as const,
  },
  voicePrimaryBtn: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 8,
    backgroundColor: COLORS.orange,
    paddingVertical: 13,
    borderRadius: 12,
    marginTop: 2,
  },
  voicePrimaryBtnText: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: '800' as const,
  },
  voiceBtn: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 6,
    backgroundColor: COLORS.orange,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 9,
  },
  voiceBtnText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '700' as const,
  },
  voiceTranscript: {
    color: COLORS.text,
    fontSize: 12,
    fontStyle: 'italic' as const,
  },
  voiceOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.72)',
    justifyContent: 'center' as const,
    alignItems: 'center' as const,
    padding: 24,
  },
  voiceModalCard: {
    width: '100%' as const,
    maxWidth: 340,
    backgroundColor: COLORS.surface,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 24,
    alignItems: 'center' as const,
    gap: 14,
  },
  voiceModalHeading: {
    fontSize: 17,
    fontWeight: '800' as const,
    color: COLORS.heading,
    textAlign: 'center' as const,
  },
  voicePulseRing: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: 'rgba(239, 68, 68, 0.18)',
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    marginVertical: 6,
  },
  voiceMicCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: COLORS.red,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  voiceTimer: {
    fontSize: 28,
    fontWeight: '900' as const,
    color: COLORS.heading,
    letterSpacing: 1,
  },
  voiceModalHint: {
    fontSize: 13,
    color: COLORS.muted,
    textAlign: 'center' as const,
    lineHeight: 18,
  },
  voiceModalActions: {
    flexDirection: 'row' as const,
    gap: 10,
    width: '100%' as const,
    marginTop: 6,
  },
  voiceCancelBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.inputBg,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  voiceCancelText: {
    color: COLORS.textSecondary,
    fontSize: 14,
    fontWeight: '700' as const,
  },
  voiceDoneBtn: {
    flex: 1.4,
    flexDirection: 'row' as const,
    gap: 6,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: COLORS.orange,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  voiceDoneText: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: '800' as const,
  },
  whatsappBtn: {
    backgroundColor: '#16A34A',
    borderRadius: 12,
    height: 46,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 6,
  },
  validateText: { color: COLORS.white, fontSize: 12, fontWeight: '700' as const },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.72)', justifyContent: 'flex-end' as const },
  modalSheet: {
    backgroundColor: COLORS.card,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 16,
    maxHeight: '88%' as const,
  },
  modalCard: {
    backgroundColor: COLORS.card,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 16,
    gap: 10,
  },
  modalTitle: { color: COLORS.heading, fontSize: 16, fontWeight: '700' as const },
  input: {
    backgroundColor: COLORS.inputBg,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 44,
    color: COLORS.text,
    fontSize: 14,
  },
  lookupBtn: {
    width: 44,
    height: 44,
    borderRadius: 10,
    backgroundColor: COLORS.orange,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  lookupOk: { color: COLORS.emerald, fontSize: 12, fontWeight: '600' as const },
  itemBox: {
    backgroundColor: COLORS.inputBg,
    borderRadius: 10,
    padding: 10,
    gap: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  draftTotal: { color: COLORS.heading, fontSize: 16, fontWeight: '800' as const, textAlign: 'right' as const },
  logoPickerRow: { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 10 },
  logoPreview: { width: 48, height: 48, borderRadius: 8, backgroundColor: COLORS.inputBg },
  logoPickerBtn: {
    flex: 1,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 8,
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    borderStyle: 'dashed' as const,
    borderColor: COLORS.orange,
    backgroundColor: COLORS.orangeSoft,
    paddingHorizontal: 10,
  },
  logoPickerText: { color: COLORS.orange, fontSize: 13, fontWeight: '700' as const },
  saveBtn: {
    backgroundColor: COLORS.orange,
    borderRadius: 12,
    height: 46,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    marginTop: 4,
  },
  saveBtnText: { color: COLORS.white, fontSize: 15, fontWeight: '700' as const },
});
