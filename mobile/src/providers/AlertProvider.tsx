import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Animated,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  type AlertButton,
  type AlertOptions,
} from 'react-native';
import {
  AlertCircle,
  AlertTriangle,
  Camera,
  CheckCircle2,
  Info,
  LogIn,
} from 'lucide-react-native';
import { useTheme } from './ThemeProvider';
import type { ThemePalette } from '../theme/colors';
import { useThemedStyles } from '../theme/useThemedStyles';

export type AlertVariant = 'info' | 'success' | 'error' | 'warning' | 'auth' | 'media';

export interface AppAlertOptions extends AlertOptions {
  variant?: AlertVariant;
}

interface AlertRequest {
  title: string;
  message?: string;
  buttons: AlertButton[];
  options?: AppAlertOptions;
}

type ShowAlertFn = (
  title: string,
  message?: string,
  buttons?: AlertButton[],
  options?: AppAlertOptions,
) => void;

const AlertContext = createContext<{ showAlert: ShowAlertFn } | null>(null);

let imperativeShowAlert: ShowAlertFn | null = null;

/**
 * Imperative drop-in replacement for React Native's `Alert.alert`.
 * Renders using the themed MboaAuto dialog mounted in `AlertProvider`.
 */
export function appAlert(
  title: string,
  message?: string,
  buttons?: AlertButton[],
  options?: AppAlertOptions,
): void {
  if (imperativeShowAlert) {
    imperativeShowAlert(title, message, buttons, options);
  }
}

export function useAlert(): { showAlert: ShowAlertFn } {
  const ctx = useContext(AlertContext);
  if (!ctx) {
    return { showAlert: appAlert };
  }
  return ctx;
}

function inferVariant(req: AlertRequest): AlertVariant {
  if (req.options?.variant) return req.options.variant;

  const titleLower = req.title.toLowerCase();
  const hasDestructive = req.buttons.some((b) => b.style === 'destructive');

  if (hasDestructive) return 'warning';
  if (
    titleLower.includes('error') ||
    titleLower.includes('erreur') ||
    titleLower.includes('échec') ||
    titleLower.includes('impossible')
  ) {
    return 'error';
  }
  if (
    titleLower.includes('success') ||
    titleLower.includes('succès') ||
    titleLower.includes('enregistr') ||
    titleLower.includes('saved') ||
    titleLower.includes('publié') ||
    titleLower.includes('published')
  ) {
    return 'success';
  }
  if (
    titleLower.includes('login') ||
    titleLower.includes('connexion') ||
    titleLower.includes('sign in')
  ) {
    return 'auth';
  }
  if (
    titleLower.includes('photo') ||
    titleLower.includes('vidéo') ||
    titleLower.includes('video') ||
    titleLower.includes('media')
  ) {
    return 'media';
  }
  return 'info';
}

function renderVariantIcon(variant: AlertVariant, colors: ThemePalette) {
  const size = 26;
  switch (variant) {
    case 'error':
      return {
        bg: colors.redSoft,
        icon: <AlertCircle size={size} color={colors.red} />,
      };
    case 'success':
      return {
        bg: colors.emeraldSoft,
        icon: <CheckCircle2 size={size} color={colors.emerald} />,
      };
    case 'warning':
      return {
        bg: colors.amberSoft,
        icon: <AlertTriangle size={size} color={colors.amber} />,
      };
    case 'auth':
      return {
        bg: colors.orangeSoft,
        icon: <LogIn size={size} color={colors.orange} />,
      };
    case 'media':
      return {
        bg: colors.orangeSoft,
        icon: <Camera size={size} color={colors.orange} />,
      };
    case 'info':
    default:
      return {
        bg: colors.orangeSoft,
        icon: <Info size={size} color={colors.orange} />,
      };
  }
}

