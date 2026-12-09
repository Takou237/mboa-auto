import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { FormModal } from './FormModal';
import { WORK_CATEGORIES } from '../lib/userSpace';
import { appAlert } from '../providers/AlertProvider';
import { useLanguage } from '../providers/LanguageProvider';
import { useTheme } from '../providers/ThemeProvider';
import { userSpaceService } from '../services/userSpaceService';
import type { ThemePalette } from '../theme/colors';
import { useThemedStyles } from '../theme/useThemedStyles';
import type { GaragePartner, ParkVehicle } from '../types';

interface Props {
  garage: GaragePartner | null;
  parkVehicles: ParkVehicle[];
  onClose: () => void;
  onSuccess?: () => void;
}

export function GarageQuoteModal({ garage, parkVehicles, onClose, onSuccess }: Props) {
  const { lang } = useLanguage();
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  const [selectedParkId, setSelectedParkId] = useState<number | null>(null);
  const [vehicleLabel, setVehicleLabel] = useState('');
  const [workCategory, setWorkCategory] = useState<string>('mecanique');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!garage) return;
    setSelectedParkId(parkVehicles[0]?.id ?? null);
    setVehicleLabel('');
    const firstSpec = garage.specialties?.[0] ?? garage.garage_specialties?.[0];
    const matched = WORK_CATEGORIES.find((c) => c.value === firstSpec);
    setWorkCategory(matched ? matched.value : 'mecanique');
    setTitle('');
    setDescription('');
  }, [garage, parkVehicles]);

  const handleSubmit = async () => {
    if (!garage) return;
    if (!title.trim()) {
      appAlert(
        lang === 'fr' ? 'Champ requis' : 'Required field',
        lang === 'fr' ? 'Indiquez l’objet de votre demande de devis.' : 'Please enter a quote title.',
      );
      return;
    }

    setSubmitting(true);
    try {
      await userSpaceService.requestGarageQuote(garage.id, {
        park_vehicle_id: selectedParkId,
        standalone_vehicle_label: selectedParkId ? null : vehicleLabel.trim() || null,
        work_category: workCategory,
        title: title.trim(),
        description: description.trim() || null,
      });
      appAlert(
        lang === 'fr' ? 'Demande envoyée' : 'Request sent',
        lang === 'fr'
          ? 'Votre demande de devis a été transmise au garage. Suivez-la dans Mes Devis.'
          : 'Your quote request was sent to the garage. Track it in My Quotes.',
      );
      onClose();
      onSuccess?.();
    } catch (err) {
      appAlert(
        lang === 'fr' ? 'Erreur' : 'Error',
        err instanceof Error ? err.message : 'Erreur lors de l’envoi.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const garageName = garage?.company_name || garage?.name || 'Garage';

  return (
    <FormModal
      visible={garage !== null}
      title={lang === 'fr' ? `Devis — ${garageName}` : `Quote — ${garageName}`}
      onClose={onClose}
    >
      {parkVehicles.length > 0 && (
        <>
          <Text style={styles.fieldLabel}>
            {lang === 'fr' ? 'Véhicule (Mon Parc)' : 'Vehicle (My Park)'}
          </Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.pillsRow}
          >
            <TouchableOpacity
              style={[styles.pill, selectedParkId === null && styles.pillActive]}
              onPress={() => setSelectedParkId(null)}
            >
              <Text style={[styles.pillText, selectedParkId === null && styles.pillTextActive]}>
                {lang === 'fr' ? 'Autre véhicule' : 'Other vehicle'}
              </Text>
            </TouchableOpacity>
            {parkVehicles.map((pv) => {
              const active = selectedParkId === pv.id;
              return (
                <TouchableOpacity
                  key={pv.id}
                  style={[styles.pill, active && styles.pillActive]}
                  onPress={() => setSelectedParkId(pv.id)}
                >
                  <Text style={[styles.pillText, active && styles.pillTextActive]}>
                    {pv.brand_name} {pv.model_name}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </>
      )}

      {selectedParkId === null && (
        <>
          <Text style={styles.fieldLabel}>
            {lang === 'fr' ? 'Véhicule concerné' : 'Vehicle concerned'}
          </Text>
          <TextInput
            value={vehicleLabel}
            onChangeText={setVehicleLabel}
            style={styles.input}
            placeholder="Ex: Toyota Prado 2018..."
            placeholderTextColor={colors.muted}
          />
        </>
      )}

      <Text style={styles.fieldLabel}>
        {lang === 'fr' ? 'Catégorie de travaux' : 'Work category'}
      </Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.pillsRow}
      >
        {WORK_CATEGORIES.map((cat) => {
          const active = workCategory === cat.value;
          return (
            <TouchableOpacity
              key={cat.value}
              style={[styles.pill, active && styles.pillActive]}
              onPress={() => setWorkCategory(cat.value)}
            >
              <Text style={[styles.pillText, active && styles.pillTextActive]}>
                {lang === 'fr' ? cat.label_fr : cat.label_en}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <Text style={styles.fieldLabel}>
        {lang === 'fr' ? 'Objet de la demande *' : 'Subject *'}
      </Text>
      <TextInput
        value={title}
        onChangeText={setTitle}
        style={styles.input}
        placeholder={lang === 'fr' ? 'Ex: Vidange + plaquettes de frein' : 'Ex: Oil change + brake pads'}
        placeholderTextColor={colors.muted}
      />

      <Text style={styles.fieldLabel}>
        {lang === 'fr' ? 'Description du besoin' : 'Description'}
      </Text>
      <TextInput
        value={description}
        onChangeText={setDescription}
        style={[styles.input, styles.textArea]}
        multiline
        placeholder={lang === 'fr' ? 'Symptômes, pièces souhaitées, urgence...' : 'Symptoms, parts needed...'}
        placeholderTextColor={colors.muted}
      />

      <TouchableOpacity
        style={[styles.submitBtn, submitting && { opacity: 0.6 }]}
        disabled={submitting}
        onPress={handleSubmit}
      >
        {submitting ? (
          <ActivityIndicator color={colors.white} />
        ) : (
          <Text style={styles.submitBtnText}>
            {lang === 'fr' ? 'Envoyer la demande de devis' : 'Send quote request'}
          </Text>
        )}
      </TouchableOpacity>
    </FormModal>
  );
}

const createStyles = (COLORS: ThemePalette) => ({
  fieldLabel: { color: COLORS.textSecondary, fontSize: 12, fontWeight: '700' as const },
  pillsRow: { gap: 6, paddingVertical: 2 },
  pill: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: COLORS.inputBg,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  pillActive: { backgroundColor: COLORS.orangeSoft, borderColor: COLORS.orange },
  pillText: { color: COLORS.textSecondary, fontSize: 12, fontWeight: '600' as const },
  pillTextActive: { color: COLORS.orange, fontWeight: '700' as const },
  input: {
    backgroundColor: COLORS.inputBg,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 42,
    color: COLORS.text,
    fontSize: 14,
  },
  textArea: {
    height: 82,
    textAlignVertical: 'top' as const,
    paddingTop: 10,
  },
  submitBtn: {
    height: 46,
    borderRadius: 10,
    backgroundColor: COLORS.orange,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    marginTop: 4,
  },
  submitBtnText: { color: COLORS.white, fontSize: 14, fontWeight: '800' as const },
});
