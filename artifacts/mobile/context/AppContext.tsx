import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { useRegisterPushDevice } from '@workspace/api-client-react';

const STORAGE_KEYS = {
  CUSTOMER_NAME: 'fray_customer_name',
  CUSTOMER_PHONE: 'fray_customer_phone',
  BOOKING_CODES: 'fray_booking_codes',
  PUSH_TOKEN: 'fray_push_token',
  PROMO_OPT_IN: 'fray_promo_opt_in',
};

if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

interface AppContextValue {
  customerName: string;
  customerPhone: string;
  savedBookings: SavedBooking[];
  expoPushToken: string | null;
  pushStatus: 'idle' | 'granted' | 'denied' | 'unsupported';
  isRequestingPush: boolean;
  saveCustomerProfile: (name: string, phone: string) => Promise<void>;
  recordBookingCode: (code: string, phone: string) => Promise<void>;
  enablePushNotifications: (
    phoneOverride?: string,
    promoChoice?: boolean,
  ) => Promise<string | null>;
  promoOptIn: boolean;
  setPromoOptIn: (enabled: boolean) => Promise<boolean>;
}

export interface SavedBooking {
  code: string;
  phone: string;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [customerName, setCustomerName] = useState<string>('');
  const [customerPhone, setCustomerPhone] = useState<string>('');
  const [savedBookings, setSavedBookings] = useState<SavedBooking[]>([]);
  const [expoPushToken, setExpoPushToken] = useState<string | null>(null);
  const [pushStatus, setPushStatus] = useState<
    'idle' | 'granted' | 'denied' | 'unsupported'
  >(Platform.OS === 'web' ? 'unsupported' : 'idle');
  const [isRequestingPush, setIsRequestingPush] = useState<boolean>(false);

  const [promoOptIn, setPromoOptInState] = useState<boolean>(false);