export function AlertProvider({ children }: { children: React.ReactNode }) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const [queue, setQueue] = useState<AlertRequest[]>([]);
  const scaleAnim = useRef(new Animated.Value(0.92)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

  const current = queue[0] ?? null;

  const showAlert = useCallback<ShowAlertFn>((title, message, buttons, options) => {
    const resolvedButtons: AlertButton[] =
      buttons && buttons.length > 0 ? buttons : [{ text: 'OK', style: 'default' }];
    setQueue((prev) => [...prev, { title, message, buttons: resolvedButtons, options }]);
  }, []);

  useEffect(() => {
    imperativeShowAlert = showAlert;
    return () => {
      if (imperativeShowAlert === showAlert) {
        imperativeShowAlert = null;
      }
    };
  }, [showAlert]);

  useEffect(() => {
    if (current) {
      scaleAnim.setValue(0.92);
      opacityAnim.setValue(0);
      Animated.parallel([
        Animated.timing(opacityAnim, {
          toValue: 1,
          duration: 160,
          useNativeDriver: true,
        }),
        Animated.spring(scaleAnim, {
          toValue: 1,
          friction: 8,
          tension: 90,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [current, opacityAnim, scaleAnim]);

  const dismissCurrent = useCallback((triggerOnDismiss = false) => {
    setQueue((prev) => {
      const [head, ...rest] = prev;
      if (triggerOnDismiss && head?.options?.onDismiss) {
        head.options.onDismiss();
      }
      return rest;
    });
  }, []);

  const handleButtonPress = useCallback(
    (btn: AlertButton) => {
      dismissCurrent(false);
      if (btn.onPress) {
        btn.onPress();
      }
    },
    [dismissCurrent],
  );

  const handleBackdropPress = useCallback(() => {
    if (!current) return;
    if (current.options?.cancelable === false) return;
    dismissCurrent(true);
  }, [current, dismissCurrent]);

  const ctxValue = useMemo(() => ({ showAlert }), [showAlert]);

  const variant = current ? inferVariant(current) : 'info';
  const badge = renderVariantIcon(variant, colors);
  const isStacked = (current?.buttons.length ?? 0) > 2;

  return (
    <AlertContext.Provider value={ctxValue}>
      {children}
      <Modal
        visible={Boolean(current)}
        transparent
        animationType="none"
        statusBarTranslucent
        onRequestClose={handleBackdropPress}
      >
        <Animated.View style={[styles.backdrop, { opacity: opacityAnim }]}>
          <Pressable style={StyleSheet.absoluteFill} onPress={handleBackdropPress} />
          {current && (
            <Animated.View
              style={[
                styles.card,
                { transform: [{ scale: scaleAnim }] },
              ]}
            >
              <View style={[styles.iconBadge, { backgroundColor: badge.bg }]}>
                {badge.icon}
              </View>

              <Text style={styles.title}>{current.title}</Text>
              {Boolean(current.message) && (
                <Text style={styles.message}>{current.message}</Text>
              )}

              <View style={isStacked ? styles.actionsColumn : styles.actionsRow}>
                {current.buttons.map((btn, idx) => {
                  const isCancel = btn.style === 'cancel';
                  const isDestructive = btn.style === 'destructive';
                  const isPrimary = !isCancel && !isDestructive;

                  return (
                    <TouchableOpacity
                      key={`${btn.text ?? 'btn'}-${idx}`}
                      activeOpacity={0.82}
                      onPress={() => handleButtonPress(btn)}
                      style={[
                        styles.btn,
                        !isStacked && styles.btnFlex,
                        isCancel && styles.btnCancel,
                        isDestructive && styles.btnDestructive,
                        isPrimary && styles.btnPrimary,
                      ]}
                    >
                      <Text
                        style={[
                          styles.btnText,
                          isCancel && styles.btnTextCancel,
                          (isPrimary || isDestructive) && styles.btnTextSolid,
                        ]}
                      >
                        {btn.text || 'OK'}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </Animated.View>
          )}
        </Animated.View>
      </Modal>
    </AlertContext.Provider>
  );
}

const createStyles = (colors: ThemePalette) =>
  StyleSheet.create({
    backdrop: {
      flex: 1,
      backgroundColor: 'rgba(0, 0, 0, 0.62)',
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: 24,
    },
    card: {
      width: '100%',
      maxWidth: 370,
      backgroundColor: colors.card,
      borderRadius: 22,
      borderWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: 22,
      paddingTop: 24,
      paddingBottom: 20,
      alignItems: 'center',
      shadowColor: colors.black,
      shadowOffset: { width: 0, height: 12 },
      shadowOpacity: 0.32,
      shadowRadius: 24,
      elevation: 16,
    },
    iconBadge: {
      width: 52,
      height: 52,
      borderRadius: 16,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 14,
    },
    title: {
      fontSize: 18,
      fontWeight: '700',
      color: colors.heading,
      textAlign: 'center',
      marginBottom: 8,
    },
    message: {
      fontSize: 14,
      lineHeight: 20,
      color: colors.textSecondary,
      textAlign: 'center',
      marginBottom: 22,
    },
    actionsRow: {
      flexDirection: 'row',
      gap: 10,
      width: '100%',
    },
    actionsColumn: {
      flexDirection: 'column',
      gap: 10,
      width: '100%',
    },
    btn: {
      minHeight: 46,
      borderRadius: 12,
      paddingHorizontal: 16,
      alignItems: 'center',
      justifyContent: 'center',
    },
    btnFlex: {
      flex: 1,
    },
    btnPrimary: {
      backgroundColor: colors.orange,
    },
    btnDestructive: {
      backgroundColor: colors.red,
    },
    btnCancel: {
      backgroundColor: colors.inputBg,
      borderWidth: 1,
      borderColor: colors.border,
    },
    btnText: {
      fontSize: 15,
      fontWeight: '700',
    },
    btnTextSolid: {
      color: colors.white,
    },
    btnTextCancel: {
      color: colors.text,
    },
  });
