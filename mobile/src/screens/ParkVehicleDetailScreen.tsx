import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Linking,
  ScrollView,
  Share,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  Camera,
  Car,
  Edit3,
  ExternalLink,
  FileText,
  Mic,
  Plus,
  Printer,
  QrCode,
  Share2,
  Trash2,
  Wallet,
  Wrench,
} from 'lucide-react-native';
import { DatePickerField } from '../components/DatePickerField';
import { QrCodeSvg } from '../components/QrCodeSvg';
import { ScreenHeader } from '../components/ScreenHeader';
import { FormModal } from '../components/FormModal';
import { PUBLIC_WEB_ORIGIN, resolveMediaUrl } from '../lib/config';
import {
  formatDate,
  formatFcfa,
  formatKm,
  getFuelLabel,
  getTransmissionLabel,
} from '../lib/format';
import { appendPhotoToFormData, pickPhotos, type PickedPhoto } from '../lib/mediaPicker';
import {
  getExpenseCategoryLabel,
  getExpiryBadge,
  getWorkCategoryLabel,
} from '../lib/userSpace';
import type { RootStackParamList } from '../navigation/types';
import { useAuth } from '../providers/AuthProvider';
import { useLanguage } from '../providers/LanguageProvider';
import { useTheme } from '../providers/ThemeProvider';
import { userSpaceService } from '../services/userSpaceService';
import type { ThemePalette } from '../theme/colors';
import { useThemedStyles } from '../theme/useThemedStyles';
import type {
  Expense,
  ParkVehicle,
  Quote,
  QuoteItem,
  VehicleConstat,
} from '../types';
import { appAlert } from '../providers/AlertProvider';

type Props = NativeStackScreenProps<RootStackParamList, 'ParkVehicleDetail'>;
type DetailTab = 'quotes' | 'parts' | 'constats' | 'expenses';

