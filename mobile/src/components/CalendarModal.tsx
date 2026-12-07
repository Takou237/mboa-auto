import React, { useEffect, useMemo, useState } from 'react';
import { Modal, Pressable, Text, TouchableOpacity, View } from 'react-native';
import { ChevronLeft, ChevronRight, X } from 'lucide-react-native';
import { useLanguage } from '../providers/LanguageProvider';
import { useTheme } from '../providers/ThemeProvider';
import type { ThemePalette } from '../theme/colors';
import { useThemedStyles } from '../theme/useThemedStyles';

interface CalendarModalProps {
  visible: boolean;
  title: string;
  value?: string; // YYYY-MM-DD
  onSelect: (dateIso: string) => void;
  onClose: () => void;
  allowClear?: boolean;
}

const MONTHS_FR = [
  'Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin',
  'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre',
];
const MONTHS_EN = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const WEEKDAYS_FR = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
const WEEKDAYS_EN = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

function parseIsoDate(val?: string): Date {
  if (val && /^\d{4}-\d{2}-\d{2}$/.test(val.trim())) {
    const [y, m, d] = val.trim().split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    if (!Number.isNaN(dt.getTime())) return dt;
  }
  return new Date();
}

function toIsoDate(year: number, monthIndex: number, day: number): string {
  const m = String(monthIndex + 1).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${year}-${m}-${d}`;
}

export function CalendarModal({
  visible,
  title,
  value,
  onSelect,
  onClose,
  allowClear = true,
}: CalendarModalProps) {
  const { lang } = useLanguage();
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  const initial = useMemo(() => parseIsoDate(value), [value]);
  const [viewYear, setViewYear] = useState(initial.getFullYear());
  const [viewMonth, setViewMonth] = useState(initial.getMonth());

  useEffect(() => {
    if (visible) {
      const dt = parseIsoDate(value);
      setViewYear(dt.getFullYear());
      setViewMonth(dt.getMonth());
    }
  }, [visible, value]);

  const months = lang === 'fr' ? MONTHS_FR : MONTHS_EN;
  const weekdays = lang === 'fr' ? WEEKDAYS_FR : WEEKDAYS_EN;

  const cells = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1);
    // Monday = 0 ... Sunday = 6
    const startOffset = (firstDay.getDay() + 6) % 7;
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const list: Array<number | null> = [];
    for (let i = 0; i < startOffset; i++) list.push(null);
    for (let d = 1; d <= daysInMonth; d++) list.push(d);
    while (list.length % 7 !== 0) list.push(null);
    return list;
  }, [viewYear, viewMonth]);

  const today = new Date();
  const todayIso = toIsoDate(today.getFullYear(), today.getMonth(), today.getDate());

  const prevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.sheet} onPress={() => {}}>
          <View style={styles.header}>
            <Text style={styles.title} numberOfLines={1}>
              {title}
            </Text>
            <TouchableOpacity onPress={onClose} hitSlop={10}>
              <X size={20} color={colors.muted} />
            </TouchableOpacity>
          </View>

          <View style={styles.navRow}>
            <TouchableOpacity style={styles.navBtn} onPress={() => setViewYear((y) => y - 1)}>
              <Text style={styles.yearShift}>«</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.navBtn} onPress={prevMonth}>
              <ChevronLeft size={18} color={colors.heading} />
            </TouchableOpacity>
            <Text style={styles.monthLabel}>
              {months[viewMonth]} {viewYear}
            </Text>
            <TouchableOpacity style={styles.navBtn} onPress={nextMonth}>
              <ChevronRight size={18} color={colors.heading} />
            </TouchableOpacity>
            <TouchableOpacity style={styles.navBtn} onPress={() => setViewYear((y) => y + 1)}>
              <Text style={styles.yearShift}>»</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.weekRow}>
            {weekdays.map((wd, idx) => (
              <Text key={`${wd}-${idx}`} style={styles.weekDay}>
                {wd}
              </Text>
            ))}
          </View>

          <View style={styles.grid}>
            {cells.map((day, idx) => {
              if (day === null) {
                return <View key={`empty-${idx}`} style={styles.cell} />;
              }
              const iso = toIsoDate(viewYear, viewMonth, day);
              const isSelected = value?.trim() === iso;
              const isToday = todayIso === iso;
              return (
                <TouchableOpacity
                  key={iso}
                  style={[
                    styles.cell,
                    isToday && !isSelected && styles.cellToday,
                    isSelected && styles.cellSelected,
                  ]}
                  onPress={() => {
                    onSelect(iso);
                    onClose();
                  }}
                >
                  <Text
                    style={[
                      styles.cellText,
                      isToday && !isSelected && { color: colors.orange, fontWeight: '800' },
                      isSelected && styles.cellTextSelected,
                    ]}
                  >
                    {day}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <View style={styles.footer}>
            <TouchableOpacity
              style={styles.footerBtn}
              onPress={() => {
                onSelect(todayIso);
                onClose();
              }}
            >
              <Text style={styles.todayText}>
                {lang === 'fr' ? 'Aujourd’hui' : 'Today'}
              </Text>
            </TouchableOpacity>
            {allowClear && (
              <TouchableOpacity
                style={styles.footerBtn}
                onPress={() => {
                  onSelect('');
                  onClose();
                }}
              >
                <Text style={styles.clearText}>
                  {lang === 'fr' ? 'Effacer' : 'Clear'}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const createStyles = (COLORS: ThemePalette) => ({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center' as const,
    padding: 18,
  },
  sheet: {
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
    gap: 12,
  },
  header: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
  },
  title: {
    flex: 1,
    fontSize: 16,
    fontWeight: '800' as const,
    color: COLORS.heading,
  },
  navRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    gap: 6,
  },
  navBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: COLORS.inputBg,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  yearShift: {
    fontSize: 14,
    fontWeight: '800' as const,
    color: COLORS.textSecondary,
  },
  monthLabel: {
    flex: 1,
    textAlign: 'center' as const,
    fontSize: 14,
    fontWeight: '800' as const,
    color: COLORS.heading,
  },
  weekRow: {
    flexDirection: 'row' as const,
  },
  weekDay: {
    flex: 1,
    textAlign: 'center' as const,
    fontSize: 11,
    fontWeight: '700' as const,
    color: COLORS.muted,
  },
  grid: {
    flexDirection: 'row' as const,
    flexWrap: 'wrap' as const,
  },
  cell: {
    width: '14.285%' as const,
    height: 38,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    borderRadius: 10,
  },
  cellToday: {
    borderWidth: 1,
    borderColor: COLORS.orange,
  },
  cellSelected: {
    backgroundColor: COLORS.orange,
  },
  cellText: {
    fontSize: 13,
    fontWeight: '600' as const,
    color: COLORS.text,
  },
  cellTextSelected: {
    color: COLORS.white,
    fontWeight: '800' as const,
  },
  footer: {
    flexDirection: 'row' as const,
    justifyContent: 'space-between' as const,
    paddingTop: 4,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  footerBtn: {
    paddingVertical: 6,
    paddingHorizontal: 10,
  },
  todayText: {
    color: COLORS.orange,
    fontSize: 13,
    fontWeight: '700' as const,
  },
  clearText: {
    color: COLORS.muted,
    fontSize: 13,
    fontWeight: '700' as const,
  },
});
