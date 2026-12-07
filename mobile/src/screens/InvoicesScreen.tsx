import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Linking,
  Share,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  ChevronDown,
  Download,
  Eye,
  FileText,
  MessageCircle,
  Plus,
  Share2,
  Trash2,
} from 'lucide-react-native';
import { EmptyStateCard } from '../components/EmptyStateCard';
import { FormModal } from '../components/FormModal';
import { ScreenHeader } from '../components/ScreenHeader';
import { SelectModal } from '../components/SelectModal';
import { formatDate, formatFcfa } from '../lib/format';
import type { RootStackParamList } from '../navigation/types';
import { appAlert } from '../providers/AlertProvider';
import { useLanguage } from '../providers/LanguageProvider';
import { useTheme } from '../providers/ThemeProvider';
import { userSpaceService } from '../services/userSpaceService';
import type { ThemePalette } from '../theme/colors';
import { useThemedStyles } from '../theme/useThemedStyles';
import type { Quote, QuoteItem } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'Invoices'>;

const PAYMENT_METHODS = [
  { value: 'Espèces', labelFr: 'Espèces', labelEn: 'Cash' },
  { value: 'Orange Money', labelFr: 'Orange Money', labelEn: 'Orange Money' },
  { value: 'MTN MoMo', labelFr: 'MTN MoMo', labelEn: 'MTN MoMo' },
  { value: 'Virement bancaire', labelFr: 'Virement bancaire', labelEn: 'Bank transfer' },
  { value: 'Carte bancaire', labelFr: 'Carte bancaire', labelEn: 'Card' },
];

