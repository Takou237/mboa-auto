import React, { useMemo, useState } from 'react';
import {
  Image,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Camera, Check, ChevronDown, Video, X } from 'lucide-react-native';
import { SelectModal, type SelectOption } from '../SelectModal';
import { getNeighborhoodsForCity } from '../../data/cameroonLocations';
import {
  AIRBAGS_OPTIONS,
  BREAKDOWN_ASSIST_OPTIONS,
  CLIMATISATION_OPTIONS,
  COMFORT_ADDITIONAL,
  COMFORT_SEATS_OTHER,
  CORNERING_LIGHTS_OPTIONS,
  CRUISE_CONTROL_OPTIONS,
  DAYTIME_LIGHTS_OPTIONS,
  DOORS_OPTIONS,
  DRIVE_TYPE_OPTIONS,
  ECO_BADGES,
  EMISSION_CLASSES,
  EXTERIOR_COLORS,
  EXTRAS_OTHER,
  EXTRAS_SPECIAL,
  EXTRAS_TIRES,
  HEADLIGHT_OPTIONS,
  INFOTAINMENT_CONNECTIVITY,
  INFOTAINMENT_CONTROL,
  INFOTAINMENT_INSTRUMENTS,
  INFOTAINMENT_MULTIMEDIA,
  INTERIOR_COLORS,
  INTERIOR_MATERIALS,
  MONTHS_FR,
  SECURITY_ASSIST_SYSTEMS,
  SLIDING_DOOR_OPTIONS,
  TOW_BAR_OPTIONS,
  VEHICLE_TYPE_CONDITION_OPTIONS,
} from '../../data/vehicleEquipmentCatalog';
import {
  CAMPER_BODY_TYPES,
  HEAVY_MACHINERY_BODY_TYPES,
  MOTO_BODY_TYPES,
  formatFcfa,
  getBodyTypeLabel,
  getFuelLabel,
  getTransmissionLabel,
  getYearOptions,
} from '../../lib/format';
import { resolveMediaUrl } from '../../lib/config';
import type { PickedPhoto } from '../../lib/mediaPicker';
import type { ThemePalette } from '../../theme/colors';
import { useLanguage } from '../../providers/LanguageProvider';
import { useTheme } from '../../providers/ThemeProvider';
import { useThemedStyles } from '../../theme/useThemedStyles';
import type { MetaFilters, VehicleImage } from '../../types';
import { estimateVehiclePriceFcfa, type SellDraftData } from '../../types/sellFlow';

interface SharedStepProps {
  draft: SellDraftData;
  setDraft: React.Dispatch<React.SetStateAction<SellDraftData>>;
  subStep: number;
  totalSubSteps?: number;
  onBack: () => void;
  onNext: () => void;
}

function toggleArrayItem(arr: string[], item: string): string[] {
  return arr.includes(item) ? arr.filter((x) => x !== item) : [...arr, item];
}

function StepFooter({
  subStep,
  totalSubSteps,
  onBack,
  onNext,
  nextLabel,
}: {
  subStep: number;
  totalSubSteps: number;
  onBack: () => void;
  onNext: () => void;
  nextLabel?: string;
}) {
  const { lang } = useLanguage();
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.footerBar}>
      <TouchableOpacity style={styles.backBtn} onPress={onBack}>
        <Text style={styles.backBtnText}>{lang === 'fr' ? 'Retour' : 'Back'}</Text>
      </TouchableOpacity>
      <Text style={styles.subStepLabel}>
        {subStep}/{totalSubSteps}
      </Text>
      <TouchableOpacity style={styles.nextBtn} onPress={onNext}>
        <Text style={styles.nextBtnText}>
          {nextLabel ??
            (subStep < totalSubSteps
              ? lang === 'fr'
                ? 'Plus loin'
                : 'Next'
              : lang === 'fr'
                ? 'Terminer'
                : 'Done')}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

