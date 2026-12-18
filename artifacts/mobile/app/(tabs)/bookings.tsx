import React, { useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Linking,
  Platform,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { Feather, Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import {
  useLookupBookings,
  type BookingWithVehicle,
} from '@workspace/api-client-react';
import { useColors } from '@/hooks/useColors';
import { useAppContext } from '@/context/AppContext';
import { formatShortDate, formatUsd, resolveApiMediaUrl } from '@/lib/media';

const STATUS_META: Record<
  BookingWithVehicle['status'],
  { label: string; color: string; bg: string }
> = {
  pending: {
    label: 'Pendiente',
    color: '#F5CF5B',
    bg: 'rgba(230, 184, 58, 0.16)',
  },
  confirmed: {
    label: 'Confirmada',
    color: '#22C55E',
    bg: 'rgba(34, 197, 94, 0.16)',
  },
  active: {
    label: 'En curso',
    color: '#38BDF8',
    bg: 'rgba(56, 189, 248, 0.16)',
  },
  completed: {
    label: 'Completada',
    color: '#A1A1AA',
    bg: 'rgba(161, 161, 170, 0.16)',
  },
  cancelled: {
    label: 'Cancelada',
    color: '#EF4444',
    bg: 'rgba(239, 68, 68, 0.16)',
  },
};

export default function MyBookingsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const {
    customerPhone,
    expoPushToken,
    pushStatus,
    isRequestingPush,
    enablePushNotifications,
  } = useAppContext();

  const [lookupInput, setLookupInput] = useState<string>('');
  const [submittedQuery, setSubmittedQuery] = useState<{
    phone?: string;
    code?: string;
  }>({});

  const effectivePhone = submittedQuery.phone ?? (customerPhone || undefined);
  const effectiveCode = submittedQuery.code;
  const effectiveToken = expoPushToken ?? undefined;

  const hasLookupParams = Boolean(
    effectivePhone || effectiveCode || effectiveToken,
  );

  const {
    data: bookings = [],
    isLoading,
    isRefetching,
    refetch,
  } = useLookupBookings(
    {
      phone: effectivePhone,
      code: effectiveCode,
      pushToken: effectiveToken,
    },
    {
      query: {
        enabled: hasLookupParams,
      },
    },
  );

  const topPadding = Platform.OS === 'web' ? 67 : insets.top + 12;

  const handleSearch = () => {
    const clean = lookupInput.trim();
    if (!clean) {
      setSubmittedQuery({});
      return;
    }
    if (clean.toUpperCase().startsWith('FRAY-')) {
      setSubmittedQuery({ code: clean.toUpperCase() });
    } else {
      setSubmittedQuery({ phone: clean });
    }
  };

  const renderBooking = ({ item }: { item: BookingWithVehicle }) => {
    const statusInfo = STATUS_META[item.status] ?? STATUS_META.pending;
    const photoUrl = resolveApiMediaUrl(item.vehiclePhoto);

    return (
      <View
        style={[
          styles.bookingCard,
          { backgroundColor: colors.card, borderColor: colors.border },
        ]}
        testID={`booking-item-${item.bookingCode}`}
      >
        <View style={styles.bookingTop}>
          {photoUrl ? (
            <Image
              source={{ uri: photoUrl }}
              style={styles.thumb}
              contentFit="cover"
            />
          ) : (
            <View
              style={[
                styles.thumbFallback,
                { backgroundColor: colors.secondary },
              ]}
            >
              <Feather name="truck" size={20} color={colors.mutedForeground} />
            </View>
          )}

          <View style={styles.bookingTopInfo}>
            <View style={styles.codeRow}>
              <Text style={[styles.bookingCode, { color: colors.primary }]}>
                {item.bookingCode}
              </Text>
              <View
                style={[
                  styles.statusBadge,
                  { backgroundColor: statusInfo.bg },
                ]}
              >
                <Text
                  style={[styles.statusBadgeText, { color: statusInfo.color }]}
                >
                  {statusInfo.label}
                </Text>
              </View>
            </View>
            <Text style={[styles.vehicleTitle, { color: colors.foreground }]}>
              {item.vehicleName}
            </Text>
            <Text
              style={[styles.datesText, { color: colors.mutedForeground }]}
            >
              {formatShortDate(item.startDate)} – {formatShortDate(item.endDate)}{' '}
              ({item.totalDays} {item.totalDays === 1 ? 'día' : 'días'})
            </Text>
          </View>
        </View>

        <View style={[styles.divider, { backgroundColor: colors.border }]} />

        <View style={styles.bookingMetaRow}>
          <View style={styles.metaBlock}>
            <Text style={[styles.metaLabel, { color: colors.mutedForeground }]}>
              Entrega
            </Text>
            <Text
              style={[styles.metaValue, { color: colors.foreground }]}
              numberOfLines={1}
            >
              {item.pickupLocation}
            </Text>
          </View>
          <View style={styles.metaBlockRight}>
            <Text style={[styles.metaLabel, { color: colors.mutedForeground }]}>
              Total estimado
            </Text>
            <Text style={[styles.metaPrice, { color: colors.primary }]}>
              {formatUsd(item.totalUsd)}
            </Text>
          </View>
        </View>

        <Pressable
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(
              () => {},
            );
            Linking.openURL(item.whatsappUrl).catch(() => {});
          }}
          style={({ pressed }) => [
            styles.waButton,
            {
              backgroundColor: colors.secondary,
              borderWidth: 1,
              borderColor: 'rgba(232, 190, 75, 0.38)',
              opacity: pressed ? 0.85 : 1,
            },
          ]}
          testID={`booking-whatsapp-${item.bookingCode}`}
        >
          <Ionicons
            name="logo-whatsapp"
            size={18}
            color={colors.primary}
          />
          <Text
            style={[styles.waButtonText, { color: colors.foreground }]}
          >
            Continuar por WhatsApp
          </Text>
        </Pressable>
      </View>
    );
  };

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <View
        style={[
          styles.header,
          {
            paddingTop: topPadding,
            borderBottomColor: colors.border,
          },
        ]}
      >
        <Text style={[styles.title, { color: colors.foreground }]}>
          Mis Reservas
        </Text>
        <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
          Consulta el estado en tiempo real y continúa por WhatsApp
        </Text>

        {pushStatus !== 'granted' && pushStatus !== 'unsupported' && (
          <Pressable
            onPress={() => enablePushNotifications()}
            disabled={isRequestingPush}
            style={[
              styles.pushBanner,
              { backgroundColor: colors.accent, borderColor: colors.primary },
            ]}
            testID="enable-push-btn"
          >
            <Feather name="bell" size={18} color={colors.primary} />
            <View style={styles.pushBannerTexts}>
              <Text
                style={[styles.pushBannerTitle, { color: colors.foreground }]}
              >
                Activar notificaciones push
              </Text>
              <Text
                style={[
                  styles.pushBannerSub,
                  { color: colors.mutedForeground },
                ]}
              >
                Recibe avisos cuando confirmemos tu reserva y ofertas
              </Text>
            </View>
            {isRequestingPush ? (
              <ActivityIndicator size="small" color={colors.primary} />
            ) : (
              <Feather name="chevron-right" size={18} color={colors.primary} />
            )}
          </Pressable>
        )}

        {pushStatus === 'granted' && (
          <View
            style={[
              styles.pushActiveRow,
              { backgroundColor: colors.secondary },
            ]}
          >
            <Feather name="check-circle" size={14} color={colors.success} />
            <Text
              style={[
                styles.pushActiveText,
                { color: colors.secondaryForeground },
              ]}
            >
              Notificaciones push activadas en este dispositivo
            </Text>
          </View>
        )}

        <View style={styles.lookupRow}>
          <View
            style={[
              styles.lookupInputWrap,
              { backgroundColor: colors.input, borderColor: colors.border },
            ]}
          >
            <Feather name="search" size={15} color={colors.mutedForeground} />
            <TextInput
              value={lookupInput}
              onChangeText={setLookupInput}
              onSubmitEditing={handleSearch}
              placeholder="Teléfono o código FRAY-..."
              placeholderTextColor={colors.mutedForeground}
              style={[styles.lookupInput, { color: colors.foreground }]}
              returnKeyType="search"
              testID="bookings-lookup-input"
            />
          </View>
          <Pressable
            onPress={handleSearch}
            style={[styles.lookupBtn, { backgroundColor: colors.primary }]}
            testID="bookings-lookup-btn"
          >
            <Text
              style={[styles.lookupBtnText, { color: colors.primaryForeground }]}
            >
              Buscar
            </Text>
          </Pressable>
        </View>
      </View>

      {isLoading ? (
        <View style={styles.centerState}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <FlatList
          data={bookings}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderBooking}
          scrollEnabled={bookings.length > 0}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={() => {
                void refetch();
              }}
              tintColor={colors.primary}
            />
          }
          ListEmptyComponent={
            <View style={styles.centerState}>
              <Feather
                name="calendar"
                size={34}
                color={colors.mutedForeground}
              />
              <Text style={[styles.emptyTitle, { color: colors.foreground }]}>
                Aún no tienes reservas aquí
              </Text>
              <Text
                style={[styles.emptySub, { color: colors.mutedForeground }]}
              >
                Elige un vehículo en la pestaña Flota o busca con tu número de
                teléfono o código de reserva.
              </Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 16,
    paddingBottom: 14,
    borderBottomWidth: 1,
    gap: 10,
  },
  title: {
    fontSize: 24,
    fontFamily: 'Inter_700Bold',
  },
  subtitle: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
  },
  pushBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  pushBannerTexts: {
    flex: 1,
  },
  pushBannerTitle: {
    fontSize: 13,
    fontFamily: 'Inter_600SemiBold',
  },
  pushBannerSub: {
    fontSize: 11,
    fontFamily: 'Inter_400Regular',
    marginTop: 2,
  },
  pushActiveRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  pushActiveText: {
    fontSize: 12,
    fontFamily: 'Inter_500Medium',
  },
  lookupRow: {
    flexDirection: 'row',
    gap: 8,
  },
  lookupInputWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    height: 42,
  },
  lookupInput: {
    flex: 1,
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
  },
  lookupBtn: {
    paddingHorizontal: 16,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    height: 42,
  },
  lookupBtnText: {
    fontSize: 13,
    fontFamily: 'Inter_700Bold',
  },
  listContent: {
    padding: 16,
    gap: 14,
    paddingBottom: 110,
  },
  bookingCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    gap: 12,
  },
  bookingTop: {
    flexDirection: 'row',
    gap: 12,
  },
  thumb: {
    width: 72,
    height: 72,
    borderRadius: 12,
  },
  thumbFallback: {
    width: 72,
    height: 72,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bookingTopInfo: {
    flex: 1,
    justifyContent: 'center',
    gap: 3,
  },
  codeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  bookingCode: {
    fontSize: 12,
    fontFamily: 'Inter_700Bold',
    letterSpacing: 0.5,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  statusBadgeText: {
    fontSize: 11,
    fontFamily: 'Inter_600SemiBold',
  },
  vehicleTitle: {
    fontSize: 16,
    fontFamily: 'Inter_700Bold',
  },
  datesText: {
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
  },
  divider: {
    height: 1,
  },
  bookingMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  metaBlock: {
    flex: 1,
  },
  metaBlockRight: {
    alignItems: 'flex-end',
  },
  metaLabel: {
    fontSize: 11,
    fontFamily: 'Inter_500Medium',
  },
  metaValue: {
    fontSize: 13,
    fontFamily: 'Inter_600SemiBold',
    marginTop: 2,
  },
  metaPrice: {
    fontSize: 15,
    fontFamily: 'Inter_700Bold',
    marginTop: 2,
  },
  waButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 11,
    borderRadius: 12,
  },
  waButtonText: {
    fontSize: 14,
    fontFamily: 'Inter_700Bold',
  },
  centerState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
    gap: 10,
  },
  emptyTitle: {
    fontSize: 16,
    fontFamily: 'Inter_600SemiBold',
    textAlign: 'center',
  },
  emptySub: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    textAlign: 'center',
    lineHeight: 20,
  },
});