export function InvoicesScreen({ navigation }: Props) {
  const { lang, t } = useLanguage();
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  const [invoices, setInvoices] = useState<Quote[]>([]);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [previewInvoice, setPreviewInvoice] = useState<Quote | null>(null);
  const [saving, setSaving] = useState(false);

  const [clientName, setClientName] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [vehicleLabel, setVehicleLabel] = useState('');
  const [title, setTitle] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('Espèces');
  const [paidAmount, setPaidAmount] = useState('');
  const [notes, setNotes] = useState('');
  const [methodPickerOpen, setMethodPickerOpen] = useState(false);
  const [items, setItems] = useState<QuoteItem[]>([
    { designation: '', item_type: 'part', quantity: 1, unit_price_fcfa: 0, is_part_replaced: true },
  ]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [creRes, recRes] = await Promise.all([
        userSpaceService.getQuotes('created'),
        userSpaceService.getQuotes('received'),
      ]);
      const all = [...(creRes.quotes ?? []), ...(recRes.quotes ?? [])];
      const uniq = Array.from(new Map(all.map((q) => [q.id, q])).values());
      setInvoices(
        uniq.filter(
          (q) =>
            q.status === 'validated' ||
            q.status === 'completed' ||
            q.payment_status === 'paid' ||
            q.payment_status === 'partial',
        ),
      );
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const draftTotal = items.reduce(
    (sum, it) => sum + (Number(it.quantity) || 0) * (Number(it.unit_price_fcfa) || 0),
    0,
  );

  const handleCreateInvoice = async () => {
    const validItems = items.filter((it) => it.designation.trim().length > 0);
    if (!title.trim() || validItems.length === 0) {
      appAlert(t.common.error, t.quotes.titleLineRequired);
      return;
    }
    setSaving(true);
    try {
      const noteText = [
        `${lang === 'fr' ? 'Moyen de paiement' : 'Payment method'}: ${paymentMethod}`,
        notes.trim(),
      ]
        .filter(Boolean)
        .join(' • ');

      const created = await userSpaceService.createQuote({
        is_standalone: true,
        standalone_client_name: clientName.trim() || (lang === 'fr' ? 'Client comptoir' : 'Walk-in client'),
        standalone_client_phone: clientPhone.trim() || null,
        standalone_vehicle_label: vehicleLabel.trim() || null,
        title: title.trim(),
        work_category: 'mecanique',
        notes: noteText,
        items: validItems.map((it) => ({
          designation: it.designation.trim(),
          item_type: it.item_type,
          quantity: Number(it.quantity) || 1,
          unit_price_fcfa: Number(it.unit_price_fcfa) || 0,
          is_part_replaced: it.item_type === 'part',
        })),
      });

      const quoteId = created.quote?.id;
      if (quoteId) {
        await userSpaceService.validateQuote(quoteId, {
          work_category: 'mecanique',
          advance_paid_fcfa: paidAmount ? Number(paidAmount) : draftTotal,
        });
      }

      setCreateOpen(false);
      setClientName('');
      setClientPhone('');
      setVehicleLabel('');
      setTitle('');
      setPaidAmount('');
      setNotes('');
      setItems([
        { designation: '', item_type: 'part', quantity: 1, unit_price_fcfa: 0, is_part_replaced: true },
      ]);
      load();
    } catch (err) {
      appAlert(t.common.error, err instanceof Error ? err.message : t.common.error);
    } finally {
      setSaving(false);
    }
  };

  const formatInvoiceShareText = (inv: Quote) => {
    const hdr = inv.author?.quote_header || inv.author?.quoteHeader;
    const sender = hdr?.company_name || inv.author?.company_name || inv.author?.name || 'MboaAuto';
    const remaining = Math.max(0, inv.total_fcfa - (inv.advance_paid_fcfa || 0));
    const lines = (inv.items ?? [])
      .map((it) => {
        const qty = Number(it.quantity) || 0;
        const unit = Number(it.unit_price_fcfa) || 0;
        return `• ${it.designation} (x${qty} × ${formatFcfa(unit)}) : ${formatFcfa(qty * unit)}`;
      })
      .join('\n');
    return (
      `${sender}\n` +
      `${lang === 'fr' ? 'FACTURE' : 'INVOICE'} ${inv.quote_number} — ${inv.title}\n` +
      `${lang === 'fr' ? 'Client' : 'Client'}: ${inv.standalone_client_name || inv.client?.name || '-'}\n` +
      (inv.notes ? `${inv.notes}\n` : '') +
      `---\n${lines}\n---\n` +
      `*Total: ${formatFcfa(inv.total_fcfa)}*\n` +
      `${lang === 'fr' ? 'Payé' : 'Paid'}: ${formatFcfa(inv.advance_paid_fcfa || 0)} | ${lang === 'fr' ? 'Reste' : 'Due'}: ${formatFcfa(remaining)}`
    );
  };

  const handleDownloadInvoicePdf = async (inv: Quote) => {
    try {
      const { url } = await userSpaceService.getQuotePdfUrl(inv.id);
      await Linking.openURL(url);
    } catch (err) {
      appAlert(
        lang === 'fr' ? 'Erreur' : 'Error',
        err instanceof Error
          ? err.message
          : lang === 'fr'
            ? 'Impossible de télécharger le PDF.'
            : 'Unable to download PDF.',
      );
    }
  };

  const handleShareInvoiceWhatsAppPdf = async (inv: Quote) => {
    try {
      const { url } = await userSpaceService.getQuotePdfUrl(inv.id);
      const msg = `${inv.quote_number} — ${inv.title}\n📄 PDF : ${url}`;
      await Linking.openURL(`https://wa.me/?text=${encodeURIComponent(msg)}`);
    } catch (err) {
      appAlert(
        lang === 'fr' ? 'Erreur' : 'Error',
        err instanceof Error ? err.message : 'Error',
      );
    }
  };

  const handleShareInvoicePdfNative = async (inv: Quote) => {
    try {
      const { url } = await userSpaceService.getQuotePdfUrl(inv.id);
      await Share.share({
        title: inv.quote_number,
        message: `${inv.quote_number} — ${inv.title}\n${url}`,
        url,
      });
    } catch {
      // ignore
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader
        title={lang === 'fr' ? 'Factures' : 'Invoices'}
        onBack={() => navigation.goBack()}
        rightElement={
          <TouchableOpacity style={styles.addBtn} onPress={() => setCreateOpen(true)}>
            <Plus size={18} color={colors.white} />
          </TouchableOpacity>
        }
      />

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.orange} size="large" />
        </View>
      ) : (
        <FlatList
          data={invoices}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={{ padding: 14, gap: 10, flexGrow: 1 }}
          onRefresh={load}
          refreshing={loading}
          renderItem={({ item }) => {
            const remaining = Math.max(0, item.total_fcfa - (item.advance_paid_fcfa || 0));
            return (
              <View style={styles.card}>
                <View style={styles.rowBetween}>
                  <Text style={styles.num}>{item.quote_number}</Text>
                  <Text
                    style={[
                      styles.payBadge,
                      item.payment_status === 'paid'
                        ? styles.payPaid
                        : item.payment_status === 'partial'
                          ? styles.payPartial
                          : styles.payUnpaid,
                    ]}
                  >
                    {item.payment_status === 'paid'
                      ? lang === 'fr'
                        ? 'Payée'
                        : 'Paid'
                      : item.payment_status === 'partial'
                        ? lang === 'fr'
                          ? 'Partielle'
                          : 'Partial'
                        : lang === 'fr'
                          ? 'À payer'
                          : 'Unpaid'}
                  </Text>
                </View>
                <Text style={styles.title}>{item.title}</Text>
                <Text style={styles.meta}>
                  {item.standalone_client_name || item.client?.name || '-'} •{' '}
                  {formatDate(item.validated_at || item.created_at, lang)}
                </Text>
                {!!item.notes && <Text style={styles.meta}>{item.notes}</Text>}
                <View style={styles.rowBetween}>
                  <View>
                    <Text style={styles.total}>{formatFcfa(item.total_fcfa)}</Text>
                    {remaining > 0 && (
                      <Text style={styles.meta}>
                        {lang === 'fr' ? 'Reste' : 'Due'}: {formatFcfa(remaining)}
                      </Text>
                    )}
                  </View>
                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    <TouchableOpacity
                      style={styles.previewBtn}
                      onPress={() => setPreviewInvoice(item)}
                    >
                      <Eye size={14} color={colors.purple} />
                      <Text style={styles.previewBtnText}>
                        {lang === 'fr' ? 'Aperçu' : 'Preview'}
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.delBtn}
                      onPress={async () => {
                        await userSpaceService.deleteQuote(item.id);
                        load();
                      }}
                    >
                      <Trash2 size={15} color={colors.red} />
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            );
          }}
          ListEmptyComponent={
            <EmptyStateCard
              icon={<FileText size={32} color={colors.orange} />}
              title={lang === 'fr' ? 'Aucune facture' : 'No invoices yet'}
              description={
                lang === 'fr'
                  ? 'Créez directement une facture avec les moyens de paiement et partagez-la.'
                  : 'Create an invoice directly with payment methods and share it.'
              }
              ctaLabel={lang === 'fr' ? 'Nouvelle facture' : 'New invoice'}
              ctaIcon={<Plus size={16} color={colors.white} />}
              onCtaPress={() => setCreateOpen(true)}
            />
          }
        />
      )}

      {/* Create Invoice Modal */}
      <FormModal
        visible={createOpen}
        title={lang === 'fr' ? 'Nouvelle facture' : 'New invoice'}
        onClose={() => setCreateOpen(false)}
      >
        <TextInput
          value={clientName}
          onChangeText={setClientName}
          placeholder={t.quotes.clientNamePh}
          placeholderTextColor={colors.muted}
          style={styles.input}
        />
        <TextInput
          value={clientPhone}
          onChangeText={setClientPhone}
          placeholder={t.quotes.clientPhonePh}
          placeholderTextColor={colors.muted}
          style={styles.input}
        />
        <TextInput
          value={vehicleLabel}
          onChangeText={setVehicleLabel}
          placeholder={t.quotes.vehicleLabelPh}
          placeholderTextColor={colors.muted}
          style={styles.input}
        />
        <TextInput
          value={title}
          onChangeText={setTitle}
          placeholder={lang === 'fr' ? 'Objet de la facture *' : 'Invoice title *'}
          placeholderTextColor={colors.muted}
          style={styles.input}
        />
        <TouchableOpacity
          style={[styles.input, styles.selectRow]}
          onPress={() => setMethodPickerOpen(true)}
        >
          <Text style={{ color: colors.text }}>
            {lang === 'fr' ? 'Moyen de paiement' : 'Payment method'}: {paymentMethod}
          </Text>
          <ChevronDown size={16} color={colors.muted} />
        </TouchableOpacity>

        <View style={styles.rowBetween}>
          <Text style={styles.modalTitle}>
            {t.quotes.lines} ({items.length})
          </Text>
          <TouchableOpacity
            onPress={() =>
              setItems((prev) => [
                ...prev,
                { designation: '', item_type: 'part', quantity: 1, unit_price_fcfa: 0, is_part_replaced: true },
              ])
            }
          >
            <Text style={{ color: colors.orange, fontWeight: '700' }}>{t.quotes.addLine}</Text>
          </TouchableOpacity>
        </View>

        {items.map((it, idx) => (
          <View key={idx} style={styles.itemBox}>
            <TextInput
              value={it.designation}
              onChangeText={(v) =>
                setItems((prev) => prev.map((r, i) => (i === idx ? { ...r, designation: v } : r)))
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
                    prev.map((r, i) =>
                      i === idx ? { ...r, quantity: cleaned === '' ? 0 : Number(cleaned) } : r,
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
                    prev.map((r, i) =>
                      i === idx ? { ...r, unit_price_fcfa: Number(v.replace(/\D/g, '')) || 0 } : r,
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

        <TextInput
          value={paidAmount}
          onChangeText={(v) => setPaidAmount(v.replace(/\D/g, ''))}
          keyboardType="numeric"
          placeholder={
            lang === 'fr'
              ? `Montant payé (défaut: ${formatFcfa(draftTotal)})`
              : `Amount paid (default: ${formatFcfa(draftTotal)})`
          }
          placeholderTextColor={colors.muted}
          style={styles.input}
        />
        <TextInput
          value={notes}
          onChangeText={setNotes}
          placeholder={lang === 'fr' ? 'Notes / Référence transaction...' : 'Notes / Transaction ref...'}
          placeholderTextColor={colors.muted}
          style={styles.input}
        />

        <Text style={styles.draftTotal}>
          Total: {formatFcfa(draftTotal)}
        </Text>

        <TouchableOpacity style={styles.saveBtn} onPress={handleCreateInvoice} disabled={saving}>
          {saving ? (
            <ActivityIndicator color={colors.white} />
          ) : (
            <Text style={styles.saveBtnText}>
              {lang === 'fr' ? 'Créer la facture' : 'Create invoice'}
            </Text>
          )}
        </TouchableOpacity>
      </FormModal>

      {/* Preview Invoice Modal */}
      <FormModal
        visible={previewInvoice !== null}
        title={
          previewInvoice
            ? `${lang === 'fr' ? 'Aperçu Facture' : 'Invoice Preview'} • ${previewInvoice.quote_number}`
            : ''
        }
        onClose={() => setPreviewInvoice(null)}
      >
        {previewInvoice && (
          <View style={{ gap: 12 }}>
            <View style={styles.previewMetaBox}>
              <Text style={styles.title}>{previewInvoice.title}</Text>
              <Text style={styles.meta}>
                {lang === 'fr' ? 'Client' : 'Client'}:{' '}
                {previewInvoice.standalone_client_name || previewInvoice.client?.name || '-'}
              </Text>
              {!!previewInvoice.notes && <Text style={styles.meta}>{previewInvoice.notes}</Text>}
            </View>
            {(previewInvoice.items ?? []).map((it, i) => (
              <View key={it.id ?? i} style={styles.previewLine}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.previewLineTitle}>{it.designation}</Text>
                  <Text style={styles.meta}>
                    x{it.quantity} × {formatFcfa(it.unit_price_fcfa)}
                  </Text>
                </View>
                <Text style={styles.num}>
                  {formatFcfa((Number(it.quantity) || 0) * (Number(it.unit_price_fcfa) || 0))}
                </Text>
              </View>
            ))}
            <View style={styles.previewMetaBox}>
              <View style={styles.rowBetween}>
                <Text style={[styles.total, { fontSize: 15 }]}>Total</Text>
                <Text style={styles.total}>{formatFcfa(previewInvoice.total_fcfa)}</Text>
              </View>
              <View style={styles.rowBetween}>
                <Text style={styles.meta}>{lang === 'fr' ? 'Payé' : 'Paid'}</Text>
                <Text style={styles.num}>{formatFcfa(previewInvoice.advance_paid_fcfa || 0)}</Text>
              </View>
            </View>
            <View style={{ gap: 8 }}>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <TouchableOpacity
                  style={[styles.whatsappBtn, { flex: 1 }]}
                  onPress={() =>
                    Linking.openURL(
                      `https://wa.me/?text=${encodeURIComponent(formatInvoiceShareText(previewInvoice))}`,
                    ).catch(() => {})
                  }
                >
                  <MessageCircle size={16} color={colors.white} />
                  <Text style={styles.saveBtnText}>
                    {lang === 'fr' ? 'WhatsApp (Texte)' : 'WhatsApp (Text)'}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.whatsappBtn, { flex: 1, backgroundColor: '#128C7E' }]}
                  onPress={() => handleShareInvoiceWhatsAppPdf(previewInvoice)}
                >
                  <MessageCircle size={16} color={colors.white} />
                  <Text style={styles.saveBtnText}>WhatsApp (PDF)</Text>
                </TouchableOpacity>
              </View>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <TouchableOpacity
                  style={[styles.saveBtn, { flex: 1, marginTop: 0, flexDirection: 'row', gap: 6 }]}
                  onPress={() => handleDownloadInvoicePdf(previewInvoice)}
                >
                  <Download size={16} color={colors.white} />
                  <Text style={styles.saveBtnText}>
                    {lang === 'fr' ? 'Télécharger PDF' : 'Download PDF'}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.saveBtn, { flex: 1, marginTop: 0, flexDirection: 'row', gap: 6, backgroundColor: colors.purple }]}
                  onPress={() => handleShareInvoicePdfNative(previewInvoice)}
                >
                  <Share2 size={16} color={colors.white} />
                  <Text style={styles.saveBtnText}>
                    {lang === 'fr' ? 'Partager PDF' : 'Share PDF'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        )}
      </FormModal>

      <SelectModal
        visible={methodPickerOpen}
        title={lang === 'fr' ? 'Moyen de paiement' : 'Payment method'}
        options={PAYMENT_METHODS.map((m) => ({
          value: m.value,
          label: lang === 'fr' ? m.labelFr : m.labelEn,
        }))}
        selectedValue={paymentMethod}
        searchable={false}
        allowClear={false}
        onSelect={setPaymentMethod}
        onClose={() => setMethodPickerOpen(false)}
      />
    </SafeAreaView>
  );
}

