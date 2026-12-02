import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Check, Search, X } from 'lucide-react-native';
import { useLanguage } from '../providers/LanguageProvider';
import { COLORS } from '../theme/colors';

export interface SelectOption {
  value: string;
  label: string;
  subtitle?: string;
}

interface SelectModalProps {
  visible: boolean;
  title: string;
  options: SelectOption[];
  selectedValue?: string;
  searchable?: boolean;
  placeholder?: string;
  allowClear?: boolean;
  clearLabel?: string;
  onSelect: (value: string) => void;
  onClose: () => void;
}

export function SelectModal({
  visible,
  title,
  options,
  selectedValue = '',
  searchable = true,
  placeholder,
  allowClear = true,
  clearLabel,
  onSelect,
  onClose,
}: SelectModalProps) {
  const { lang, t } = useLanguage();
  const effectivePlaceholder = placeholder ?? (lang === 'fr' ? 'Rechercher...' : 'Search...');
  const effectiveClearLabel = clearLabel ?? t.common.all;
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter(
      (opt) =>
        opt.label.toLowerCase().includes(q) ||
        (opt.subtitle && opt.subtitle.toLowerCase().includes(q)),
    );
  }, [options, query]);

  const handleSelect = (val: string) => {
    setQuery('');
    onSelect(val);
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable style={styles.backdropTouch} onPress={onClose} />
        <SafeAreaView style={styles.sheet} edges={['bottom']}>
          <View style={styles.header}>
            <Text style={styles.title}>{title}</Text>
            <TouchableOpacity onPress={onClose} hitSlop={10} style={styles.closeBtn}>
              <X size={20} color={COLORS.text} />
            </TouchableOpacity>
          </View>

          {searchable && (
            <View style={styles.searchBox}>
              <Search size={16} color={COLORS.muted} />
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder={effectivePlaceholder}
                placeholderTextColor={COLORS.muted}
                style={styles.searchInput}
                autoCorrect={false}
              />
              {query.length > 0 && (
                <TouchableOpacity onPress={() => setQuery('')}>
                  <X size={16} color={COLORS.muted} />
                </TouchableOpacity>
              )}
            </View>
          )}

          <FlatList
            data={filtered}
            keyExtractor={(item) => item.value}
            keyboardShouldPersistTaps="handled"
            ListHeaderComponent={
              allowClear ? (
                <TouchableOpacity
                  style={[styles.row, !selectedValue && styles.rowSelected]}
                  onPress={() => handleSelect('')}
                >
                  <Text style={[styles.rowLabel, !selectedValue && styles.rowLabelSelected]}>
                    {effectiveClearLabel}
                  </Text>
                  {!selectedValue && <Check size={18} color={COLORS.orange} />}
                </TouchableOpacity>
              ) : undefined
            }
            renderItem={({ item }) => {
              const isSelected = item.value === selectedValue;
              return (
                <TouchableOpacity
                  style={[styles.row, isSelected && styles.rowSelected]}
                  onPress={() => handleSelect(item.value)}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.rowLabel, isSelected && styles.rowLabelSelected]}>
                      {item.label}
                    </Text>
                    {!!item.subtitle && <Text style={styles.rowSub}>{item.subtitle}</Text>}
                  </View>
                  {isSelected && <Check size={18} color={COLORS.orange} />}
                </TouchableOpacity>
              );
            }}
            ListEmptyComponent={
              <View style={styles.empty}>
                <Text style={styles.emptyText}>{t.common.noResults}</Text>
              </View>
            }
          />
        </SafeAreaView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.65)',
    justifyContent: 'flex-end',
  },
  backdropTouch: {
    flex: 1,
  },
  sheet: {
    backgroundColor: COLORS.card,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderTopWidth: 1,
    borderColor: COLORS.border,
    maxHeight: '80%',
    paddingBottom: 8,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
  },
  closeBtn: {
    padding: 4,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    margin: 12,
    paddingHorizontal: 12,
    height: 42,
    borderRadius: 10,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  searchInput: {
    flex: 1,
    color: COLORS.text,
    fontSize: 14,
    paddingVertical: 0,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(43,45,53,0.55)',
  },
  rowSelected: {
    backgroundColor: COLORS.orangeSoft,
  },
  rowLabel: {
    fontSize: 15,
    color: COLORS.text,
  },
  rowLabelSelected: {
    color: COLORS.orange,
    fontWeight: '600',
  },
  rowSub: {
    fontSize: 12,
    color: COLORS.muted,
    marginTop: 2,
  },
  empty: {
    padding: 28,
    alignItems: 'center',
  },
  emptyText: {
    color: COLORS.muted,
    fontSize: 14,
  },
});