function PillSelector({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly { value: string; label: string }[];
  value: string;
  onChange: (val: string) => void;
}) {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.fieldGroup}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.pillWrap}>
        {options.map((opt) => {
          const active = value === opt.value;
          return (
            <TouchableOpacity
              key={opt.value}
              style={[styles.pill, active && styles.pillActive]}
              onPress={() => onChange(active ? '' : opt.value)}
            >
              <Text style={[styles.pillText, active && styles.pillTextActive]}>
                {opt.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

function MultiCheckList({
  title,
  items,
  selected,
  onToggle,
}: {
  title: string;
  items: string[];
  selected: string[];
  onToggle: (item: string) => void;
}) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.fieldGroup}>
      <Text style={styles.sectionSubTitle}>{title}</Text>
      <View style={styles.checkList}>
        {items.map((item) => {
          const checked = selected.includes(item);
          return (
            <TouchableOpacity
              key={item}
              style={[styles.checkRow, checked && styles.checkRowActive]}
              onPress={() => onToggle(item)}
              activeOpacity={0.75}
            >
              <View style={[styles.checkbox, checked && styles.checkboxChecked]}>
                {checked && <Check size={12} color={colors.white} />}
              </View>
              <Text style={styles.checkLabel}>{item}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

function ToggleRow({
  label,
  value,
  onValueChange,
}: {
  label: string;
  value: boolean;
  onValueChange: (val: boolean) => void;
}) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.toggleRow}>
      <Text style={styles.toggleLabel}>{label}</Text>
      <Switch
        value={value}
        onValueChange={onValueChange}
        trackColor={{ false: colors.border, true: colors.purple }}
        thumbColor={colors.white}
      />
    </View>
  );
}

export function Step1VehicleDataForm({
  draft,
  setDraft,
  meta,
  subStep,
  onBack,
  onNext,
}: SharedStepProps & { meta: MetaFilters | null }) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const [picker, setPicker] = useState<
    'brand' | 'model' | 'body' | 'year' | 'month' | 'huMonth' | null
  >(null);

  const filteredBrands = useMemo(
    () =>
      (meta?.brands ?? []).filter((b) =>
        (b.car_models ?? []).some((m) => !m.vehicle_type || m.vehicle_type === draft.vehicleType),
      ),
    [meta?.brands, draft.vehicleType],
  );
  const selectedBrand = useMemo(
    () => (meta?.brands ?? []).find((b) => String(b.id) === draft.brandId),
    [meta?.brands, draft.brandId],
  );
  const models = useMemo(
    () =>
      (selectedBrand?.car_models ?? []).filter(
        (m) => !m.vehicle_type || m.vehicle_type === draft.vehicleType,
      ),
    [selectedBrand, draft.vehicleType],
  );

  const bodyOptions = useMemo(() => {
    if (draft.vehicleType === 'moto') {
      return MOTO_BODY_TYPES.map((m) => ({ value: m.value, label: m.fr }));
    }
    if (draft.vehicleType === 'camper') {
      return CAMPER_BODY_TYPES.map((c) => ({ value: c.value, label: c.fr }));
    }
    if (draft.vehicleType === 'heavy_machinery') {
      return HEAVY_MACHINERY_BODY_TYPES.map((h) => ({ value: h.value, label: h.fr }));
    }
    return [
      { value: 'berline', label: 'Berline' },
      { value: 'suv', label: 'SUV / 4x4' },
      { value: 'pickup', label: 'Pick-up' },
      { value: 'citadine', label: 'Citadine' },
      { value: 'utilitaire', label: 'Utilitaire' },
      { value: 'coupe', label: 'Coupé / Sport' },
      { value: 'break', label: 'Break' },
      { value: 'cabriolet', label: 'Cabriolet' },
      { value: 'monospace', label: 'Monospace' },
    ];
  }, [draft.vehicleType]);

  const pickerConfig = useMemo((): {
    title: string;
    options: SelectOption[];
    searchable: boolean;
  } => {
    if (picker === 'brand') {
      return {
        title: 'Marque',
        searchable: true,
        options: filteredBrands.map((b) => ({ value: String(b.id), label: b.name })),
      };
    }
    if (picker === 'model') {
      return {
        title: 'Modèle',
        searchable: true,
        options: models.map((m) => ({ value: String(m.id), label: m.name })),
      };
    }
    if (picker === 'body') {
      return { title: 'Carrosserie', searchable: true, options: bodyOptions };
    }
    if (picker === 'year') {
      const yrs: SelectOption[] = getYearOptions(new Date().getFullYear() + 1, 1900).map((y) => ({
        value: String(y),
        label: String(y),
      }));
      return { title: 'Année', searchable: true, options: yrs };
    }
    if (picker === 'month') {
      return { title: 'Mois', searchable: false, options: MONTHS_FR };
    }
    if (picker === 'huMonth') {
      return { title: 'Visite technique (Mois)', searchable: false, options: MONTHS_FR };
    }
    return { title: '', options: [], searchable: false };
  }, [picker, filteredBrands, models, bodyOptions]);

  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>
        {subStep === 1
          ? '1.1 Données de base & Carrosserie'
          : subStep === 2
            ? '1.2 Motorisation, Transmission & Consommation'
            : '1.3 État, Historique & Contrôle technique'}
      </Text>

      {subStep === 1 && (
        <View style={styles.body}>
          <PillSelector
            label="Type d'annonce *"
            value={draft.listingType}
            options={[
              { value: 'sale', label: 'À vendre' },
              { value: 'rent', label: 'À louer' },
            ]}
            onChange={(val) => {
              if (!val) return;
              setDraft((p) => ({
                ...p,
                listingType: val as SellDraftData['listingType'],
              }));
            }}
          />
          <PillSelector
            label="Catégorie de véhicule"
            value={draft.vehicleType}
            options={[
              { value: 'car', label: 'Voiture' },
              { value: 'pickup', label: '4x4 / Pick-up' },
              { value: 'moto', label: 'Moto' },
              { value: 'utility', label: 'Utilitaire' },
              { value: 'camper', label: 'Camping-car' },
              { value: 'heavy_machinery', label: 'Engin lourd' },
            ]}
            onChange={(val) => {
              if (!val) return;
              const nextType = val as SellDraftData['vehicleType'];
              setDraft((p) => ({
                ...p,
                vehicleType: nextType,
                brandId: '',
                brandName: '',
                carModelId: '',
                modelName: '',
                bodyType:
                  nextType === 'moto'
                    ? 'moto'
                    : nextType === 'pickup'
                      ? 'pickup'
                      : nextType === 'utility'
                        ? 'utilitaire'
                        : nextType === 'camper'
                          ? 'camper_van'
                          : nextType === 'heavy_machinery'
                            ? 'pelle'
                            : 'berline',
              }));
            }}
          />

          <View style={styles.row2}>
            <TouchableOpacity style={styles.selectBox} onPress={() => setPicker('brand')}>
              <Text style={styles.selectLabel}>Marque *</Text>
              <View style={styles.selectValueRow}>
                <Text style={styles.selectValue} numberOfLines={1}>
                  {draft.brandName || 'Choisir'}
                </Text>
                <ChevronDown size={16} color={colors.muted} />
              </View>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.selectBox}
              disabled={!draft.brandId}
              onPress={() => setPicker('model')}
            >
              <Text style={styles.selectLabel}>Modèle *</Text>
              <View style={styles.selectValueRow}>
                <Text style={styles.selectValue} numberOfLines={1}>
                  {draft.modelName || 'Choisir'}
                </Text>
                <ChevronDown size={16} color={colors.muted} />
              </View>
            </TouchableOpacity>
          </View>

          <View style={styles.row2}>
            <TouchableOpacity style={styles.selectBox} onPress={() => setPicker('year')}>
              <Text style={styles.selectLabel}>1ère immatriculation (Année)</Text>
              <View style={styles.selectValueRow}>
                <Text style={styles.selectValue}>{draft.year}</Text>
                <ChevronDown size={16} color={colors.muted} />
              </View>
            </TouchableOpacity>
            <TouchableOpacity style={styles.selectBox} onPress={() => setPicker('month')}>
              <Text style={styles.selectLabel}>Mois</Text>
              <View style={styles.selectValueRow}>
                <Text style={styles.selectValue}>
                  {MONTHS_FR.find((m) => m.value === draft.month)?.label || draft.month}
                </Text>
                <ChevronDown size={16} color={colors.muted} />
              </View>
            </TouchableOpacity>
          </View>

          <TouchableOpacity style={styles.selectBox} onPress={() => setPicker('body')}>
            <Text style={styles.selectLabel}>Carrosserie</Text>
            <View style={styles.selectValueRow}>
              <Text style={styles.selectValue}>
                {getBodyTypeLabel(draft.bodyType, 'fr')}
              </Text>
              <ChevronDown size={16} color={colors.muted} />
            </View>
          </TouchableOpacity>

          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Kilométrage (km) *</Text>
            <TextInput
              style={styles.input}
              keyboardType="numeric"
              value={draft.mileageKm}
              onChangeText={(v) => setDraft((p) => ({ ...p, mileageKm: v.replace(/\D/g, '') }))}
              placeholder="ex: 85000"
              placeholderTextColor={colors.muted}
            />
          </View>

          {draft.vehicleType !== 'moto' && draft.vehicleType !== 'heavy_machinery' && (
            <>
              <PillSelector
                label="Nombre de portes"
                value={draft.doors}
                options={DOORS_OPTIONS.map((d) => ({ value: d, label: d }))}
                onChange={(v) =>
                  setDraft((p) => ({ ...p, doors: v as SellDraftData['doors'] }))
                }
              />
              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Nombre de places</Text>
                <TextInput
                  style={styles.input}
                  keyboardType="numeric"
                  value={draft.seats}
                  onChangeText={(v) => setDraft((p) => ({ ...p, seats: v.replace(/\D/g, '') }))}
                  placeholder="5"
                  placeholderTextColor={colors.muted}
                />
              </View>
              <PillSelector
                label="Porte coulissante"
                value={draft.slidingDoor}
                options={SLIDING_DOOR_OPTIONS.map((s) => ({ value: s, label: s }))}
                onChange={(v) => setDraft((p) => ({ ...p, slidingDoor: v }))}
              />
            </>
          )}
        </View>
      )}

      {subStep === 2 && (
        <View style={styles.body}>
          <PillSelector
            label="Carburant"
            value={draft.fuelType}
            options={['essence', 'diesel', 'hybride', 'electrique', 'autre'].map((f) => ({
              value: f,
              label: getFuelLabel(f, 'fr'),
            }))}
            onChange={(v) =>
              v && setDraft((p) => ({ ...p, fuelType: v as SellDraftData['fuelType'] }))
            }
          />

          <View style={styles.row2}>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>Puissance</Text>
              <TextInput
                style={styles.input}
                keyboardType="numeric"
                value={draft.powerValue}
                onChangeText={(v) =>
                  setDraft((p) => ({ ...p, powerValue: v.replace(/\D/g, '') }))
                }
                placeholder="ex: 150"
                placeholderTextColor={colors.muted}
              />
            </View>
            <View style={{ width: 110 }}>
              <Text style={styles.label}>Unité</Text>
              <View style={styles.segmentRow}>
                {(['ch', 'kW'] as const).map((unit) => (
                  <TouchableOpacity
                    key={unit}
                    style={[styles.segmentBtn, draft.powerUnit === unit && styles.segmentBtnActive]}
                    onPress={() => setDraft((p) => ({ ...p, powerUnit: unit }))}
                  >
                    <Text
                      style={[
                        styles.segmentText,
                        draft.powerUnit === unit && styles.segmentTextActive,
                      ]}
                    >
                      {unit}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Cylindrée (cm³)</Text>
            <TextInput
              style={styles.input}
              keyboardType="numeric"
              value={draft.displacementCc}
              onChangeText={(v) =>
                setDraft((p) => ({ ...p, displacementCc: v.replace(/\D/g, '') }))
              }
              placeholder="ex: 1998"
              placeholderTextColor={colors.muted}
            />
          </View>

          <PillSelector
            label="Boîte de vitesses"
            value={draft.transmission}
            options={['automatique', 'manuelle', 'semi_automatique'].map((tr) => ({
              value: tr,
              label: getTransmissionLabel(tr, 'fr'),
            }))}
            onChange={(v) =>
              v &&
              setDraft((p) => ({ ...p, transmission: v as SellDraftData['transmission'] }))
            }
          />

          <ToggleRow
            label="Palettes au volant"
            value={draft.paddleShifters}
            onValueChange={(v) => setDraft((p) => ({ ...p, paddleShifters: v }))}
          />

          <PillSelector
            label="Transmission / Motricité"
            value={draft.driveType}
            options={DRIVE_TYPE_OPTIONS.map((d) => ({ value: d, label: d }))}
            onChange={(v) => setDraft((p) => ({ ...p, driveType: v }))}
          />

          <PillSelector
            label="Classe d’émission"
            value={draft.emissionClass}
            options={EMISSION_CLASSES.map((e) => ({ value: e, label: e }))}
            onChange={(v) => setDraft((p) => ({ ...p, emissionClass: v }))}
          />

          <PillSelector
            label="Vignette écologique"
            value={draft.ecoBadge}
            options={ECO_BADGES.map((e) => ({ value: e, label: e }))}
            onChange={(v) => setDraft((p) => ({ ...p, ecoBadge: v }))}
          />

          <ToggleRow
            label="Filtre à particules"
            value={draft.particulateFilter}
            onValueChange={(v) => setDraft((p) => ({ ...p, particulateFilter: v }))}
          />
          <ToggleRow
            label="Système Start/Stop"
            value={draft.startStop}
            onValueChange={(v) => setDraft((p) => ({ ...p, startStop: v }))}
          />

          <View style={styles.row2}>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>Conso. mixte (L/100km)</Text>
              <TextInput
                style={styles.input}
                keyboardType="decimal-pad"
                value={draft.consumptionCombined}
                onChangeText={(v) => setDraft((p) => ({ ...p, consumptionCombined: v }))}
                placeholder="6.8"
                placeholderTextColor={colors.muted}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>CO₂ (g/km)</Text>
              <TextInput
                style={styles.input}
                keyboardType="numeric"
                value={draft.co2Emission}
                onChangeText={(v) => setDraft((p) => ({ ...p, co2Emission: v }))}
                placeholder="145"
                placeholderTextColor={colors.muted}
              />
            </View>
          </View>
        </View>
      )}

      {subStep === 3 && (
        <View style={styles.body}>
          <PillSelector
            label="État / Provenance"
            value={draft.condition}
            options={VEHICLE_TYPE_CONDITION_OPTIONS}
            onChange={(v) =>
              v && setDraft((p) => ({ ...p, condition: v as SellDraftData['condition'] }))
            }
          />

          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Nombre de propriétaires précédents</Text>
            <TextInput
              style={styles.input}
              keyboardType="numeric"
              value={draft.ownersCount}
              onChangeText={(v) =>
                setDraft((p) => ({ ...p, ownersCount: v.replace(/\D/g, '') }))
              }
              placeholder="ex: 1"
              placeholderTextColor={colors.muted}
            />
          </View>

          <PillSelector
            label="Véhicule endommagé ?"
            value={draft.damagedVehicle}
            options={[
              { value: 'non', label: 'Non' },
              { value: 'oui', label: 'Oui' },
            ]}
            onChange={(v) =>
              setDraft((p) => ({ ...p, damagedVehicle: v as SellDraftData['damagedVehicle'] }))
            }
          />

          <PillSelector
            label="Véhicule accidenté ?"
            value={draft.accidentVehicle}
            options={[
              { value: 'non', label: 'Non' },
              { value: 'oui', label: 'Oui' },
            ]}
            onChange={(v) =>
              setDraft((p) => ({ ...p, accidentVehicle: v as SellDraftData['accidentVehicle'] }))
            }
          />

          <PillSelector
            label="Véhicule roulant ?"
            value={draft.drivable}
            options={[
              { value: 'oui', label: 'Oui' },
              { value: 'non', label: 'Non' },
            ]}
            onChange={(v) =>
              v && setDraft((p) => ({ ...p, drivable: v as SellDraftData['drivable'] }))
            }
          />

          <ToggleRow
            label="Véhicule non-fumeur"
            value={draft.nonSmoker}
            onValueChange={(v) => setDraft((p) => ({ ...p, nonSmoker: v }))}
          />
          <ToggleRow
            label="Carnet d’entretien complet"
            value={draft.fullServiceHistory}
            onValueChange={(v) => setDraft((p) => ({ ...p, fullServiceHistory: v }))}
          />
          <ToggleRow
            label="Garantie incluse"
            value={draft.warranty}
            onValueChange={(v) => setDraft((p) => ({ ...p, warranty: v }))}
          />

          <View style={styles.row2}>
            <TouchableOpacity style={styles.selectBox} onPress={() => setPicker('huMonth')}>
              <Text style={styles.selectLabel}>Visite technique (Mois)</Text>
              <View style={styles.selectValueRow}>
                <Text style={styles.selectValue}>
                  {draft.huMonth
                    ? `${draft.huMonth} — ${MONTHS_FR.find((m) => m.value === draft.huMonth)?.label || ''}`
                    : 'Choisir (1–12)'}
                </Text>
                <ChevronDown size={16} color={colors.muted} />
              </View>
            </TouchableOpacity>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>Visite technique (Année)</Text>
              <TextInput
                style={styles.input}
                keyboardType="numeric"
                value={draft.huYear}
                onChangeText={(v) => setDraft((p) => ({ ...p, huYear: v.replace(/\D/g, '') }))}
                placeholder="AAAA"
                placeholderTextColor={colors.muted}
              />
            </View>
          </View>
        </View>
      )}

      <StepFooter subStep={subStep} totalSubSteps={3} onBack={onBack} onNext={onNext} />

      <SelectModal
        visible={picker !== null}
        title={pickerConfig.title}
        options={pickerConfig.options}
        searchable={pickerConfig.searchable}
        selectedValue={
          picker === 'brand'
            ? draft.brandId
            : picker === 'model'
              ? draft.carModelId
              : picker === 'body'
                ? draft.bodyType
                : picker === 'year'
                  ? draft.year
                  : picker === 'huMonth'
                    ? draft.huMonth
                    : draft.month
        }
        onSelect={(val) => {
          const label = pickerConfig.options.find((o) => o.value === val)?.label ?? '';
          if (picker === 'brand') {
            setDraft((p) => ({
              ...p,
              brandId: val,
              brandName: label,
              carModelId: '',
              modelName: '',
            }));
          } else if (picker === 'model') {
            setDraft((p) => ({
              ...p,
              carModelId: val,
              modelName: label,
              titleSuffix: p.titleSuffix || label,
            }));
          } else if (picker === 'body') {
            setDraft((p) => ({ ...p, bodyType: val }));
          } else if (picker === 'year') {
            setDraft((p) => ({ ...p, year: val }));
          } else if (picker === 'month') {
            setDraft((p) => ({ ...p, month: val }));
          } else if (picker === 'huMonth') {
            setDraft((p) => ({ ...p, huMonth: val }));
          }
        }}
        onClose={() => setPicker(null)}
      />
    </View>
  );
}

export function Step2EquipmentForm({
  draft,
  setDraft,
  subStep,
  onBack,
  onNext,
}: SharedStepProps) {
  const styles = useThemedStyles(createStyles);

  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>
        {subStep === 1
          ? '2.1 Couleurs & Intérieur'
          : subStep === 2
            ? '2.2 Sécurité & Assistance'
            : subStep === 3
              ? '2.3 Confort, Climatisation & Stationnement'
              : subStep === 4
                ? '2.4 Infodivertissement & Connectivité'
                : '2.5 Extras, Pneus & Attelage'}
      </Text>

      {subStep === 1 && (
        <View style={styles.body}>
          <Text style={styles.label}>Couleur extérieure</Text>
          <View style={styles.swatchWrap}>
            {EXTERIOR_COLORS.map((c) => {
              const active = draft.exteriorColor === c.name;
              return (
                <TouchableOpacity
                  key={c.name}
                  style={[styles.swatchBtn, active && styles.swatchBtnActive]}
                  onPress={() =>
                    setDraft((p) => ({ ...p, exteriorColor: active ? '' : c.name }))
                  }
                >
                  <View style={[styles.swatchDot, { backgroundColor: c.hex }]} />
                  <Text style={styles.swatchLabel}>{c.name}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
          <ToggleRow
            label="Peinture métallisée"
            value={draft.metallic}
            onValueChange={(v) => setDraft((p) => ({ ...p, metallic: v }))}
          />
          <PillSelector
            label="Matériau intérieur"
            value={draft.interiorMaterial}
            options={INTERIOR_MATERIALS.map((m) => ({ value: m, label: m }))}
            onChange={(v) => setDraft((p) => ({ ...p, interiorMaterial: v }))}
          />
          <Text style={styles.label}>Couleur intérieure</Text>
          <View style={styles.swatchWrap}>
            {INTERIOR_COLORS.map((c) => {
              const active = draft.interiorColor === c.name;
              return (
                <TouchableOpacity
                  key={c.name}
                  style={[styles.swatchBtn, active && styles.swatchBtnActive]}
                  onPress={() =>
                    setDraft((p) => ({ ...p, interiorColor: active ? '' : c.name }))
                  }
                >
                  <View style={[styles.swatchDot, { backgroundColor: c.hex }]} />
                  <Text style={styles.swatchLabel}>{c.name}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      )}

      {subStep === 2 && (
        <View style={styles.body}>
          <MultiCheckList
            title="Systèmes d’assistance"
            items={SECURITY_ASSIST_SYSTEMS}
            selected={draft.assistSystems}
            onToggle={(item) =>
              setDraft((p) => ({ ...p, assistSystems: toggleArrayItem(p.assistSystems, item) }))
            }
          />
          <PillSelector
            label="Régulateur de vitesse"
            value={draft.cruiseControl}
            options={CRUISE_CONTROL_OPTIONS.map((o) => ({ value: o, label: o }))}
            onChange={(v) => setDraft((p) => ({ ...p, cruiseControl: v }))}
          />
          <ToggleRow
            label="Limiteur de vitesse"
            value={draft.speedLimiter}
            onValueChange={(v) => setDraft((p) => ({ ...p, speedLimiter: v }))}
          />
          <ToggleRow
            label="Alerte de distance"
            value={draft.distanceWarning}
            onValueChange={(v) => setDraft((p) => ({ ...p, distanceWarning: v }))}
          />
          <PillSelector
            label="Airbags"
            value={draft.airbags}
            options={AIRBAGS_OPTIONS.map((o) => ({ value: o, label: o }))}
            onChange={(v) => setDraft((p) => ({ ...p, airbags: v }))}
          />
          <ToggleRow
            label="Isofix (arrière)"
            value={draft.isofix}
            onValueChange={(v) => setDraft((p) => ({ ...p, isofix: v }))}
          />
          <ToggleRow
            label="Isofix siège passager"
            value={draft.isofixPassenger}
            onValueChange={(v) => setDraft((p) => ({ ...p, isofixPassenger: v }))}
          />
          <PillSelector
            label="Phares"
            value={draft.headlights}
            options={HEADLIGHT_OPTIONS.map((o) => ({ value: o, label: o }))}
            onChange={(v) => setDraft((p) => ({ ...p, headlights: v }))}
          />
          <PillSelector
            label="Feux de jour"
            value={draft.daytimeLights}
            options={DAYTIME_LIGHTS_OPTIONS.map((o) => ({ value: o, label: o }))}
            onChange={(v) => setDraft((p) => ({ ...p, daytimeLights: v }))}
          />
          <PillSelector
            label="Feux de virage"
            value={draft.corneringLights}
            options={CORNERING_LIGHTS_OPTIONS.map((o) => ({ value: o, label: o }))}
            onChange={(v) => setDraft((p) => ({ ...p, corneringLights: v }))}
          />
          <ToggleRow
            label="Feux antibrouillard"
            value={draft.fogLights}
            onValueChange={(v) => setDraft((p) => ({ ...p, fogLights: v }))}
          />
          <ToggleRow
            label="Système d’alarme"
            value={draft.alarmSystem}
            onValueChange={(v) => setDraft((p) => ({ ...p, alarmSystem: v }))}
          />
          <ToggleRow
            label="Antidémarrage"
            value={draft.immobilizer}
            onValueChange={(v) => setDraft((p) => ({ ...p, immobilizer: v }))}
          />
        </View>
      )}

      {subStep === 3 && (
        <View style={styles.body}>
          <PillSelector
            label="Climatisation"
            value={draft.climatisation}
            options={CLIMATISATION_OPTIONS.map((o) => ({ value: o, label: o }))}
            onChange={(v) => setDraft((p) => ({ ...p, climatisation: v }))}
          />
          <ToggleRow
            label="Chauffage auxiliaire"
            value={draft.auxHeating}
            onValueChange={(v) => setDraft((p) => ({ ...p, auxHeating: v }))}
          />
          <ToggleRow
            label="Pare-brise chauffant"
            value={draft.heatedWindshield}
            onValueChange={(v) => setDraft((p) => ({ ...p, heatedWindshield: v }))}
          />
          <ToggleRow
            label="Volant chauffant"
            value={draft.heatedSteeringWheel}
            onValueChange={(v) => setDraft((p) => ({ ...p, heatedSteeringWheel: v }))}
          />
          <Text style={styles.sectionSubTitle}>Aide au stationnement</Text>
          <ToggleRow
            label="Stationnement automatique"
            value={draft.parkingAuto}
            onValueChange={(v) => setDraft((p) => ({ ...p, parkingAuto: v }))}
          />
          <ToggleRow
            label="Capteurs avant"
            value={draft.parkingAcousticFront}
            onValueChange={(v) => setDraft((p) => ({ ...p, parkingAcousticFront: v }))}
          />
          <ToggleRow
            label="Capteurs arrière"
            value={draft.parkingAcousticRear}
            onValueChange={(v) => setDraft((p) => ({ ...p, parkingAcousticRear: v }))}
          />
          <ToggleRow
            label="Caméra de recul"
            value={draft.parkingCamera}
            onValueChange={(v) => setDraft((p) => ({ ...p, parkingCamera: v }))}
          />
          <ToggleRow
            label="Caméra 360°"
            value={draft.parkingCamera360}
            onValueChange={(v) => setDraft((p) => ({ ...p, parkingCamera360: v }))}
          />
          <Text style={styles.sectionSubTitle}>Sièges</Text>
          <ToggleRow
            label="Sièges chauffants avant"
            value={draft.heatedSeatsFront}
            onValueChange={(v) => setDraft((p) => ({ ...p, heatedSeatsFront: v }))}
          />
          <ToggleRow
            label="Sièges chauffants arrière"
            value={draft.heatedSeatsRear}
            onValueChange={(v) => setDraft((p) => ({ ...p, heatedSeatsRear: v }))}
          />
          <ToggleRow
            label="Sièges électriques avant"
            value={draft.electricSeatsFront}
            onValueChange={(v) => setDraft((p) => ({ ...p, electricSeatsFront: v }))}
          />
          <MultiCheckList
            title="Confort des sièges"
            items={COMFORT_SEATS_OTHER}
            selected={draft.comfortSeatsOther}
            onToggle={(item) =>
              setDraft((p) => ({
                ...p,
                comfortSeatsOther: toggleArrayItem(p.comfortSeatsOther, item),
              }))
            }
          />
          <MultiCheckList
            title="Autres équipements de confort"
            items={COMFORT_ADDITIONAL}
            selected={draft.comfortAdditional}
            onToggle={(item) =>
              setDraft((p) => ({
                ...p,
                comfortAdditional: toggleArrayItem(p.comfortAdditional, item),
              }))
            }
          />
        </View>
      )}

      {subStep === 4 && (
        <View style={styles.body}>
          <MultiCheckList
            title="Multimédia"
            items={INFOTAINMENT_MULTIMEDIA}
            selected={draft.infotainmentMultimedia}
            onToggle={(item) =>
              setDraft((p) => ({
                ...p,
                infotainmentMultimedia: toggleArrayItem(p.infotainmentMultimedia, item),
              }))
            }
          />
          <MultiCheckList
            title="Commandes"
            items={INFOTAINMENT_CONTROL}
            selected={draft.infotainmentControl}
            onToggle={(item) =>
              setDraft((p) => ({
                ...p,
                infotainmentControl: toggleArrayItem(p.infotainmentControl, item),
              }))
            }
          />
          <MultiCheckList
            title="Connectivité"
            items={INFOTAINMENT_CONNECTIVITY}
            selected={draft.infotainmentConnectivity}
            onToggle={(item) =>
              setDraft((p) => ({
                ...p,
                infotainmentConnectivity: toggleArrayItem(p.infotainmentConnectivity, item),
              }))
            }
          />
          <MultiCheckList
            title="Instruments"
            items={INFOTAINMENT_INSTRUMENTS}
            selected={draft.infotainmentInstruments}
            onToggle={(item) =>
              setDraft((p) => ({
                ...p,
                infotainmentInstruments: toggleArrayItem(p.infotainmentInstruments, item),
              }))
            }
          />
        </View>
      )}

      {subStep === 5 && (
        <View style={styles.body}>
          <MultiCheckList
            title="Jantes & Pneus"
            items={EXTRAS_TIRES}
            selected={draft.extrasTires}
            onToggle={(item) =>
              setDraft((p) => ({ ...p, extrasTires: toggleArrayItem(p.extrasTires, item) }))
            }
          />
          <PillSelector
            label="Assistance crevaison"
            value={draft.breakdownAssist}
            options={BREAKDOWN_ASSIST_OPTIONS.map((o) => ({ value: o, label: o }))}
            onChange={(v) => setDraft((p) => ({ ...p, breakdownAssist: v }))}
          />
          <ToggleRow
            label="Contrôle de pression des pneus"
            value={draft.tirePressureMonitor}
            onValueChange={(v) => setDraft((p) => ({ ...p, tirePressureMonitor: v }))}
          />
          <MultiCheckList
            title="Packs & Suspension"
            items={EXTRAS_SPECIAL}
            selected={draft.extrasSpecial}
            onToggle={(item) =>
              setDraft((p) => ({ ...p, extrasSpecial: toggleArrayItem(p.extrasSpecial, item) }))
            }
          />
          <PillSelector
            label="Attelage"
            value={draft.towBar}
            options={TOW_BAR_OPTIONS.map((o) => ({ value: o, label: o }))}
            onChange={(v) => setDraft((p) => ({ ...p, towBar: v }))}
          />
          <MultiCheckList
            title="Autres options"
            items={EXTRAS_OTHER}
            selected={draft.extrasOther}
            onToggle={(item) =>
              setDraft((p) => ({ ...p, extrasOther: toggleArrayItem(p.extrasOther, item) }))
            }
          />
        </View>
      )}

      <StepFooter subStep={subStep} totalSubSteps={5} onBack={onBack} onNext={onNext} />
    </View>
  );
}

export function Step3DetailsForm({
  draft,
  setDraft,
  photos,
  existingImages,
  onPickPhotos,
  onRemovePhoto,
  onRemoveExistingImage,
  subStep,
  onBack,
  onNext,
}: SharedStepProps & {
  photos: PickedPhoto[];
  existingImages: VehicleImage[];
  onPickPhotos: () => void;
  onRemovePhoto: (idx: number) => void;
  onRemoveExistingImage: (imageId: number) => void;
}) {
  const { lang } = useLanguage();
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const estimated = useMemo(() => estimateVehiclePriceFcfa(draft), [draft]);
  const totalMediaCount = existingImages.length + photos.length;
  const isVideoFile = (pathOrType: string) =>
    pathOrType.startsWith('video/') || /\.(mp4|mov|webm|m4v)(\?|$)/i.test(pathOrType);

  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>
        {subStep === 1
          ? lang === 'fr'
            ? '3.1 Photos & Vidéo'
            : '3.1 Photos & Video'
          : subStep === 2
            ? lang === 'fr'
              ? '3.2 Titre & Description'
              : '3.2 Title & Description'
            : lang === 'fr'
              ? '3.3 Prix & Négociation'
              : '3.3 Price & Negotiation'}
      </Text>

      {subStep === 1 && (
        <View style={styles.body}>
          <Text style={styles.label}>
            {lang === 'fr'
              ? 'Photos et vidéos du véhicule (jusqu’à 15)'
              : 'Vehicle photos & videos (up to 15)'}
          </Text>
          <View style={styles.photoRow}>
            <TouchableOpacity style={styles.addPhotoBtn} onPress={onPickPhotos}>
              <Camera size={22} color={colors.orange} />
              <Text style={styles.addPhotoText}>
                {lang === 'fr' ? 'Ajouter' : 'Add'} ({totalMediaCount}/15)
              </Text>
            </TouchableOpacity>
            {existingImages.map((img) => {
              const url = resolveMediaUrl(img.path);
              const isVid = isVideoFile(img.path);
              return (
                <View key={`existing-${img.id}`} style={styles.photoThumbWrap}>
                  {isVid ? (
                    <View style={[styles.photoThumb, styles.videoThumbBox]}>
                      <Video size={22} color={colors.white} />
                      <Text style={styles.videoThumbText}>
                        {lang === 'fr' ? 'Vidéo' : 'Video'}
                      </Text>
                    </View>
                  ) : (
                    <Image source={{ uri: url }} style={styles.photoThumb} />
                  )}
                  <TouchableOpacity
                    style={styles.photoRemoveBtn}
                    onPress={() => onRemoveExistingImage(img.id)}
                  >
                    <X size={12} color={colors.white} />
                  </TouchableOpacity>
                </View>
              );
            })}
            {photos.map((p, idx) => {
              const isVid = isVideoFile(p.type) || isVideoFile(p.name);
              return (
                <View key={`${p.uri}-${idx}`} style={styles.photoThumbWrap}>
                  {isVid ? (
                    <View style={[styles.photoThumb, styles.videoThumbBox]}>
                      <Video size={22} color={colors.white} />
                      <Text style={styles.videoThumbText}>
                        {lang === 'fr' ? 'Vidéo' : 'Video'}
                      </Text>
                    </View>
                  ) : (
                    <Image source={{ uri: p.uri }} style={styles.photoThumb} />
                  )}
                  <TouchableOpacity
                    style={styles.photoRemoveBtn}
                    onPress={() => onRemovePhoto(idx)}
                  >
                    <X size={12} color={colors.white} />
                  </TouchableOpacity>
                </View>
              );
            })}
          </View>
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>
              {lang === 'fr'
                ? 'Lien vidéo (YouTube, TikTok, Facebook, MP4... — optionnel)'
                : 'Video link (YouTube, TikTok, Facebook, MP4... — optional)'}
            </Text>
            <TextInput
              style={styles.input}
              value={draft.youtubeUrl}
              onChangeText={(v) => setDraft((p) => ({ ...p, youtubeUrl: v }))}
              placeholder="https://... (YouTube, TikTok, Instagram, MP4...)"
              placeholderTextColor={colors.muted}
              autoCapitalize="none"
            />
          </View>
        </View>
      )}

      {subStep === 2 && (
        <View style={styles.body}>
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>
              Complément de titre (après « {draft.brandName || 'Marque'} »)
            </Text>
            <TextInput
              style={styles.input}
              value={draft.titleSuffix}
              onChangeText={(v) => setDraft((p) => ({ ...p, titleSuffix: v }))}
              placeholder={draft.modelName || 'ex: RAV4 XLE AWD'}
              placeholderTextColor={colors.muted}
            />
          </View>
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Description détaillée</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              multiline
              numberOfLines={5}
              value={draft.description}
              onChangeText={(v) => setDraft((p) => ({ ...p, description: v }))}
              placeholder="Décrivez l’état du véhicule, les entretiens récents, la clim, les pneus..."
              placeholderTextColor={colors.muted}
              textAlignVertical="top"
            />
          </View>
        </View>
      )}

      {subStep === 3 && (
        <View style={styles.body}>
          {draft.listingType !== 'rent' && (
            <View style={styles.estimateBanner}>
              <Text style={styles.estimateLabel}>Estimation indicative MboaAuto :</Text>
              <Text style={styles.estimateValue}>{formatFcfa(estimated)}</Text>
            </View>
          )}
          {draft.listingType === 'rent' && (
            <PillSelector
              label="Période de location *"
              value={draft.rentPeriod}
              options={[
                { value: 'day', label: 'Par jour' },
                { value: 'week', label: 'Par semaine' },
                { value: 'month', label: 'Par mois' },
              ]}
              onChange={(v) =>
                v && setDraft((p) => ({ ...p, rentPeriod: v as SellDraftData['rentPeriod'] }))
              }
            />
          )}
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>
              {draft.listingType === 'rent'
                ? 'Tarif de location (FCFA) *'
                : 'Prix souhaité (FCFA) *'}
            </Text>
            <TextInput
              style={styles.input}
              keyboardType="numeric"
              value={draft.priceFcfa}
              onChangeText={(v) => setDraft((p) => ({ ...p, priceFcfa: v.replace(/\D/g, '') }))}
              placeholder={draft.listingType === 'rent' ? 'ex: 35000' : 'ex: 8500000'}
              placeholderTextColor={colors.muted}
            />
          </View>
          <PillSelector
            label="Type de prix"
            value={draft.priceType}
            options={[
              { value: 'fixe', label: 'Prix fixe' },
              { value: 'negociable', label: 'Prix négociable' },
            ]}
            onChange={(v) =>
              v && setDraft((p) => ({ ...p, priceType: v as SellDraftData['priceType'] }))
            }
          />
        </View>
      )}

      <StepFooter subStep={subStep} totalSubSteps={3} onBack={onBack} onNext={onNext} />
    </View>
  );
}

export function Step4ContactForm({
  draft,
  setDraft,
  meta,
  subStep,
  onBack,
  onNext,
}: SharedStepProps & { meta: MetaFilters | null }) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const [picker, setPicker] = useState<'city' | 'neighborhood' | null>(null);

  const cityOptions = useMemo(
    () =>
      (meta?.cities?.length
        ? meta.cities.map((c) => c.name)
        : ['Douala', 'Yaoundé', 'Bafoussam', 'Garoua', 'Bamenda', 'Limbé', 'Kribi']
      ).map((name) => ({ value: name, label: name })),
    [meta?.cities],
  );
  const neighborhoodOptions = useMemo(
    () => getNeighborhoodsForCity(draft.city).map((n) => ({ value: n, label: n })),
    [draft.city],
  );

  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>
        {subStep === 1
          ? '4.1 Identité du vendeur'
          : subStep === 2
            ? '4.2 Localisation du véhicule'
            : '4.3 Téléphone & Disponibilité'}
      </Text>

      {subStep === 1 && (
        <View style={styles.body}>
          <PillSelector
            label="Civilité"
            value={draft.salutation}
            options={[
              { value: 'M.', label: 'M.' },
              { value: 'Mme', label: 'Mme' },
            ]}
            onChange={(v) => v && setDraft((p) => ({ ...p, salutation: v }))}
          />
          <View style={styles.row2}>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>Prénom</Text>
              <TextInput
                style={styles.input}
                value={draft.firstName}
                onChangeText={(v) => setDraft((p) => ({ ...p, firstName: v }))}
                placeholderTextColor={colors.muted}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>Nom</Text>
              <TextInput
                style={styles.input}
                value={draft.lastName}
                onChangeText={(v) => setDraft((p) => ({ ...p, lastName: v }))}
                placeholderTextColor={colors.muted}
              />
            </View>
          </View>
          <ToggleRow
            label="Afficher mon nom dans l’annonce"
            value={draft.showNameInAd}
            onValueChange={(v) => setDraft((p) => ({ ...p, showNameInAd: v }))}
          />
        </View>
      )}

      {subStep === 2 && (
        <View style={styles.body}>
          <TouchableOpacity style={styles.selectBox} onPress={() => setPicker('city')}>
            <Text style={styles.selectLabel}>Ville *</Text>
            <View style={styles.selectValueRow}>
              <Text style={styles.selectValue}>{draft.city || 'Douala'}</Text>
              <ChevronDown size={16} color={colors.muted} />
            </View>
          </TouchableOpacity>
          {neighborhoodOptions.length > 0 ? (
            <TouchableOpacity style={styles.selectBox} onPress={() => setPicker('neighborhood')}>
              <Text style={styles.selectLabel}>Quartier</Text>
              <View style={styles.selectValueRow}>
                <Text style={styles.selectValue}>
                  {draft.neighborhood || 'Choisir un quartier'}
                </Text>
                <ChevronDown size={16} color={colors.muted} />
              </View>
            </TouchableOpacity>
          ) : (
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Quartier</Text>
              <TextInput
                style={styles.input}
                value={draft.neighborhood}
                onChangeText={(v) => setDraft((p) => ({ ...p, neighborhood: v }))}
                placeholder="ex: Bonapriso"
                placeholderTextColor={colors.muted}
              />
            </View>
          )}
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Rue / Repère (optionnel)</Text>
            <TextInput
              style={styles.input}
              value={draft.street}
              onChangeText={(v) => setDraft((p) => ({ ...p, street: v }))}
              placeholder="ex: Rue des Cocotiers"
              placeholderTextColor={colors.muted}
            />
          </View>
        </View>
      )}

      {subStep === 3 && (
        <View style={styles.body}>
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Numéro de téléphone ({draft.phoneCountryCode})</Text>
            <TextInput
              style={styles.input}
              keyboardType="phone-pad"
              value={draft.phoneNumber}
              onChangeText={(v) => setDraft((p) => ({ ...p, phoneNumber: v }))}
              placeholder="699 00 00 00"
              placeholderTextColor={colors.muted}
            />
          </View>
          <PillSelector
            label="Visibilité du numéro"
            value={draft.phoneReachability}
            options={[
              { value: 'public', label: 'Public (WhatsApp / Appel)' },
              { value: 'protected', label: 'Sur demande' },
              { value: 'none', label: 'Messagerie uniquement' },
            ]}
            onChange={(v) =>
              v &&
              setDraft((p) => ({
                ...p,
                phoneReachability: v as SellDraftData['phoneReachability'],
              }))
            }
          />
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Horaires de disponibilité</Text>
            <TextInput
              style={styles.input}
              value={draft.protectedAvailability}
              onChangeText={(v) => setDraft((p) => ({ ...p, protectedAvailability: v }))}
              placeholder="Tous les jours de 8h à 21h."
              placeholderTextColor={colors.muted}
            />
          </View>
        </View>
      )}

      <StepFooter subStep={subStep} totalSubSteps={3} onBack={onBack} onNext={onNext} />

      <SelectModal
        visible={picker !== null}
        title={picker === 'city' ? 'Ville' : 'Quartier'}
        options={picker === 'city' ? cityOptions : neighborhoodOptions}
        searchable
        selectedValue={picker === 'city' ? draft.city : draft.neighborhood}
        onSelect={(val) => {
          if (picker === 'city') {
            setDraft((p) => ({ ...p, city: val, neighborhood: '' }));
          } else {
            setDraft((p) => ({ ...p, neighborhood: val }));
          }
        }}
        onClose={() => setPicker(null)}
      />
    </View>
  );
}

const createStyles = (colors: ThemePalette) => ({
  card: {
    backgroundColor: colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    gap: 14,
  },
  cardTitle: {
    color: colors.heading,
    fontSize: 16,
    fontWeight: '800' as const,
  },
  body: {
    gap: 14,
  },
  fieldGroup: {
    gap: 6,
  },
  label: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: '700' as const,
  },
  sectionSubTitle: {
    color: colors.heading,
    fontSize: 13,
    fontWeight: '800' as const,
    marginTop: 4,
  },
  input: {
    backgroundColor: colors.inputBg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: colors.text,
    fontSize: 14,
  },
  textArea: {
    minHeight: 110,
  },
  row2: {
    flexDirection: 'row' as const,
    gap: 10,
  },
  selectBox: {
    flex: 1,
    backgroundColor: colors.inputBg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    gap: 3,
  },
  selectLabel: {
    color: colors.muted,
    fontSize: 11,
    fontWeight: '600' as const,
  },
  selectValueRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    gap: 6,
  },
  selectValue: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '600' as const,
    flex: 1,
  },
  pillWrap: {
    flexDirection: 'row' as const,
    flexWrap: 'wrap' as const,
    gap: 8,
  },
  pill: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: colors.inputBg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  pillActive: {
    backgroundColor: colors.purpleSoft,
    borderColor: colors.purple,
  },
  pillText: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: '600' as const,
  },
  pillTextActive: {
    color: colors.heading,
    fontWeight: '700' as const,
  },
  segmentRow: {
    flexDirection: 'row' as const,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden' as const,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center' as const,
    backgroundColor: colors.inputBg,
  },
  segmentBtnActive: {
    backgroundColor: colors.purpleSoft,
  },
  segmentText: {
    color: colors.muted,
    fontSize: 13,
    fontWeight: '700' as const,
  },
  segmentTextActive: {
    color: colors.heading,
  },
  toggleRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    paddingVertical: 4,
    gap: 12,
  },
  toggleLabel: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '600' as const,
    flex: 1,
  },
  swatchWrap: {
    flexDirection: 'row' as const,
    flexWrap: 'wrap' as const,
    gap: 8,
  },
  swatchBtn: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.inputBg,
  },
  swatchBtnActive: {
    borderColor: colors.purple,
    backgroundColor: colors.purpleSoft,
  },
  swatchDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 1,
    borderColor: colors.border,
  },
  swatchLabel: {
    color: colors.text,
    fontSize: 12,
    fontWeight: '600' as const,
  },
  checkList: {
    gap: 6,
  },
  checkRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 10,
    paddingHorizontal: 10,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.inputBg,
  },
  checkRowActive: {
    borderColor: colors.purple,
    backgroundColor: colors.purpleSoft,
  },
  checkbox: {
    width: 18,
    height: 18,
    borderRadius: 5,
    borderWidth: 1,
    borderColor: colors.muted,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  checkboxChecked: {
    backgroundColor: colors.purple,
    borderColor: colors.purple,
  },
  checkLabel: {
    color: colors.text,
    fontSize: 13,
    flex: 1,
  },
  photoRow: {
    flexDirection: 'row' as const,
    flexWrap: 'wrap' as const,
    gap: 10,
  },
  addPhotoBtn: {
    width: 96,
    height: 84,
    borderRadius: 12,
    borderWidth: 1.5,
    borderStyle: 'dashed' as const,
    borderColor: colors.orange,
    backgroundColor: colors.orangeSoft,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 4,
  },
  addPhotoText: {
    color: colors.orange,
    fontSize: 11,
    fontWeight: '700' as const,
  },
  photoThumbWrap: {
    width: 96,
    height: 84,
    borderRadius: 12,
    overflow: 'hidden' as const,
    position: 'relative' as const,
  },
  photoThumb: {
    width: 96,
    height: 84,
  },
  videoThumbBox: {
    backgroundColor: '#18181B',
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 4,
  },
  videoThumbText: {
    color: colors.white,
    fontSize: 11,
    fontWeight: '700' as const,
  },
  photoRemoveBtn: {
    position: 'absolute' as const,
    top: 4,
    right: 4,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: 'rgba(0,0,0,0.65)',
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  estimateBanner: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    backgroundColor: colors.orangeSoft,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  estimateLabel: {
    color: colors.text,
    fontSize: 12,
    fontWeight: '600' as const,
  },
  estimateValue: {
    color: colors.orange,
    fontSize: 14,
    fontWeight: '900' as const,
  },
  footerBar: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 12,
    marginTop: 4,
  },
  backBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  backBtnText: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '700' as const,
  },
  subStepLabel: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '700' as const,
  },
  nextBtn: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: colors.orange,
  },
  nextBtnText: {
    color: colors.white,
    fontSize: 13,
    fontWeight: '800' as const,
  },
});