const createStyles = (COLORS: ThemePalette) => ({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  center: { flex: 1, alignItems: 'center' as const, justifyContent: 'center' as const },
  addBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: COLORS.orange,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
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
  title: { color: COLORS.heading, fontSize: 15, fontWeight: '700' as const },
  meta: { color: COLORS.muted, fontSize: 12 },
  total: { color: COLORS.heading, fontSize: 16, fontWeight: '900' as const },
  payBadge: { fontSize: 11, fontWeight: '700' as const, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6, overflow: 'hidden' as const },
  payPaid: { backgroundColor: COLORS.emeraldSoft, color: COLORS.emerald },
  payPartial: { backgroundColor: COLORS.orangeSoft, color: COLORS.orange },
  payUnpaid: { backgroundColor: COLORS.redSoft, color: COLORS.red },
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
  delBtn: { padding: 7, borderRadius: 8, backgroundColor: COLORS.redSoft },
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
  selectRow: { flexDirection: 'row' as const, alignItems: 'center' as const, justifyContent: 'space-between' as const },
  modalTitle: { color: COLORS.heading, fontSize: 16, fontWeight: '700' as const },
  itemBox: {
    backgroundColor: COLORS.inputBg,
    borderRadius: 10,
    padding: 10,
    gap: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  draftTotal: { color: COLORS.heading, fontSize: 16, fontWeight: '800' as const, textAlign: 'right' as const },
  saveBtn: {
    backgroundColor: COLORS.orange,
    borderRadius: 12,
    height: 46,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  saveBtnText: { color: COLORS.white, fontSize: 14, fontWeight: '700' as const },
  previewMetaBox: { backgroundColor: COLORS.inputBg, borderRadius: 10, padding: 10, gap: 4 },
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
  whatsappBtn: {
    backgroundColor: '#16A34A',
    borderRadius: 12,
    height: 46,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 6,
  },
});
