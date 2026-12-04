import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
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
  CheckCircle2,
  FileText,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react-native';
import { EmptyStateCard } from '../components/EmptyStateCard';
import { ScreenHeader } from '../components/ScreenHeader';
import { SelectModal } from '../components/SelectModal';
import { resolveMediaUrl } from '../lib/config';
import { formatDate, formatFcfa } from '../lib/format';
import { appendPhotoToFormData, pickPhotos, type PickedPhoto } from '../lib/mediaPicker';
import { getWorkCategories, getWorkCategoryLabel } from '../lib/userSpace';
import type { RootStackParamList } from '../navigation/types';
import { useLanguage } from '../providers/LanguageProvider';
import { useTheme } from '../providers/ThemeProvider';
import { userSpaceService } from '../services/userSpaceService';
import type { ThemePalette } from '../theme/colors';
import { useThemedStyles } from '../theme/useThemedStyles';
import type { Quote, QuoteItem } from '../types';
import { appAlert } from '../providers/AlertProvider';

type Props = NativeStackScreenProps<RootStackParamList, 'Quotes'>;

export function QuotesScreen({ navigation, route }: Props) {
  const { lang, t } = useLanguage();
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const [scope, setScope] = useState<'created' | 'received'>(
    route.params?.initialScope ?? 'received',
  );
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [loading, setLoading] = useState(true);

  // Create quote modal
  const [createOpen, setCreateOpen] = useState(false);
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
      const res = await userSpaceService.getQuotes(scope);
      setQuotes(res.quotes ?? []);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [scope]);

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

  const handleLookup = async () => {
    if (!clientCode.trim() || !vehicleCode.trim()) return;
    try {
      const res = await userSpaceService.lookupPark(clientCode.trim(), vehicleCode.trim());
      setLookupResult(`${res.client_name} • ${res.vehicle_label}`);
    } catch (err) {
      setLookupResult(null);
      appAlert(t.common.error, err instanceof Error ? err.message : t.quotes.codeNotFound);
    }
  };

  const draftTotal = items.reduce(
    (sum, it) => sum + (Number(it.quantity) || 0) * (Number(it.unit_price_fcfa) || 0),
    0,
  );

  const handleCreateQuote = async () => {
    const validItems = items.filter((it) => it.designation.trim().length > 0);
    if (!title.trim() || validItems.length === 0) {
      appAlert(t.common.error, t.quotes.titleLineRequired);
      return;
    }
    setSaving(true);
    try {
      await userSpaceService.createQuote({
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
      });
      setCreateOpen(false);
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
            <TouchableOpacity style={styles.addBtn} onPress={() => setCreateOpen(true)}>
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
            {t.quotes.received}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, scope === 'created' && styles.tabActive]}
          onPress={() => setScope('created')}
        >
          <Text style={[styles.tabText, scope === 'created' && styles.tabTextActive]}>
            {t.quotes.created}
          </Text>
        </TouchableOpacity>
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
                    {item.status === 'validated' && remaining > 0 && (
                      <TouchableOpacity
                        style={styles.payBtn}
                        onPress={() => setPaymentQuote(item)}
                      >
                        <Text style={styles.validateText}>{t.quotes.addPayment}</Text>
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
      <Modal
        visible={createOpen}
        animationType="slide"
        transparent
        onRequestClose={() => setCreateOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setCreateOpen(false)} />
          <SafeAreaView style={styles.modalSheet} edges={['bottom']}>
            <View style={styles.rowBetween}>
              <Text style={styles.modalTitle}>{t.quotes.newQuote}</Text>
              <TouchableOpacity onPress={() => setCreateOpen(false)}>
                <X size={20} color={colors.text} />
              </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={{ gap: 10, paddingVertical: 8 }}>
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
                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    <TextInput
                      value={clientCode}
                      onChangeText={setClientCode}
                      placeholder={t.quotes.clientCodePh}
                      placeholderTextColor={colors.muted}
                      style={[styles.input, { flex: 1 }]}
                    />
                    <TextInput
                      value={vehicleCode}
                      onChangeText={setVehicleCode}
                      placeholder={t.quotes.vehicleCodePh}
                      placeholderTextColor={colors.muted}
                      style={[styles.input, { flex: 1 }]}
                    />
                    <TouchableOpacity style={styles.lookupBtn} onPress={handleLookup}>
                      <Search size={16} color={colors.white} />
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
                      value={String(it.quantity)}
                      onChangeText={(v) =>
                        setItems((prev) =>
                          prev.map((row, i) =>
                            i === idx ? { ...row, quantity: Number(v) || 1 } : row,
                          ),
                        )
                      }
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
                  <Text style={styles.saveBtnText}>{t.quotes.createQuote}</Text>
                )}
              </TouchableOpacity>
            </ScrollView>
          </SafeAreaView>
        </View>
      </Modal>

      {/* Quote Header Modal */}
      <Modal
        visible={headerOpen}
        animationType="slide"
        transparent
        onRequestClose={() => setHeaderOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setHeaderOpen(false)} />
          <View style={styles.modalCard}>
            <View style={styles.rowBetween}>
              <Text style={styles.modalTitle}>{t.quotes.headerTitle}</Text>
              <TouchableOpacity onPress={() => setHeaderOpen(false)}>
                <X size={20} color={colors.text} />
              </TouchableOpacity>
            </View>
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
          </View>
        </View>
      </Modal>

      {/* Validate Modal */}
      <Modal
        visible={validateQuote !== null}
        animationType="slide"
        transparent
        onRequestClose={() => setValidateQuote(null)}
      >
        <View style={styles.modalBackdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setValidateQuote(null)} />
          <View style={styles.modalCard}>
            <View style={styles.rowBetween}>
              <Text style={styles.modalTitle}>
                {t.quotes.validateTitle} {validateQuote?.quote_number}
              </Text>
              <TouchableOpacity onPress={() => setValidateQuote(null)}>
                <X size={20} color={colors.text} />
              </TouchableOpacity>
            </View>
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
          </View>
        </View>
      </Modal>

      {/* Payment Modal */}
      <Modal
        visible={paymentQuote !== null}
        animationType="slide"
        transparent
        onRequestClose={() => setPaymentQuote(null)}
      >
        <View style={styles.modalBackdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setPaymentQuote(null)} />
          <View style={styles.modalCard}>
            <View style={styles.rowBetween}>
              <Text style={styles.modalTitle}>
                {t.quotes.paymentTitle} {paymentQuote?.quote_number}
              </Text>
              <TouchableOpacity onPress={() => setPaymentQuote(null)}>
                <X size={20} color={colors.text} />
              </TouchableOpacity>
            </View>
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
          </View>
        </View>
      </Modal>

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