export function ParkVehicleDetailScreen({ navigation, route }: Props) {
  const { parkVehicleId } = route.params;
  const { user } = useAuth();
  const { lang, t } = useLanguage();
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  const [vehicle, setVehicle] = useState<ParkVehicle | null>(null);
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [replacedParts, setReplacedParts] = useState<QuoteItem[]>([]);
  const [constats, setConstats] = useState<VehicleConstat[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<DetailTab>('quotes');

  const [constatModal, setConstatModal] = useState(false);
  const [constatTitle, setConstatTitle] = useState('');
  const [constatDesc, setConstatDesc] = useState('');

  const [editModal, setEditModal] = useState(false);
  const [mileageInput, setMileageInput] = useState('');
  const [plateInput, setPlateInput] = useState('');
  const [insInput, setInsInput] = useState('');
  const [tvInput, setTvInput] = useState('');
  const [vigInput, setVigInput] = useState('');
  const [notesInput, setNotesInput] = useState('');
  const [photoInput, setPhotoInput] = useState<PickedPhoto | null>(null);

  const [payingQuote, setPayingQuote] = useState<Quote | null>(null);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await userSpaceService.getParkVehicleDetail(parkVehicleId);
      setVehicle(res.vehicle);
      setMileageInput(String(res.vehicle.mileage_km ?? 0));
      setPlateInput(res.vehicle.plate_number ?? '');
      setInsInput(res.vehicle.insurance_expires_at?.slice(0, 10) ?? '');
      setTvInput(res.vehicle.technical_visit_expires_at?.slice(0, 10) ?? '');
      setVigInput(res.vehicle.vignette_expires_at?.slice(0, 10) ?? '');
      setNotesInput(res.vehicle.notes ?? '');
      setQuotes(res.validated_quotes ?? res.quotes ?? []);
      setReplacedParts(res.replaced_parts ?? []);
      setConstats(res.constats ?? []);
      setExpenses(res.expenses ?? []);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [parkVehicleId]);

  useEffect(() => {
    load();
  }, [load]);

  const handleAddConstat = async () => {
    if (!constatTitle.trim()) {
      appAlert(t.common.error, lang === 'fr' ? 'Titre requis.' : 'Title is required.');
      return;
    }
    setSaving(true);
    try {
      await userSpaceService.createConstat({
        park_vehicle_id: parkVehicleId,
        type: 'written',
        title: constatTitle.trim(),
        description: constatDesc.trim() || null,
      });
      setConstatModal(false);
      setConstatTitle('');
      setConstatDesc('');
      load();
    } catch (err) {
      appAlert(t.common.error, err instanceof Error ? err.message : t.common.error);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteConstat = (id: number) => {
    appAlert(
      t.common.delete,
      lang === 'fr' ? 'Supprimer ce constat ?' : 'Delete this report?',
      [
        { text: t.common.cancel, style: 'cancel' },
        {
          text: t.common.delete,
          style: 'destructive',
          onPress: async () => {
            try {
              await userSpaceService.deleteConstat(id);
              setConstats((prev) => prev.filter((c) => c.id !== id));
            } catch (err) {
              appAlert(t.common.error, err instanceof Error ? err.message : t.common.error);
            }
          },
        },
      ],
    );
  };

  const handlePickPhoto = async () => {
    const picked = await pickPhotos({ lang, selectionLimit: 1 });
    if (picked[0]) setPhotoInput(picked[0]);
  };

  const handleUpdateVehicle = async () => {
    setSaving(true);
    try {
      let payload: Record<string, unknown> | FormData;
      if (photoInput) {
        const fd = new FormData();
        fd.append('mileage_km', String(Number(mileageInput) || 0));
        if (plateInput.trim()) fd.append('plate_number', plateInput.trim());
        if (insInput.trim()) fd.append('insurance_expires_at', insInput.trim());
        if (tvInput.trim()) fd.append('technical_visit_expires_at', tvInput.trim());
        if (vigInput.trim()) fd.append('vignette_expires_at', vigInput.trim());
        if (notesInput.trim()) fd.append('notes', notesInput.trim());
        appendPhotoToFormData(fd, 'photo', photoInput);
        payload = fd;
      } else {
        payload = {
          mileage_km: Number(mileageInput) || 0,
          plate_number: plateInput.trim() || null,
          insurance_expires_at: insInput.trim() || null,
          technical_visit_expires_at: tvInput.trim() || null,
          vignette_expires_at: vigInput.trim() || null,
          notes: notesInput.trim() || null,
        };
      }
      await userSpaceService.updateParkVehicle(parkVehicleId, payload);
      setPhotoInput(null);
      setEditModal(false);
      load();
    } catch (err) {
      appAlert(t.common.error, err instanceof Error ? err.message : t.common.error);
    } finally {
      setSaving(false);
    }
  };

  const handleAddPayment = async () => {
    if (!payingQuote || !paymentAmount) return;
    const amount = Number(paymentAmount);
    if (!amount || amount <= 0) return;
    setSaving(true);
    try {
      await userSpaceService.addQuotePayment(payingQuote.id, amount);
      setPayingQuote(null);
      setPaymentAmount('');
      load();
    } catch (err) {
      appAlert(t.common.error, err instanceof Error ? err.message : t.common.error);
    } finally {
      setSaving(false);
    }
  };

  const handleShareCode = () => {
    if (!vehicle) return;
    const publicUrl = `${PUBLIC_WEB_ORIGIN}/parc-auto/${encodeURIComponent(vehicle.vehicle_code)}`;
    const clientPart = user?.client_code ? `${t.account.clientCode}: ${user.client_code} • ` : '';
    const vehicleLabel = lang === 'fr' ? 'Code Véhicule' : 'Vehicle Code';
    Share.share({
      message: `${clientPart}${vehicleLabel} (${vehicle.brand_name} ${vehicle.model_name}): ${vehicle.vehicle_code}\n${publicUrl}`,
      url: publicUrl,
    }).catch(() => {});
  };

  const handlePrintQr = async () => {
    if (!vehicle) return;
    try {
      const { url } = await userSpaceService.getParkQrPrintUrl(vehicle.id);
      await Linking.openURL(url);
    } catch (err) {
      appAlert(
        t.common.error,
        err instanceof Error
          ? err.message
          : lang === 'fr'
            ? 'Impossible d’ouvrir la fiche d’impression.'
            : 'Unable to open print sheet.',
      );
    }
  };

  if (loading || !vehicle) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <ScreenHeader title="" onBack={() => navigation.goBack()} />
        <View style={styles.center}>
          <ActivityIndicator color={colors.orange} size="large" />
        </View>
      </SafeAreaView>
    );
  }

  const ins = getExpiryBadge(vehicle.insurance_expires_at, lang, colors);
  const tv = getExpiryBadge(vehicle.technical_visit_expires_at, lang, colors);
  const vig = getExpiryBadge(vehicle.vignette_expires_at, lang, colors);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader
        title={`${vehicle.brand_name} ${vehicle.model_name}`}
        subtitle={vehicle.vehicle_code}
        onBack={() => navigation.goBack()}
        rightElement={
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <TouchableOpacity style={styles.iconBtn} onPress={handleShareCode}>
              <Share2 size={15} color={colors.purple} />
            </TouchableOpacity>
            <TouchableOpacity style={styles.smallBtn} onPress={() => setEditModal(true)}>
              <Edit3 size={14} color={colors.white} />
            </TouchableOpacity>
          </View>
        }
      />

      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Vehicle Info Card */}
        <View style={styles.card}>
          <View style={styles.headerRow}>
            {vehicle.photo_path ? (
              <Image
                source={{ uri: resolveMediaUrl(vehicle.photo_path) }}
                style={styles.vehiclePhoto}
              />
            ) : (
              <View style={[styles.vehiclePhoto, styles.photoPlaceholder]}>
                <Car size={28} color={colors.muted} />
              </View>
            )}
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={styles.sectionTitle}>
                {vehicle.brand_name} {vehicle.model_name}{' '}
                {vehicle.year ? `(${vehicle.year})` : ''}
              </Text>
              <Text style={styles.meta}>
                {vehicle.plate_number || (lang === 'fr' ? 'Sans immat.' : 'No plate')} •{' '}
                {formatKm(vehicle.mileage_km)}
              </Text>
              <Text style={styles.meta}>
                {getFuelLabel(vehicle.fuel_type, lang)} •{' '}
                {getTransmissionLabel(vehicle.transmission, lang)}
              </Text>
            </View>
          </View>

          {!!user?.client_code && (
            <View style={styles.codeHint}>
              <Text style={styles.codeHintText}>
                {lang === 'fr'
                  ? `Pour demander un devis, donnez au mécanicien : Client ${user.client_code} • Véhicule ${vehicle.vehicle_code}`
                  : `To request a quote, share with your mechanic: Client ${user.client_code} • Vehicle ${vehicle.vehicle_code}`}
              </Text>
            </View>
          )}

          <View style={styles.badgesRow}>
            {ins && (
              <View style={[styles.badge, { backgroundColor: ins.bg }]}>
                <Text style={[styles.badgeText, { color: ins.color }]}>
                  {lang === 'fr' ? 'Assurance' : 'Insurance'}: {ins.label}
                </Text>
              </View>
            )}
            {tv && (
              <View style={[styles.badge, { backgroundColor: tv.bg }]}>
                <Text style={[styles.badgeText, { color: tv.color }]}>
                  {lang === 'fr' ? 'Visite' : 'Inspection'}: {tv.label}
                </Text>
              </View>
            )}
            {vig && (
              <View style={[styles.badge, { backgroundColor: vig.bg }]}>
                <Text style={[styles.badgeText, { color: vig.color }]}>
                  {lang === 'fr' ? 'Vignette' : 'Road tax'}: {vig.label}
                </Text>
              </View>
            )}
          </View>
          {!!vehicle.notes && <Text style={styles.notesText}>{vehicle.notes}</Text>}

          <TouchableOpacity
            style={styles.sellParkBtn}
            onPress={() =>
              navigation.navigate('MainTabs', {
                screen: 'SellTab',
                params: {
                  parkVehicle: {
                    id: vehicle.id,
                    brand_name: vehicle.brand_name,
                    model_name: vehicle.model_name,
                    year: vehicle.year,
                    mileage_km: vehicle.mileage_km,
                    fuel_type: vehicle.fuel_type,
                    transmission: vehicle.transmission,
                  },
                  nonce: Date.now(),
                },
              })
            }
          >
            <Car size={16} color={colors.white} />
            <Text style={styles.sellParkBtnText}>
              {lang === 'fr' ? 'Mettre en vente sur MboaAuto' : 'Sell on MboaAuto'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* QR Code & Public History Card */}
        <View style={styles.card}>
          <View style={styles.rowBetween}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <QrCode size={16} color={colors.orange} />
              <Text style={styles.sectionTitle}>
                {lang === 'fr' ? 'Carnet QR Code' : 'QR Code Service Log'}
              </Text>
            </View>
            <Text style={styles.quoteNum}>{vehicle.vehicle_code}</Text>
          </View>
          <View style={styles.qrRow}>
            <QrCodeSvg
              value={`${PUBLIC_WEB_ORIGIN}/parc-auto/${encodeURIComponent(vehicle.vehicle_code)}`}
              size={112}
            />
            <View style={{ flex: 1, gap: 8 }}>
              <Text style={styles.muted}>
                {lang === 'fr'
                  ? 'Scannez ce QR Code pour consulter la fiche et tout l’historique d’entretien du véhicule.'
                  : 'Scan this QR Code to view the vehicle profile and full maintenance history.'}
              </Text>
              <View style={styles.qrActionsRow}>
                <TouchableOpacity
                  style={styles.smallBtn}
                  onPress={() =>
                    navigation.navigate('ParkVehiclePublic', {
                      vehicleCode: vehicle.vehicle_code,
                    })
                  }
                >
                  <ExternalLink size={13} color={colors.white} />
                  <Text style={styles.smallBtnText}>
                    {lang === 'fr' ? 'Historique public' : 'Public history'}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.qrShareBtn} onPress={handlePrintQr}>
                  <Printer size={13} color={colors.purple} />
                  <Text style={styles.qrShareText}>
                    {lang === 'fr' ? 'Imprimer' : 'Print'}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.qrShareBtn} onPress={handleShareCode}>
                  <Share2 size={13} color={colors.purple} />
                  <Text style={styles.qrShareText}>
                    {lang === 'fr' ? 'Partager' : 'Share'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </View>

        {/* Sub-tabs matching Web ParkSection */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabsRow}
        >
          {(
            [
              {
                id: 'quotes' as const,
                icon: FileText,
                label:
                  lang === 'fr'
                    ? `Devis (${quotes.length})`
                    : `Quotes (${quotes.length})`,
              },
              {
                id: 'parts' as const,
                icon: Wrench,
                label:
                  lang === 'fr'
                    ? `Pièces (${replacedParts.length})`
                    : `Parts (${replacedParts.length})`,
              },
              {
                id: 'constats' as const,
                icon: Mic,
                label:
                  lang === 'fr'
                    ? `Constats (${constats.length})`
                    : `Reports (${constats.length})`,
              },
              {
                id: 'expenses' as const,
                icon: Wallet,
                label:
                  lang === 'fr'
                    ? `Dépenses (${expenses.length})`
                    : `Expenses (${expenses.length})`,
              },
            ]
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <TouchableOpacity
                key={tab.id}
                style={[styles.tabPill, active && styles.tabPillActive]}
                onPress={() => setActiveTab(tab.id)}
              >
                <Icon size={14} color={active ? colors.white : colors.muted} />
                <Text style={[styles.tabText, active && styles.tabTextActive]}>
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Tab 1: Validated Quotes */}
        {activeTab === 'quotes' && (
          <View style={styles.tabBody}>
            {quotes.length === 0 ? (
              <View style={styles.card}>
                <Text style={styles.muted}>
                  {lang === 'fr'
                    ? 'Aucun devis validé pour ce véhicule pour le moment.'
                    : 'No validated quotes for this vehicle yet.'}
                </Text>
              </View>
            ) : (
              quotes.map((q) => {
                const remaining = Math.max(0, q.total_fcfa - (q.advance_paid_fcfa || 0));
                const payLabel =
                  q.payment_status === 'paid'
                    ? lang === 'fr'
                      ? 'Soldé'
                      : 'Paid'
                    : q.payment_status === 'partial'
                      ? lang === 'fr'
                        ? 'Avance versée'
                        : 'Partial'
                      : lang === 'fr'
                        ? 'Non payé'
                        : 'Unpaid';
                return (
                  <View key={q.id} style={styles.card}>
                    <View style={styles.rowBetween}>
                      <Text style={styles.quoteNum}>{q.quote_number}</Text>
                      <Text
                        style={[
                          styles.payBadge,
                          q.payment_status === 'paid'
                            ? styles.payPaid
                            : q.payment_status === 'partial'
                              ? styles.payPartial
                              : styles.payUnpaid,
                        ]}
                      >
                        {payLabel}
                      </Text>
                    </View>
                    <Text style={styles.subTitle}>{q.title}</Text>
                    <Text style={styles.muted}>
                      {getWorkCategoryLabel(q.work_category, lang)} •{' '}
                      {q.author?.company_name || q.author?.name || '—'} •{' '}
                      {formatDate(q.validated_at || q.created_at, lang)}
                    </Text>
                    <View style={styles.rowBetween}>
                      <View>
                        <Text style={styles.orangeText}>{formatFcfa(q.total_fcfa)}</Text>
                        <Text style={styles.muted}>
                          {lang === 'fr' ? 'Avance' : 'Paid'}: {formatFcfa(q.advance_paid_fcfa)}
                          {remaining > 0
                            ? ` • ${lang === 'fr' ? 'Reste' : 'Due'}: ${formatFcfa(remaining)}`
                            : ''}
                        </Text>
                      </View>
                      {remaining > 0 && (
                        <TouchableOpacity
                          style={styles.payBtn}
                          onPress={() => {
                            setPayingQuote(q);
                            setPaymentAmount(String(remaining));
                          }}
                        >
                          <Wallet size={13} color={colors.white} />
                          <Text style={styles.smallBtnText}>
                            {lang === 'fr' ? '+ Versement' : '+ Payment'}
                          </Text>
                        </TouchableOpacity>
                      )}
                    </View>
                  </View>
                );
              })
            )}
          </View>
        )}

        {/* Tab 2: Replaced Parts */}
        {activeTab === 'parts' && (
          <View style={styles.card}>
            {replacedParts.length === 0 ? (
              <Text style={styles.muted}>
                {lang === 'fr'
                  ? 'Aucune pièce changée enregistrée sur ce véhicule.'
                  : 'No replaced parts recorded for this vehicle.'}
              </Text>
            ) : (
              replacedParts.map((part, idx) => (
                <View key={part.id ?? idx} style={styles.subItem}>
                  <View style={styles.rowBetween}>
                    <Text style={styles.subTitle}>
                      {part.designation} × {part.quantity}
                    </Text>
                    <Text style={styles.orangeText}>
                      {formatFcfa(
                        part.total_price_fcfa ?? part.quantity * part.unit_price_fcfa,
                      )}
                    </Text>
                  </View>
                  {!!part.quote && (
                    <Text style={styles.date}>
                      {part.quote.quote_number} (
                      {getWorkCategoryLabel(part.quote.work_category || '', lang)}) •{' '}
                      {formatDate(part.quote.validated_at, lang)}
                    </Text>
                  )}
                </View>
              ))
            )}
          </View>
        )}

        {/* Tab 3: Constats */}
        {activeTab === 'constats' && (
          <View style={styles.card}>
            <View style={styles.rowBetween}>
              <Text style={styles.sectionTitle}>
                {lang === 'fr' ? 'Constats' : 'Reports'} ({constats.length})
              </Text>
              <TouchableOpacity
                style={styles.smallBtn}
                onPress={() => setConstatModal(true)}
              >
                <Plus size={14} color={colors.white} />
                <Text style={styles.smallBtnText}>
                  {lang === 'fr' ? 'Ajouter' : 'Add'}
                </Text>
              </TouchableOpacity>
            </View>
            {constats.length === 0 ? (
              <Text style={styles.muted}>
                {lang === 'fr'
                  ? 'Aucun constat enregistré pour ce véhicule.'
                  : 'No reports recorded for this vehicle.'}
              </Text>
            ) : (
              constats.map((c) => (
                <View key={c.id} style={styles.subItem}>
                  <View style={styles.rowBetween}>
                    <Text style={[styles.subTitle, { flex: 1 }]}>{c.title}</Text>
                    {c.author_id === user?.id && (
                      <TouchableOpacity onPress={() => handleDeleteConstat(c.id)}>
                        <Trash2 size={14} color={colors.red} />
                      </TouchableOpacity>
                    )}
                  </View>
                  <Text style={styles.date}>
                    {c.author?.company_name || c.author?.name || '—'} •{' '}
                    {formatDate(c.constat_date || c.created_at, lang)}
                  </Text>
                  {!!c.description && <Text style={styles.muted}>{c.description}</Text>}
                </View>
              ))
            )}
          </View>
        )}

        {/* Tab 4: Expenses */}
        {activeTab === 'expenses' && (
          <View style={styles.card}>
            {expenses.length === 0 ? (
              <Text style={styles.muted}>
                {lang === 'fr'
                  ? 'Aucune dépense enregistrée pour ce véhicule.'
                  : 'No expenses recorded for this vehicle.'}
              </Text>
            ) : (
              expenses.map((e) => (
                <View key={e.id} style={styles.subItem}>
                  <View style={styles.rowBetween}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.subTitle}>{e.title}</Text>
                      <Text style={styles.date}>
                        {formatDate(e.expense_date, lang)} •{' '}
                        {getExpenseCategoryLabel(e.category, lang)}
                      </Text>
                    </View>
                    <Text style={styles.orangeText}>{formatFcfa(e.amount_fcfa)}</Text>
                  </View>
                </View>
              ))
            )}
          </View>
        )}
      </ScrollView>

      {/* Constat Modal */}
      <FormModal
        visible={constatModal}
        title={lang === 'fr' ? 'Nouveau constat écrit' : 'New written report'}
        onClose={() => setConstatModal(false)}
      >
            <TextInput
              value={constatTitle}
              onChangeText={setConstatTitle}
              placeholder={lang === 'fr' ? 'Titre du constat *' : 'Report title *'}
              placeholderTextColor={colors.muted}
              style={styles.input}
            />
            <TextInput
              value={constatDesc}
              onChangeText={setConstatDesc}
              placeholder={lang === 'fr' ? 'Observations détaillées' : 'Detailed observations'}
              placeholderTextColor={colors.muted}
              multiline
              style={[styles.input, { height: 84, textAlignVertical: 'top', paddingTop: 10 }]}
            />
            <TouchableOpacity style={styles.saveBtn} onPress={handleAddConstat} disabled={saving}>
              {saving ? (
                <ActivityIndicator color={colors.white} />
              ) : (
                <Text style={styles.saveBtnText}>{t.common.save}</Text>
              )}
            </TouchableOpacity>
      </FormModal>

      {/* Edit Vehicle Modal */}
      <FormModal
        visible={editModal}
        title={lang === 'fr' ? 'Échéances & Kilométrage' : 'Expiries & Mileage'}
        onClose={() => setEditModal(false)}
      >
            <TextInput
              value={plateInput}
              onChangeText={setPlateInput}
              placeholder={lang === 'fr' ? 'Immatriculation' : 'Plate number'}
              placeholderTextColor={colors.muted}
              style={styles.input}
            />
            <TextInput
              value={mileageInput}
              onChangeText={setMileageInput}
              placeholder={lang === 'fr' ? 'Kilométrage (km)' : 'Mileage (km)'}
              keyboardType="numeric"
              placeholderTextColor={colors.muted}
              style={styles.input}
            />
            <DatePickerField
              value={insInput}
              onChange={setInsInput}
              placeholder={lang === 'fr' ? 'Expiration assurance' : 'Insurance expiry'}
              modalTitle={lang === 'fr' ? 'Expiration assurance' : 'Insurance expiry'}
            />
            <DatePickerField
              value={tvInput}
              onChange={setTvInput}
              placeholder={lang === 'fr' ? 'Expiration visite technique' : 'Inspection expiry'}
              modalTitle={lang === 'fr' ? 'Expiration visite technique' : 'Inspection expiry'}
            />
            <DatePickerField
              value={vigInput}
              onChange={setVigInput}
              placeholder={lang === 'fr' ? 'Expiration vignette' : 'Road tax expiry'}
              modalTitle={lang === 'fr' ? 'Expiration vignette' : 'Road tax expiry'}
            />
            <TextInput
              value={notesInput}
              onChangeText={setNotesInput}
              placeholder={lang === 'fr' ? 'Notes' : 'Notes'}
              placeholderTextColor={colors.muted}
              style={styles.input}
            />
            <View style={styles.photoPickerRow}>
              {(photoInput?.uri || vehicle.photo_path) ? (
                <Image
                  source={{ uri: photoInput?.uri || resolveMediaUrl(vehicle.photo_path) }}
                  style={styles.photoPreview}
                />
              ) : null}
              <TouchableOpacity style={styles.photoPickerBtn} onPress={handlePickPhoto}>
                <Camera size={16} color={colors.orange} />
                <Text style={styles.photoPickerText}>
                  {photoInput || vehicle.photo_path
                    ? lang === 'fr'
                      ? 'Changer la photo'
                      : 'Change photo'
                    : lang === 'fr'
                      ? 'Ajouter une photo'
                      : 'Add photo'}
                </Text>
              </TouchableOpacity>
            </View>
            <TouchableOpacity style={styles.saveBtn} onPress={handleUpdateVehicle} disabled={saving}>
              {saving ? (
                <ActivityIndicator color={colors.white} />
              ) : (
                <Text style={styles.saveBtnText}>{t.common.save}</Text>
              )}
            </TouchableOpacity>
      </FormModal>

      {/* Add Payment Modal */}
      <FormModal
        visible={!!payingQuote}
        title={lang === 'fr' ? 'Ajouter un versement' : 'Record a payment'}
        onClose={() => setPayingQuote(null)}
      >
            <TextInput
              value={paymentAmount}
              onChangeText={setPaymentAmount}
              placeholder={lang === 'fr' ? 'Montant en FCFA' : 'Amount in FCFA'}
              keyboardType="numeric"
              placeholderTextColor={colors.muted}
              style={styles.input}
            />
            <TouchableOpacity style={styles.saveBtn} onPress={handleAddPayment} disabled={saving}>
              {saving ? (
                <ActivityIndicator color={colors.white} />
              ) : (
                <Text style={styles.saveBtnText}>{t.common.save}</Text>
              )}
            </TouchableOpacity>
      </FormModal>
    </SafeAreaView>
  );
}

