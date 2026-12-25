import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Linking,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather, Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import {
  useCreateBooking,
  useGetBusinessSettings,
  useGetVehicle,
} from '@workspace/api-client-react';
import { KeyboardAwareScrollViewCompat } from '@/components/KeyboardAwareScrollViewCompat';
import { AvailabilityCalendar } from '@/components/AvailabilityCalendar';
import { useColors } from '@/hooks/useColors';
import { useAppContext } from '@/context/AppContext';
import { formatShortDate, formatUsd, resolveApiMediaUrl } from '@/lib/media';
import {
  calculateRentalDays,
  calculateRentalQuote,
  formatTierLabel,
  resolveEffectivePricingTiers,
} from '@/lib/pricing';

export default function VehicleDetailScreen() {
  const {
    id,
    startDate: initialStartParam,
    endDate: initialEndParam,
  } = useLocalSearchParams<{
    id: string;
    startDate?: string;
    endDate?: string;
  }>();
  const vehicleId = Number(id);
  const router = useRouter();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { width: galleryWidth } = useWindowDimensions();

  const {
    customerName: savedName,
    customerPhone: savedPhone,
    expoPushToken,
    saveCustomerProfile,
    recordBookingCode,
  } = useAppContext();

  const { data: vehicle, isLoading } = useGetVehicle(vehicleId, {
    query: { enabled: Number.isFinite(vehicleId) && vehicleId > 0 },
  });
  const { data: settings } = useGetBusinessSettings();
  const createBookingMutation = useCreateBooking();

  const [activePhotoIndex, setActivePhotoIndex] = useState<number>(0);
  const [startDate, setStartDate] = useState<string | null>(
    typeof initialStartParam === 'string' && initialStartParam.length === 10
      ? initialStartParam
      : null,
  );
  const [endDate, setEndDate] = useState<string | null>(
    typeof initialEndParam === 'string' && initialEndParam.length === 10
      ? initialEndParam
      : null,
  );
  const [name, setName] = useState<string>(savedName);
  const [phone, setPhone] = useState<string>(savedPhone);
  const [pickupLocation, setPickupLocation] = useState<string>(
    'Oficina Fray Rent Car',
  );
  const [notes, setNotes] = useState<string>('');
  const [formError, setFormError] = useState<string | null>(null);
  const [lastBooking, setLastBooking] = useState<{
    code: string;
    whatsappUrl: string;
  } | null>(null);

  useEffect(() => {
    if (savedName && !name) setName(savedName);
    if (savedPhone && !phone) setPhone(savedPhone);
  }, [savedName, savedPhone]);

  useEffect(() => {
    if (settings?.pickupLocations?.length) {
      setPickupLocation((current) =>
        settings.pickupLocations.includes(current)
          ? current
          : settings.pickupLocations[0],
      );
    }
  }, [settings]);

  const photos = useMemo(
    () =>
      (vehicle?.photos ?? [])
        .map((p) => resolveApiMediaUrl(p))
        .filter((u): u is string => Boolean(u)),
    [vehicle],
  );

  const minRentalDays = settings?.minRentalDays ?? 4;
  const effectiveEndDate = endDate ?? startDate;
  const totalDays =
    startDate && effectiveEndDate
      ? calculateRentalDays(startDate, effectiveEndDate)
      : 0;
  const effectiveTiers = useMemo(
    () =>
      resolveEffectivePricingTiers(
        vehicle?.pricingTiers,
        settings?.defaultPricingTiers,
      ),
    [vehicle?.pricingTiers, settings?.defaultPricingTiers],
  );
  const quote = useMemo(
    () =>
      vehicle && totalDays > 0
        ? calculateRentalQuote(
            vehicle.pricePerDayUsd,
            totalDays,
            vehicle.pricingTiers,
            settings?.defaultPricingTiers,
          )
        : null,
    [vehicle, totalDays, settings?.defaultPricingTiers],
  );
  const totalUsd = quote?.totalUsd ?? 0;

  const handleBookWhatsApp = async () => {
    setFormError(null);

    if (!vehicle) return;
    if (!startDate || !effectiveEndDate) {
      setFormError('Selecciona tus fechas de entrega y devolución en el calendario.');
      return;
    }
    if (totalDays < minRentalDays) {
      setFormError(
        `La reserva mínima es de ${minRentalDays} días. Por favor selecciona al menos ${minRentalDays} días.`,
      );
      return;
    }
    if (name.trim().length < 2) {
      setFormError('Ingresa tu nombre completo.');
      return;
    }
    if (phone.trim().length < 7) {
      setFormError('Ingresa tu número de WhatsApp o teléfono.');
      return;
    }

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});

    try {
      const result = await createBookingMutation.mutateAsync({
        data: {
          vehicleId: vehicle.id,
          customerName: name.trim(),
          customerPhone: phone.trim(),
          startDate,
          endDate: effectiveEndDate,
          pickupLocation,
          notes: notes.trim(),
          pushToken: expoPushToken,
        },
      });

      await saveCustomerProfile(name, phone);
      await recordBookingCode(result.booking.bookingCode, phone);

      setLastBooking({
        code: result.booking.bookingCode,
        whatsappUrl: result.whatsappUrl,
      });

      const canOpen = await Linking.canOpenURL(result.whatsappUrl);
      if (canOpen) {
        await Linking.openURL(result.whatsappUrl);
      } else {
        await Linking.openURL(result.whatsappUrl);
      }
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : 'No pudimos registrar la solicitud. Verifica las fechas e intenta de nuevo.';
      setFormError(message);
    }
  };

  if (isLoading || !vehicle) {
    return (
      <View
        style={[
          styles.loadingScreen,
          { backgroundColor: colors.background },
        ]}
      >
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  const locations = settings?.pickupLocations ?? [
    'Oficina Fray Rent Car',
    'Aeropuerto Las Américas (SDQ)',
    'Aeropuerto Punta Cana (PUJ)',
    'Entrega a domicilio',
  ];

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <KeyboardAwareScrollViewCompat
        contentContainerStyle={{ paddingBottom: insets.bottom + 36 }}
      >
        <View style={styles.galleryContainer}>
          <FlatList
            data={photos}
            horizontal
            pagingEnabled
            snapToInterval={galleryWidth}
            decelerationRate="fast"
            showsHorizontalScrollIndicator={false}
            scrollEventThrottle={16}
            keyExtractor={(uri, idx) => `${uri}-${idx}`}
            onScroll={(e: NativeSyntheticEvent<NativeScrollEvent>) => {
              const pageWidth =
                e.nativeEvent.layoutMeasurement?.width || galleryWidth;
              if (!pageWidth) return;
              const rawIdx = Math.round(
                e.nativeEvent.contentOffset.x / pageWidth,
              );
              const clamped = Math.max(
                0,
                Math.min(photos.length - 1, rawIdx),
              );
              if (clamped !== activePhotoIndex) {
                setActivePhotoIndex(clamped);
              }
            }}
            onMomentumScrollEnd={(e: NativeSyntheticEvent<NativeScrollEvent>) => {
              const pageWidth =
                e.nativeEvent.layoutMeasurement?.width || galleryWidth;
              if (!pageWidth) return;
              const rawIdx = Math.round(
                e.nativeEvent.contentOffset.x / pageWidth,
              );
              setActivePhotoIndex(
                Math.max(0, Math.min(photos.length - 1, rawIdx)),
              );
            }}
            renderItem={({ item }) => (
              <Image
                source={{ uri: item }}
                style={{ width: galleryWidth, height: 340 }}
                contentFit="cover"
              />
            )}
          />

          <LinearGradient
            colors={['rgba(7, 7, 9, 0.55)', 'transparent', 'rgba(7, 7, 9, 0.85)', '#070709']}
            locations={[0, 0.35, 0.82, 1]}
            pointerEvents="none"
            style={StyleSheet.absoluteFill}
          />

          <Pressable
            onPress={() => router.back()}
            style={[
              styles.backBtn,
              {
                top: Platform.OS === 'web' ? 20 : insets.top + 10,
                backgroundColor: 'rgba(7, 7, 9, 0.72)',
                borderColor: 'rgba(232, 190, 75, 0.35)',
              },
            ]}
            testID="vehicle-detail-back"
          >
            <Feather name="arrow-left" size={20} color={colors.foreground} />
          </Pressable>

          {photos.length > 1 && (
            <View style={styles.counterPill}>
              <Feather name="camera" size={12} color={colors.primary} />
              <Text style={[styles.counterText, { color: colors.foreground }]}>
                {activePhotoIndex + 1} / {photos.length}
              </Text>
            </View>
          )}
        </View>

        <View style={styles.body}>
          <View style={styles.headerBlock}>
            <View style={styles.headerLeft}>
              <Text style={[styles.vehicleTitle, { color: colors.foreground }]}>
                {vehicle.name}
              </Text>
              <Text
                style={[styles.vehicleSub, { color: colors.mutedForeground }]}
              >
                {vehicle.brand} · {vehicle.year} ·{' '}
                {vehicle.category.toUpperCase()}
              </Text>
            </View>
            <View
              style={[
                styles.pricePill,
                { backgroundColor: colors.accent, borderColor: colors.primary },
              ]}
            >
              <Text style={[styles.priceNum, { color: colors.primary }]}>
                {formatUsd(vehicle.pricePerDayUsd)}
              </Text>
              <Text style={[styles.pricePer, { color: colors.accentForeground }]}>
                por día
              </Text>
            </View>
          </View>

          <View style={styles.specGrid}>
            <View
              style={[
                styles.specBox,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}
            >
              <Feather name="settings" size={16} color={colors.primary} />
              <Text style={[styles.specValue, { color: colors.foreground }]}>
                {vehicle.transmission === 'automatica'
                  ? 'Automática'
                  : 'Manual'}
              </Text>
            </View>
            <View
              style={[
                styles.specBox,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}
            >
              <Feather name="users" size={16} color={colors.primary} />
              <Text style={[styles.specValue, { color: colors.foreground }]}>
                {vehicle.seats} asientos
              </Text>
            </View>
            <View
              style={[
                styles.specBox,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}
            >
              <Feather name="droplet" size={16} color={colors.primary} />
              <Text style={[styles.specValue, { color: colors.foreground }]}>
                {vehicle.fuelType}
              </Text>
            </View>
          </View>

          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              paddingVertical: 10,
              paddingHorizontal: 14,
              borderRadius: 12,
              backgroundColor: 'rgba(232, 190, 75, 0.12)',
              borderWidth: 1,
              borderColor: 'rgba(232, 190, 75, 0.35)',
            }}
          >
            <Feather name="shield" size={15} color={colors.primary} />
            <Text
              style={{
                fontSize: 13,
                fontFamily: 'Inter_700Bold',
                color: colors.primary,
                letterSpacing: 0.4,
              }}
            >
              SEGURO INCLUIDO
            </Text>
          </View>

          {vehicle.description ? (
            <Text
              style={[styles.description, { color: colors.mutedForeground }]}
            >
              {vehicle.description}
            </Text>
          ) : null}

          {vehicle.features.length > 0 && (
            <View style={styles.featuresWrap}>
              {vehicle.features.map((feat) => (
                <View
                  key={feat}
                  style={[
                    styles.featureChip,
                    { backgroundColor: colors.secondary },
                  ]}
                >
                  <Feather name="check" size={12} color={colors.primary} />
                  <Text
                    style={[
                      styles.featureText,
                      { color: colors.secondaryForeground },
                    ]}
                  >
                    {feat}
                  </Text>
                </View>
              ))}
            </View>
          )}

          <View style={styles.sectionBlock}>
            <Text style={[styles.sectionHeading, { color: colors.foreground }]}>
              1. Selecciona tus fechas de alquiler
            </Text>
            <Text
              style={[styles.sectionHint, { color: colors.mutedForeground }]}
            >
              Reserva mínima de {minRentalDays} días. Toca el día de entrega y luego el día de devolución.
            </Text>

            {effectiveTiers.length > 0 && (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 4 }}>
                {effectiveTiers.map((tier) => (
                  <View
                    key={tier.minDays}
                    style={{
                      paddingHorizontal: 10,
                      paddingVertical: 5,
                      borderRadius: 8,
                      backgroundColor: 'rgba(232, 190, 75, 0.12)',
                      borderWidth: 1,
                      borderColor: 'rgba(232, 190, 75, 0.35)',
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 12,
                        fontFamily: 'Inter_600SemiBold',
                        color: '#E8BE4B',
                      }}
                    >
                      {formatTierLabel(tier)}
                    </Text>
                  </View>
                ))}
              </View>
            )}

            <AvailabilityCalendar
              unavailableDates={[]}
              startDate={startDate}
              endDate={endDate}
              minDays={minRentalDays}
              onSelectRange={(s, e) => {
                setStartDate(s);
                setEndDate(e);
                setFormError(null);
              }}
              onBelowMinDays={(min) => {
                setFormError(
                  `La reserva mínima es de ${min} días. Selecciona una fecha de devolución de al menos ${min} días.`,
                );
              }}
            />

            {startDate && effectiveEndDate && quote && (
              <View
                style={[
                  styles.summaryCard,
                  {
                    backgroundColor: colors.accent,
                    borderColor: colors.primary,
                  },
                ]}
              >
                <View style={{ flex: 1 }}>
                  <Text
                    style={[
                      styles.summaryDates,
                      { color: colors.foreground },
                    ]}
                  >
                    {formatShortDate(startDate)} –{' '}
                    {formatShortDate(effectiveEndDate)}
                  </Text>
                  <Text
                    style={[
                      styles.summarySub,
                      { color: colors.accentForeground },
                    ]}
                  >
                    {totalDays} {totalDays === 1 ? 'día' : 'días'} ×{' '}
                    {formatUsd(quote.effectiveDailyUsd)}
                    {quote.savingsUsd > 0
                      ? ` · Ahorras ${formatUsd(quote.savingsUsd)}`
                      : ''}
                  </Text>
                  {totalDays < minRentalDays && (
                    <Text
                      style={{
                        fontSize: 11,
                        fontFamily: 'Inter_600SemiBold',
                        color: colors.destructive,
                        marginTop: 2,
                      }}
                    >
                      Selecciona al menos {minRentalDays} días para reservar
                    </Text>
                  )}
                </View>
                <Text style={[styles.summaryTotal, { color: colors.primary }]}>
                  {formatUsd(totalUsd)}
                </Text>
              </View>
            )}
          </View>

          <View style={styles.sectionBlock}>
            <Text style={[styles.sectionHeading, { color: colors.foreground }]}>
              2. Tus datos para WhatsApp
            </Text>

            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="Tu nombre completo"
              placeholderTextColor={colors.mutedForeground}
              style={[
                styles.input,
                {
                  backgroundColor: colors.input,
                  borderColor: colors.border,
                  color: colors.foreground,
                },
              ]}
              testID="booking-name-input"
            />

            <TextInput
              value={phone}
              onChangeText={setPhone}
              placeholder="Tu teléfono / WhatsApp (ej. 809-555-0101)"
              placeholderTextColor={colors.mutedForeground}
              keyboardType="phone-pad"
              style={[
                styles.input,
                {
                  backgroundColor: colors.input,
                  borderColor: colors.border,
                  color: colors.foreground,
                },
              ]}
              testID="booking-phone-input"
            />

            <Text
              style={[styles.fieldLabel, { color: colors.mutedForeground }]}
            >
              Punto de entrega
            </Text>
            <View style={styles.locationChips}>
              {locations.map((loc) => {
                const selected = pickupLocation === loc;
                return (
                  <Pressable
                    key={loc}
                    onPress={() => setPickupLocation(loc)}
                    style={[
                      styles.locChip,
                      {
                        backgroundColor: selected
                          ? colors.primary
                          : colors.secondary,
                        borderColor: selected ? colors.primary : colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.locChipText,
                        {
                          color: selected
                            ? colors.primaryForeground
                            : colors.secondaryForeground,
                        },
                      ]}
                    >
                      {loc}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <TextInput
              value={notes}
              onChangeText={setNotes}
              placeholder="Notas opcionales (hora de vuelo, entrega, etc.)"
              placeholderTextColor={colors.mutedForeground}
              multiline
              style={[
                styles.input,
                styles.notesInput,
                {
                  backgroundColor: colors.input,
                  borderColor: colors.border,
                  color: colors.foreground,
                },
              ]}
              testID="booking-notes-input"
            />

            <View
              style={[
                styles.noticeBox,
                {
                  backgroundColor: colors.card,
                  borderColor: colors.border,
                },
              ]}
            >
              <Feather name="info" size={16} color={colors.primary} />
              <Text
                style={[styles.noticeText, { color: colors.mutedForeground }]}
              >
                Tu licencia de conducir, identificación y pago de reserva se
                coordinan directamente por WhatsApp con el administrador.
              </Text>
            </View>

            {formError ? (
              <Text style={[styles.errorText, { color: colors.destructive }]}>
                {formError}
              </Text>
            ) : null}

            <Pressable
              onPress={handleBookWhatsApp}
              disabled={createBookingMutation.isPending || !vehicle.isAvailable}
              style={({ pressed }) => [
                styles.whatsappSubmitBtn,
                {
                  backgroundColor: vehicle.isAvailable
                    ? colors.whatsapp
                    : colors.secondary,
                  opacity:
                    createBookingMutation.isPending || pressed ? 0.85 : 1,
                },
              ]}
              testID="booking-whatsapp-submit"
            >
              {createBookingMutation.isPending ? (
                <ActivityIndicator
                  size="small"
                  color={colors.whatsappForeground}
                />
              ) : (
                <>
                  <Ionicons
                    name="logo-whatsapp"
                    size={22}
                    color={
                      vehicle.isAvailable
                        ? colors.whatsappForeground
                        : colors.mutedForeground
                    }
                  />
                  <Text
                    style={[
                      styles.whatsappSubmitText,
                      {
                        color: vehicle.isAvailable
                          ? colors.whatsappForeground
                          : colors.mutedForeground,
                      },
                    ]}
                  >
                    {vehicle.isAvailable
                      ? 'Reservar por WhatsApp'
                      : 'Vehículo no disponible'}
                  </Text>
                </>
              )}
            </Pressable>

            {lastBooking && (
              <View
                style={[
                  styles.confirmedBox,
                  {
                    backgroundColor: colors.card,
                    borderColor: colors.success,
                  },
                ]}
              >
                <Text
                  style={[styles.confirmedTitle, { color: colors.success }]}
                >
                  Solicitud registrada · {lastBooking.code}
                </Text>
                <Text
                  style={[
                    styles.confirmedSub,
                    { color: colors.mutedForeground },
                  ]}
                >
                  Puedes volver a abrir el chat si WhatsApp no se abrió
                  automáticamente.
                </Text>
                <Pressable
                  onPress={() =>
                    Linking.openURL(lastBooking.whatsappUrl).catch(() => {})
                  }
                  style={[
                    styles.reopenBtn,
                    { backgroundColor: colors.primary },
                  ]}
                >
                  <Text
                    style={[
                      styles.reopenBtnText,
                      { color: colors.primaryForeground },
                    ]}
                  >
                    Abrir WhatsApp nuevamente
                  </Text>
                </Pressable>
              </View>
            )}
          </View>
        </View>
      </KeyboardAwareScrollViewCompat>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  loadingScreen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  galleryContainer: {
    position: 'relative',
    height: 340,
    width: '100%',
  },
  backBtn: {
    position: 'absolute',
    left: 16,
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  counterPill: {
    position: 'absolute',
    bottom: 18,
    right: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(7, 7, 9, 0.82)',
    borderWidth: 1,
    borderColor: 'rgba(232, 190, 75, 0.35)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  counterText: {
    fontSize: 12,
    fontFamily: 'Inter_600SemiBold',
  },
  body: {
    padding: 16,
    gap: 16,
  },
  headerBlock: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  headerLeft: {
    flex: 1,
  },
  vehicleTitle: {
    fontSize: 24,
    fontFamily: 'Inter_700Bold',
  },
  vehicleSub: {
    fontSize: 13,
    fontFamily: 'Inter_500Medium',
    marginTop: 2,
  },
  pricePill: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'flex-end',
  },
  priceNum: {
    fontSize: 17,
    fontFamily: 'Inter_700Bold',
  },
  pricePer: {
    fontSize: 11,
    fontFamily: 'Inter_500Medium',
  },
  specGrid: {
    flexDirection: 'row',
    gap: 10,
  },
  specBox: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    paddingVertical: 12,
    paddingHorizontal: 8,
    alignItems: 'center',
    gap: 6,
  },
  specValue: {
    fontSize: 12,
    fontFamily: 'Inter_600SemiBold',
    textTransform: 'capitalize',
  },
  description: {
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
    lineHeight: 21,
  },
  featuresWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  featureChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  featureText: {
    fontSize: 12,
    fontFamily: 'Inter_500Medium',
  },
  sectionBlock: {
    gap: 10,
    marginTop: 6,
  },
  sectionHeading: {
    fontSize: 17,
    fontFamily: 'Inter_700Bold',
  },
  sectionHint: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
  },
  summaryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
  },
  summaryDates: {
    fontSize: 15,
    fontFamily: 'Inter_700Bold',
  },
  summarySub: {
    fontSize: 12,
    fontFamily: 'Inter_500Medium',
    marginTop: 2,
  },
  summaryTotal: {
    fontSize: 20,
    fontFamily: 'Inter_700Bold',
  },
  input: {
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
  },
  notesInput: {
    minHeight: 76,
    textAlignVertical: 'top',
  },
  fieldLabel: {
    fontSize: 12,
    fontFamily: 'Inter_600SemiBold',
    marginTop: 4,
  },
  locationChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  locChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  locChipText: {
    fontSize: 12,
    fontFamily: 'Inter_600SemiBold',
  },
  noticeBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  noticeText: {
    flex: 1,
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
    lineHeight: 18,
  },
  errorText: {
    fontSize: 13,
    fontFamily: 'Inter_600SemiBold',
  },
  whatsappSubmitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingVertical: 16,
    borderRadius: 14,
    marginTop: 4,
  },
  whatsappSubmitText: {
    fontSize: 16,
    fontFamily: 'Inter_700Bold',
  },
  confirmedBox: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    gap: 8,
  },
  confirmedTitle: {
    fontSize: 14,
    fontFamily: 'Inter_700Bold',
  },
  confirmedSub: {
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
  },
  reopenBtn: {
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 4,
  },
  reopenBtnText: {
    fontSize: 13,
    fontFamily: 'Inter_700Bold',
  },
});
