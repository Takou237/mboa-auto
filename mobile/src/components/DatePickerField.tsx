import React, { useState } from 'react';
import { Text, TouchableOpacity, type StyleProp, type ViewStyle } from 'react-native';
import { Calendar } from 'lucide-react-native';
import { useTheme } from '../providers/ThemeProvider';
import { CalendarModal } from './CalendarModal';

interface DatePickerFieldProps {
  value: string;
  onChange: (dateIso: string) => void;
  placeholder: string;
  modalTitle?: string;
  style?: StyleProp<ViewStyle>;
  allowClear?: boolean;
}

export function DatePickerField({
  value,
  onChange,
  placeholder,
  modalTitle,
  style,
  allowClear = true,
}: DatePickerFieldProps) {
  const { colors } = useTheme();
  const [open, setOpen] = useState(false);

  return (
    <>
      <TouchableOpacity
        activeOpacity={0.8}
        onPress={() => setOpen(true)}
        style={[
          {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            backgroundColor: colors.inputBg,
            borderWidth: 1,
            borderColor: colors.border,
            borderRadius: 10,
            paddingHorizontal: 12,
            height: 44,
            gap: 8,
          },
          style,
        ]}
      >
        <Text
          style={{
            flex: 1,
            fontSize: 14,
            color: value ? colors.text : colors.muted,
          }}
          numberOfLines={1}
        >
          {value || placeholder}
        </Text>
        <Calendar size={16} color={colors.orange} />
      </TouchableOpacity>

      <CalendarModal
        visible={open}
        title={modalTitle || placeholder}
        value={value}
        onSelect={onChange}
        onClose={() => setOpen(false)}
        allowClear={allowClear}
      />
    </>
  );
}