const createStyles = (COLORS: ThemePalette) => ({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  center: { flex: 1, alignItems: 'center' as const, justifyContent: 'center' as const },
  scroll: { padding: 14, gap: 12, paddingBottom: 32 },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    gap: 8,
  },
  headerRow: { flexDirection: 'row' as const, gap: 12, alignItems: 'center' as const },
  vehiclePhoto: { width: 82, height: 66, borderRadius: 10 },
  photoPlaceholder: {
    backgroundColor: COLORS.inputBg,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  sectionTitle: { color: COLORS.heading, fontSize: 15, fontWeight: '800' as const },
  meta: { color: COLORS.textSecondary, fontSize: 12 },
  codeHint: {
    backgroundColor: COLORS.purpleSoft,
    borderRadius: 8,
    padding: 9,
  },
  codeHintText: { color: COLORS.purple, fontSize: 11, lineHeight: 16, fontWeight: '600' as const },
  notesText: { color: COLORS.textSecondary, fontSize: 12, fontStyle: 'italic' as const },
  sellParkBtn: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 8,
    backgroundColor: COLORS.orange,
    borderRadius: 10,
    paddingVertical: 10,
    marginTop: 4,
  },
  sellParkBtnText: { color: COLORS.white, fontSize: 13, fontWeight: '700' as const },
  qrRow: { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 12 },
  qrActionsRow: { flexDirection: 'row' as const, flexWrap: 'wrap' as const, gap: 8 },
  qrShareBtn: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 5,
    backgroundColor: COLORS.purpleSoft,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
  },
  qrShareText: { color: COLORS.purple, fontSize: 12, fontWeight: '700' as const },
  badgesRow: { flexDirection: 'row' as const, flexWrap: 'wrap' as const, gap: 6 },
  badge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  badgeText: { fontSize: 11, fontWeight: '700' as const },
  tabsRow: { gap: 8, paddingVertical: 2 },
  tabPill: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 6,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  tabPillActive: { backgroundColor: COLORS.orange, borderColor: COLORS.orange },
  tabText: { color: COLORS.muted, fontSize: 12, fontWeight: '700' as const },
  tabTextActive: { color: COLORS.white },
  tabBody: { gap: 10 },
  rowBetween: { flexDirection: 'row' as const, justifyContent: 'space-between' as const, alignItems: 'center' as const, gap: 8 },
  iconBtn: {
    width: 34,
    height: 34,
    borderRadius: 8,
    backgroundColor: COLORS.purpleSoft,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  smallBtn: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 4,
    backgroundColor: COLORS.orange,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
  },
  payBtn: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 4,
    backgroundColor: COLORS.emerald,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
  },
  smallBtnText: { color: COLORS.white, fontSize: 12, fontWeight: '700' as const },
  quoteNum: { color: COLORS.orange, fontSize: 12, fontWeight: '800' as const },
  payBadge: { fontSize: 11, fontWeight: '700' as const, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6, overflow: 'hidden' as const },
  payPaid: { backgroundColor: COLORS.emeraldSoft, color: COLORS.emerald },
  payPartial: { backgroundColor: COLORS.orangeSoft, color: COLORS.orange },
  payUnpaid: { backgroundColor: COLORS.redSoft, color: COLORS.red },
  subItem: {
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    gap: 3,
  },
  subTitle: { color: COLORS.text, fontSize: 13, fontWeight: '700' as const },
  muted: { color: COLORS.muted, fontSize: 12 },
  date: { color: COLORS.muted, fontSize: 11 },
  orangeText: { color: COLORS.orange, fontSize: 13, fontWeight: '800' as const },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end' as const },
  modalCard: {
    backgroundColor: COLORS.card,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 16,
    gap: 10,
  },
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
  saveBtn: {
    backgroundColor: COLORS.orange,
    borderRadius: 12,
    height: 46,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  photoPickerRow: { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 10 },
  photoPreview: { width: 64, height: 48, borderRadius: 8, backgroundColor: COLORS.inputBg },
  photoPickerBtn: {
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
  photoPickerText: { color: COLORS.orange, fontSize: 13, fontWeight: '700' as const },
  saveBtnText: { color: COLORS.white, fontSize: 15, fontWeight: '700' as const },
});