  const registerDeviceMutation = useRegisterPushDevice();

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [storedName, storedPhone, storedCodes, storedToken, storedPromo] =
          await Promise.all([
            AsyncStorage.getItem(STORAGE_KEYS.CUSTOMER_NAME),
            AsyncStorage.getItem(STORAGE_KEYS.CUSTOMER_PHONE),
            AsyncStorage.getItem(STORAGE_KEYS.BOOKING_CODES),
            AsyncStorage.getItem(STORAGE_KEYS.PUSH_TOKEN),
            AsyncStorage.getItem(STORAGE_KEYS.PROMO_OPT_IN),
          ]);
        if (!active) return;
        setPromoOptInState(storedPromo === 'true');
        if (storedName) setCustomerName(storedName);
        if (storedPhone) setCustomerPhone(storedPhone);
        if (storedCodes) {
          // Antes se guardaba solo el código; se completa con el teléfono guardado.
          const parsed = JSON.parse(storedCodes) as (string | SavedBooking)[];
          if (Array.isArray(parsed)) {
            setSavedBookings(
              parsed
                .map((item) =>
                  typeof item === 'string'
                    ? { code: item, phone: storedPhone ?? '' }
                    : item,
                )
                .filter((item) => item.code && item.phone.length >= 7),
            );
          }
        }
        if (storedToken) {
          setExpoPushToken(storedToken);
          setPushStatus('granted');
        }
      } catch {
        // Ignore storage bootstrap errors
      }
    })();

    if (Platform.OS !== 'web') {
      Notifications.getPermissionsAsync()
        .then((perm) => {
          if (!active) return;
          if (perm.status === 'granted') setPushStatus('granted');
          else if (perm.status === 'denied') setPushStatus('denied');
        })
        .catch(() => {});
    }

    return () => {
      active = false;
    };
  }, []);

  const saveCustomerProfile = useCallback(
    async (name: string, phone: string) => {
      const cleanName = name.trim();
      const cleanPhone = phone.trim();
      setCustomerName(cleanName);
      setCustomerPhone(cleanPhone);
      await Promise.all([
        AsyncStorage.setItem(STORAGE_KEYS.CUSTOMER_NAME, cleanName),
        AsyncStorage.setItem(STORAGE_KEYS.CUSTOMER_PHONE, cleanPhone),
      ]);
    },
    [],
  );

  const recordBookingCode = useCallback(async (code: string, phone: string) => {
    setSavedBookings((prev) => {
      const next = [
        { code, phone: phone.trim() },
        ...prev.filter((item) => item.code !== code),
      ].slice(0, 20);
      AsyncStorage.setItem(STORAGE_KEYS.BOOKING_CODES, JSON.stringify(next)).catch(
        () => {},
      );
      return next;
    });
  }, []);

  const enablePushNotifications = useCallback(
    async (
      phoneOverride?: string,
      promoChoice?: boolean,
    ): Promise<string | null> => {
      if (Platform.OS === 'web') {
        setPushStatus('unsupported');
        return null;
      }

      setIsRequestingPush(true);
      try {
        if (Platform.OS === 'android') {
          await Notifications.setNotificationChannelAsync('default', {
            name: 'Fray Rent Car',
            importance: Notifications.AndroidImportance.MAX,
            vibrationPattern: [0, 250, 250, 250],
            lightColor: '#E6B83A',
          });
        }

        const existing = await Notifications.getPermissionsAsync();
        let finalStatus = existing.status;
        if (finalStatus !== 'granted') {
          const requested = await Notifications.requestPermissionsAsync();
          finalStatus = requested.status;
        }

        if (finalStatus !== 'granted') {
          setPushStatus('denied');
          return null;
        }

        setPushStatus('granted');

        let tokenValue: string | null = null;
        if (Device.isDevice) {
          const projectId =
            Constants?.expoConfig?.extra?.eas?.projectId ??
            Constants?.easConfig?.projectId;
          const tokenResponse = projectId
            ? await Notifications.getExpoPushTokenAsync({ projectId })
            : await Notifications.getExpoPushTokenAsync();
          tokenValue = tokenResponse.data;
        }

        if (tokenValue) {
          setExpoPushToken(tokenValue);
          await AsyncStorage.setItem(STORAGE_KEYS.PUSH_TOKEN, tokenValue);
          const platform: 'ios' | 'android' | 'web' =
            Platform.OS === 'ios' ? 'ios' : 'android';
          await registerDeviceMutation.mutateAsync({
            data: {
              expoPushToken: tokenValue,
              platform,
              customerPhone: phoneOverride ?? (customerPhone || null),
              // Sin elección explícita, el servidor conserva la anterior.
              promoOptIn: promoChoice,
            },
          });
        }

        return tokenValue;
      } catch {
        return null;
      } finally {
        setIsRequestingPush(false);
      }
    },
    [customerPhone, registerDeviceMutation],
  );

  // Devuelve false si no se pudo guardar la elección en el servidor.
  const setPromoOptIn = useCallback(
    async (enabled: boolean): Promise<boolean> => {
      // Sin token nunca se registró el dispositivo: no hay nada que dar de baja.
      if (enabled || expoPushToken) {
        if (enabled) {
          const token = await enablePushNotifications(undefined, true);
          if (!token) return false;
        } else {
          try {
            await registerDeviceMutation.mutateAsync({
              data: {
                expoPushToken: expoPushToken as string,
                platform: Platform.OS === 'ios' ? 'ios' : 'android',
                promoOptIn: false,
              },
            });
          } catch {
            return false;
          }
        }
      }
      setPromoOptInState(enabled);
      await AsyncStorage.setItem(
        STORAGE_KEYS.PROMO_OPT_IN,
        String(enabled),
      ).catch(() => {});
      return true;
    },
    [expoPushToken, enablePushNotifications, registerDeviceMutation],
  );

  const value = useMemo<AppContextValue>(
    () => ({
      customerName,
      customerPhone,
      savedBookings,
      expoPushToken,
      pushStatus,
      isRequestingPush,
      saveCustomerProfile,
      recordBookingCode,
      enablePushNotifications,
      promoOptIn,
      setPromoOptIn,
    }),
    [
      customerName,
      customerPhone,
      savedBookings,
      expoPushToken,
      pushStatus,
      isRequestingPush,
      saveCustomerProfile,
      recordBookingCode,
      enablePushNotifications,
      promoOptIn,
      setPromoOptIn,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useAppContext(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useAppContext must be used inside AppProvider');
  }
  return ctx;
}
