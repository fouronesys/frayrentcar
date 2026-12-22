import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Linking,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather, Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import {
  useGetBusinessSettings,
  useListVehicles,
  type Vehicle,
} from '@workspace/api-client-react';
import { useColors } from '@/hooks/useColors';
import { BrandMark } from '@/components/BrandMark';
import { AvailabilityCalendar } from '@/components/AvailabilityCalendar';
import { formatShortDate, formatUsd, resolveApiMediaUrl } from '@/lib/media';
import {
  calculateRentalDays,
  calculateRentalQuote,
  formatTierLabel,
  resolveEffectivePricingTiers,
} from '@/lib/pricing';

const SHOWROOM_HERO = require('@/assets/images/showroom-hero.png');

const CATEGORIES = [
  { key: 'all', label: 'Todos' },
  { key: 'suv', label: 'SUV' },
  { key: 'sedan', label: 'Sedán' },
  { key: 'economico', label: 'Económico' },
  { key: 'lujo', label: 'Lujo' },
  { key: 'pickup', label: 'Pickup' },
  { key: 'van', label: 'Van' },
];

export default function FleetScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [filterStartDate, setFilterStartDate] = useState<string | null>(null);
  const [filterEndDate, setFilterEndDate] = useState<string | null>(null);
  const [draftStartDate, setDraftStartDate] = useState<string | null>(null);
  const [draftEndDate, setDraftEndDate] = useState<string | null>(null);
  const [calendarOpen, setCalendarOpen] = useState<boolean>(false);
  const [calendarHint, setCalendarHint] = useState<string | null>(null);

  const { data: settings } = useGetBusinessSettings();
  const minRentalDays = settings?.minRentalDays ?? 4;
  const hasDateFilter = Boolean(filterStartDate && filterEndDate);
  const filterDays =
    filterStartDate && filterEndDate
      ? calculateRentalDays(filterStartDate, filterEndDate)
      : 0;
  const draftDays =
    draftStartDate && draftEndDate
      ? calculateRentalDays(draftStartDate, draftEndDate)
      : 0;

  const {
    data: vehiclesData,
    isLoading,
    isError,
    error,
    refetch,
    isRefetching,
  } = useListVehicles();

  const vehicles = useMemo(
    () => (Array.isArray(vehiclesData) ? vehiclesData : []),
    [vehiclesData],
  );

  const filteredVehicles = useMemo(() => {
    return vehicles.filter((v) => {
      if (selectedCategory !== 'all' && v.category !== selectedCategory) {
        return false;
      }
      if (searchQuery.trim().length > 0) {
        const needle = searchQuery.trim().toLowerCase();
        const hay =
          `${v.name} ${v.brand} ${v.model} ${v.year} ${v.category}`.toLowerCase();
        if (!hay.includes(needle)) return false;
      }
      return true;
    });
  }, [vehicles, selectedCategory, searchQuery]);

  const availableCount = useMemo(
    () => vehicles.filter((v) => v.isAvailable).length,
    [vehicles],
  );
  const lowestPrice = useMemo(() => {
    if (!vehicles.length) return null;
    return Math.min(...vehicles.map((v) => v.pricePerDayUsd));
  }, [vehicles]);

  const topPadding = Platform.OS === 'web' ? 67 : insets.top + 8;

  const handleQuickWhatsApp = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    const digits = (settings?.whatsappNumber ?? '18098848355').replace(
      /\D/g,
      '',
    );
    const text = encodeURIComponent(
      'Hola Fray Rent Car, quiero consultar disponibilidad de vehículos.',
    );
    Linking.openURL(`https://wa.me/${digits}?text=${text}`).catch(() => {});
  };

  const renderHeroAndFilters = () => (
    <View style={styles.heroWrapper}>
      <View style={styles.heroBanner}>
        <Image
          source={SHOWROOM_HERO}
          style={styles.heroImage}
          contentFit="cover"
          transition={300}
        />
        <LinearGradient
          colors={[
            'rgba(7, 7, 9, 0.78)',
            'rgba(7, 7, 9, 0.25)',
            'rgba(7, 7, 9, 0.88)',
            '#070709',
          ]}
          locations={[0, 0.35, 0.78, 1]}
          style={StyleSheet.absoluteFill}
        />

        <View style={[styles.topBar, { paddingTop: topPadding }]}>
          <View style={styles.brandCluster}>
            <BrandMark logoUrl={settings?.logoUrl} size={42} />
            <View>
              <Text style={[styles.brandName, { color: colors.foreground }]}>
                {settings?.businessName ?? 'Fray Rent Car'}
              </Text>
              <Text style={[styles.brandHandle, { color: colors.primary }]}>
                @{settings?.instagramHandle ?? 'fray_rentcar'} · RD
              </Text>
            </View>
          </View>

          <Pressable
            onPress={handleQuickWhatsApp}
            style={({ pressed }) => [
              styles.conciergePill,
              {
                backgroundColor: 'rgba(17, 17, 22, 0.84)',
                borderColor: 'rgba(232, 190, 75, 0.38)',
                opacity: pressed ? 0.8 : 1,
              },
            ]}
            testID="header-whatsapp-btn"
          >
            <Ionicons name="logo-whatsapp" size={16} color={colors.primary} />
            <Text style={[styles.conciergeText, { color: colors.foreground }]}>
              WhatsApp
            </Text>
          </Pressable>
        </View>

        <View style={styles.heroCopyBlock}>
          <View
            style={[
              styles.telemetryStrip,
              {
                backgroundColor: 'rgba(17, 17, 22, 0.84)',
                borderColor: 'rgba(232, 190, 75, 0.24)',
              },
            ]}
          >
            <View style={styles.telemetryCell}>
              <Text style={[styles.telemetryVal, { color: colors.foreground }]}>
                {availableCount}
              </Text>
              <Text
                style={[styles.telemetryLabel, { color: colors.mutedForeground }]}
              >
                Disponibles
              </Text>
            </View>
            <View
              style={[
                styles.telemetryDivider,
                { backgroundColor: 'rgba(232, 190, 75, 0.22)' },
              ]}
            />
            <View style={styles.telemetryCell}>
              <Text style={[styles.telemetryVal, { color: colors.primary }]}>
                {lowestPrice ? `$${lowestPrice}` : 'USD'}
              </Text>
              <Text
                style={[styles.telemetryLabel, { color: colors.mutedForeground }]}
              >
                Desde / día
              </Text>
            </View>
            <View
              style={[
                styles.telemetryDivider,
                { backgroundColor: 'rgba(232, 190, 75, 0.22)' },
              ]}
            />
            <View style={styles.telemetryCell}>
              <Text style={[styles.telemetryVal, { color: colors.foreground }]}>
                SDQ · PUJ
              </Text>
              <Text
                style={[styles.telemetryLabel, { color: colors.mutedForeground }]}
              >
                Entregas VIP
              </Text>
            </View>
          </View>
        </View>
      </View>

      <View style={styles.controlsSection}>
        <Pressable
          onPress={() => {
            Haptics.selectionAsync().catch(() => {});
            setDraftStartDate(filterStartDate);
            setDraftEndDate(filterEndDate);
            setCalendarHint(null);
            setCalendarOpen(true);
          }}
          style={({ pressed }) => [
            styles.dateFilterBar,
            {
              backgroundColor: hasDateFilter
                ? 'rgba(232, 190, 75, 0.14)'
                : colors.card,
              borderColor: hasDateFilter
                ? 'rgba(232, 190, 75, 0.55)'
                : 'rgba(232, 190, 75, 0.25)',
              opacity: pressed ? 0.88 : 1,
            },
          ]}
          testID="fleet-date-filter-btn"
        >
          <View style={styles.dateFilterLeft}>
            <View style={styles.dateFilterIconWrap}>
              <Feather name="calendar" size={16} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.dateFilterLabel, { color: colors.primary }]}>
                {hasDateFilter
                  ? `FECHAS ELEGIDAS · ${filterDays} DÍAS`
                  : `SELECCIONAR FECHAS · MÍN. ${minRentalDays} DÍAS`}
              </Text>
              <Text
                style={[styles.dateFilterValue, { color: colors.foreground }]}
                numberOfLines={1}
              >
                {hasDateFilter
                  ? `${formatShortDate(filterStartDate!)} → ${formatShortDate(filterEndDate!)}`
                  : 'Elige recogida y devolución en el calendario'}
              </Text>
            </View>
          </View>
          {hasDateFilter ? (
            <Pressable
              onPress={(e) => {
                e.stopPropagation?.();
                setFilterStartDate(null);
                setFilterEndDate(null);
              }}
              hitSlop={10}
              style={styles.dateClearBtn}
              testID="fleet-date-clear-btn"
            >
              <Feather name="x" size={15} color={colors.foreground} />
            </Pressable>
          ) : (
            <Feather
              name="chevron-right"
              size={18}
              color={colors.mutedForeground}
            />
          )}
        </Pressable>

        <View
          style={[
            styles.searchBox,
            {
              backgroundColor: colors.card,
              borderColor: 'rgba(255, 255, 255, 0.09)',
            },
          ]}
        >
          <Feather name="search" size={16} color={colors.primary} />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Buscar Honda, SUV, año..."
            placeholderTextColor={colors.mutedForeground}
            style={[styles.searchInput, { color: colors.foreground }]}
            testID="fleet-search-input"
          />
          {searchQuery.length > 0 && (
            <Pressable onPress={() => setSearchQuery('')}>
              <Feather name="x" size={16} color={colors.mutedForeground} />
            </Pressable>
          )}
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsScroll}
        >
          {CATEGORIES.map((cat) => {
            const active = selectedCategory === cat.key;
            return (
              <Pressable
                key={cat.key}
                onPress={() => {
                  Haptics.selectionAsync().catch(() => {});
                  setSelectedCategory(cat.key);
                }}
                style={[
                  styles.categoryChip,
                  {
                    backgroundColor: active ? colors.primary : colors.card,
                    borderColor: active
                      ? colors.primary
                      : 'rgba(255, 255, 255, 0.09)',
                  },
                ]}
                testID={`category-chip-${cat.key}`}
              >
                <Text
                  style={[
                    styles.categoryChipText,
                    {
                      color: active
                        ? colors.primaryForeground
                        : colors.secondaryForeground,
                    },
                  ]}
                >
                  {cat.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <View style={styles.sectionHeaderRow}>
          <Text style={[styles.sectionEyebrow, { color: colors.primary }]}>
            FLOTA SELECCIONADA
          </Text>
          <Text style={[styles.sectionCount, { color: colors.mutedForeground }]}>
            {filteredVehicles.length}{' '}
            {filteredVehicles.length === 1 ? 'vehículo' : 'vehículos'}
          </Text>
        </View>
      </View>
    </View>
  );

  const renderVehicleCard = ({ item }: { item: Vehicle }) => {
    const coverUrl = resolveApiMediaUrl(item.photos[0]);
    const effectiveTiers = resolveEffectivePricingTiers(
      item.pricingTiers,
      settings?.defaultPricingTiers,
    );
    const quote =
      hasDateFilter && filterDays > 0
        ? calculateRentalQuote(
            item.pricePerDayUsd,
            filterDays,
            item.pricingTiers,
            settings?.defaultPricingTiers,
          )
        : null;

    return (
      <Pressable
        onPress={() => {
          Haptics.selectionAsync().catch(() => {});
          if (hasDateFilter && filterStartDate && filterEndDate) {
            router.push(
              `/vehicle/${item.id}?startDate=${filterStartDate}&endDate=${filterEndDate}`,
            );
          } else {
            router.push(`/vehicle/${item.id}`);
          }
        }}
        style={({ pressed }) => [
          styles.card,
          {
            backgroundColor: colors.card,
            borderColor: 'rgba(232, 190, 75, 0.22)',
            opacity: pressed ? 0.94 : 1,
            transform: [{ scale: pressed ? 0.985 : 1 }],
          },
        ]}
        testID={`vehicle-card-${item.id}`}
      >
        <View style={styles.photoWrap}>
          {coverUrl ? (
            <Image
              source={{ uri: coverUrl }}
              style={styles.photo}
              contentFit="cover"
              transition={260}
            />
          ) : (
            <View
              style={[
                styles.photoFallback,
                { backgroundColor: colors.secondary },
              ]}
            >
              <Feather name="truck" size={32} color={colors.mutedForeground} />
            </View>
          )}

          <LinearGradient
            colors={['rgba(7, 7, 9, 0.34)', 'transparent']}
            locations={[0, 0.28]}
            style={StyleSheet.absoluteFill}
          />

          <View style={styles.photoBadgesRow}>
            <View
              style={[
                styles.statusPill,
                {
                  backgroundColor: 'rgba(7, 7, 9, 0.74)',
                  borderColor: item.isAvailable
                    ? 'rgba(34, 197, 94, 0.45)'
                    : 'rgba(239, 68, 68, 0.55)',
                },
              ]}
            >
              <View
                style={[
                  styles.statusDot,
                  {
                    backgroundColor: item.isAvailable
                      ? colors.success
                      : colors.destructive,
                  },
                ]}
              />
              <Text
                style={[styles.statusPillText, { color: colors.foreground }]}
              >
                {item.isAvailable ? 'Disponible' : 'Reservado'}
              </Text>
            </View>

            {item.photos.length > 1 && (
              <View style={styles.photoCountBadge}>
                <Feather name="camera" size={11} color={colors.primary} />
                <Text
                  style={[styles.photoCountText, { color: colors.foreground }]}
                >
                  {item.photos.length} fotos
                </Text>
              </View>
            )}
          </View>
        </View>

        <View style={styles.cardBody}>
          <View style={styles.cardHeaderRow}>
            <View style={styles.overlayLeft}>
              <Text style={[styles.vehicleMeta, { color: colors.primary }]}>
                {item.year} · {item.category.toUpperCase()}
              </Text>
              <Text
                style={[styles.vehicleName, { color: colors.foreground }]}
                numberOfLines={2}
              >
                {item.name}
              </Text>
            </View>

            <View
              style={[
                styles.priceGlass,
                {
                  backgroundColor: 'rgba(17, 17, 22, 0.88)',
                  borderColor: 'rgba(232, 190, 75, 0.48)',
                },
              ]}
            >
              {quote && quote.savingsUsd > 0 && (
                <Text
                  style={[
                    styles.priceStrike,
                    { color: colors.mutedForeground },
                  ]}
                >
                  {formatUsd(item.pricePerDayUsd)}
                </Text>
              )}
              <Text style={[styles.priceValue, { color: colors.primary }]}>
                {formatUsd(quote ? quote.effectiveDailyUsd : item.pricePerDayUsd)}
              </Text>
              <Text
                style={[styles.priceUnit, { color: colors.mutedForeground }]}
              >
                {quote
                  ? `Total ${formatUsd(quote.totalUsd)} (${quote.totalDays}d)`
                  : 'por día'}
              </Text>
            </View>
          </View>

          <View style={styles.specsRow}>
            <View
              style={[
                styles.specChip,
                {
                  backgroundColor: colors.secondary,
                  borderColor: 'rgba(255, 255, 255, 0.06)',
                },
              ]}
            >
              <Feather name="settings" size={12} color={colors.primary} />
              <Text
                style={[styles.specText, { color: colors.secondaryForeground }]}
              >
                {item.transmission === 'automatica' ? 'Automática' : 'Manual'}
              </Text>
            </View>
            <View
              style={[
                styles.specChip,
                {
                  backgroundColor: colors.secondary,
                  borderColor: 'rgba(255, 255, 255, 0.06)',
                },
              ]}
            >
              <Feather name="users" size={12} color={colors.primary} />
              <Text
                style={[styles.specText, { color: colors.secondaryForeground }]}
              >
                {item.seats} pasajeros
              </Text>
            </View>
            {item.hasAc && (
              <View
                style={[
                  styles.specChip,
                  {
                    backgroundColor: colors.secondary,
                    borderColor: 'rgba(255, 255, 255, 0.06)',
                  },
                ]}
              >
                <Feather name="wind" size={12} color={colors.primary} />
                <Text
                  style={[
                    styles.specText,
                    { color: colors.secondaryForeground },
                  ]}
                >
                  A/C
                </Text>
              </View>
            )}
            <View
              style={[
                styles.specChip,
                {
                  backgroundColor: 'rgba(232, 190, 75, 0.12)',
                  borderColor: 'rgba(232, 190, 75, 0.35)',
                },
              ]}
            >
              <Feather name="shield" size={12} color={colors.primary} />
              <Text style={[styles.specText, { color: colors.primary }]}>
                Seguro incluido
              </Text>
            </View>
          </View>

          {effectiveTiers.length > 0 && (
            <View style={styles.tierChipsRow}>
              {quote && quote.savingsUsd > 0 ? (
                <View style={styles.tierChipSavings}>
                  <Feather name="tag" size={11} color="#E8BE4B" />
                  <Text style={styles.tierChipText}>
                    Ahorras {formatUsd(quote.savingsUsd)}
                  </Text>
                </View>
              ) : null}
              {effectiveTiers.slice(0, 3).map((tier) => (
                <View key={tier.minDays} style={styles.tierChip}>
                  <Text style={styles.tierChipText}>
                    {formatTierLabel(tier)}
                  </Text>
                </View>
              ))}
            </View>
          )}

          <LinearGradient
            colors={['#F5D26B', '#D9A72E']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.ctaBar}
          >
            <Text
              style={[styles.ctaBarText, { color: colors.primaryForeground }]}
            >
              {quote
                ? `Reservar por ${formatUsd(quote.totalUsd)} (${quote.totalDays} días)`
                : 'Ver disponibilidad y reservar'}
            </Text>
            <Feather
              name="arrow-right"
              size={16}
              color={colors.primaryForeground}
            />
          </LinearGradient>
        </View>
      </Pressable>
    );
  };

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      {isLoading ? (
        <View style={styles.centerState}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={[styles.stateText, { color: colors.mutedForeground }]}>
            Preparando el showroom...
          </Text>
        </View>
      ) : isError ? (
        <View style={styles.centerState}>
          <Feather name="wifi-off" size={32} color={colors.destructive} />
          <Text style={[styles.stateTitle, { color: colors.foreground }]}>
            No pudimos cargar la flota
          </Text>
          {error instanceof Error ? (
            <Text style={[styles.stateText, { color: colors.mutedForeground }]}>
              {error.message}
            </Text>
          ) : null}
          <Pressable
            onPress={() => refetch()}
            style={[styles.retryBtn, { backgroundColor: colors.primary }]}
          >
            <Text
              style={[styles.retryBtnText, { color: colors.primaryForeground }]}
            >
              Reintentar
            </Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={filteredVehicles}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderVehicleCard}
          ListHeaderComponent={renderHeroAndFilters}
          showsVerticalScrollIndicator={false}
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
            <View style={styles.emptyCard}>
              <Feather name="calendar" size={28} color={colors.primary} />
              <Text style={[styles.stateTitle, { color: colors.foreground }]}>
                {hasDateFilter
                  ? 'Sin vehículos libres en esas fechas'
                  : 'Sin vehículos en esta categoría'}
              </Text>
              <Text
                style={[styles.stateText, { color: colors.mutedForeground }]}
              >
                {hasDateFilter
                  ? 'Prueba otro rango de fechas o limpia el filtro del calendario.'
                  : 'Prueba otra categoría o limpia el filtro de búsqueda.'}
              </Text>
            </View>
          }
        />
      )}

      <Modal
        visible={calendarOpen}
        animationType="slide"
        transparent
        onRequestClose={() => setCalendarOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View
            style={[
              styles.modalSheet,
              { backgroundColor: colors.background, borderColor: colors.border },
            ]}
          >
            <View style={styles.modalHeader}>
              <View>
                <Text style={[styles.modalTitle, { color: colors.foreground }]}>
                  Selecciona tus fechas
                </Text>
                <Text
                  style={[styles.modalSub, { color: colors.mutedForeground }]}
                >
                  Reserva mínima de {minRentalDays} días
                </Text>
              </View>
              <Pressable
                onPress={() => setCalendarOpen(false)}
                style={styles.modalCloseBtn}
              >
                <Feather name="x" size={20} color={colors.foreground} />
              </Pressable>
            </View>

            <AvailabilityCalendar
              unavailableDates={[]}
              startDate={draftStartDate}
              endDate={draftEndDate}
              minDays={minRentalDays}
              onSelectRange={(s, e) => {
                setDraftStartDate(s);
                setDraftEndDate(e);
                setCalendarHint(null);
              }}
              onBelowMinDays={(min) => {
                setCalendarHint(
                  `La reserva mínima es de ${min} días. Elige una fecha de devolución posterior.`,
                );
              }}
            />

            {calendarHint ? (
              <Text style={[styles.calendarHint, { color: colors.destructive }]}>
                {calendarHint}
              </Text>
            ) : draftStartDate && draftEndDate ? (
              <Text style={[styles.calendarHint, { color: colors.primary }]}>
                {formatShortDate(draftStartDate)} → {formatShortDate(draftEndDate)}{' '}
                ({draftDays} días)
              </Text>
            ) : null}

            <View style={styles.modalActions}>
              <Pressable
                onPress={() => {
                  setDraftStartDate(null);
                  setDraftEndDate(null);
                  setFilterStartDate(null);
                  setFilterEndDate(null);
                  setCalendarOpen(false);
                }}
                style={[
                  styles.modalSecondaryBtn,
                  { borderColor: colors.border },
                ]}
              >
                <Text
                  style={[
                    styles.modalSecondaryText,
                    { color: colors.foreground },
                  ]}
                >
                  Limpiar
                </Text>
              </Pressable>
              <Pressable
                disabled={!draftStartDate || !draftEndDate || draftDays < minRentalDays}
                onPress={() => {
                  if (draftStartDate && draftEndDate && draftDays >= minRentalDays) {
                    setFilterStartDate(draftStartDate);
                    setFilterEndDate(draftEndDate);
                    setCalendarOpen(false);
                  }
                }}
                style={[
                  styles.modalPrimaryBtn,
                  {
                    backgroundColor: colors.primary,
                    opacity:
                      draftStartDate && draftEndDate && draftDays >= minRentalDays
                        ? 1
                        : 0.45,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.modalPrimaryText,
                    { color: colors.primaryForeground },
                  ]}
                >
                  Ver disponibles
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  listContent: {
    paddingBottom: 118,
  },
  heroWrapper: {
    marginBottom: 8,
  },
  heroBanner: {
    width: '100%',
    minHeight: 224,
    justifyContent: 'space-between',
    position: 'relative',
    overflow: 'hidden',
  },
  heroImage: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  topBar: {
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 2,
  },
  brandCluster: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  brandName: {
    fontSize: 17,
    fontFamily: 'Inter_700Bold',
    letterSpacing: 0.3,
  },
  brandHandle: {
    fontSize: 11,
    fontFamily: 'Inter_600SemiBold',
    letterSpacing: 0.5,
  },
  conciergePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  conciergeText: {
    fontSize: 12,
    fontFamily: 'Inter_600SemiBold',
  },
  heroCopyBlock: {
    paddingHorizontal: 16,
    paddingBottom: 14,
    paddingTop: 28,
    gap: 8,
    zIndex: 2,
  },
  telemetryStrip: {
    marginTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    borderWidth: 1,
    paddingVertical: 11,
    paddingHorizontal: 10,
  },
  telemetryCell: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  telemetryVal: {
    fontSize: 15,
    fontFamily: 'Inter_700Bold',
  },
  telemetryLabel: {
    fontSize: 10,
    fontFamily: 'Inter_500Medium',
    letterSpacing: 0.3,
  },
  telemetryDivider: {
    width: 1,
    height: 24,
  },
  controlsSection: {
    paddingHorizontal: 16,
    paddingTop: 10,
    gap: 12,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
    height: 46,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
  },
  chipsScroll: {
    gap: 8,
    paddingRight: 8,
  },
  categoryChip: {
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  categoryChipText: {
    fontSize: 13,
    fontFamily: 'Inter_600SemiBold',
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
    marginBottom: 4,
  },
  sectionEyebrow: {
    fontSize: 11,
    fontFamily: 'Inter_700Bold',
    letterSpacing: 1.3,
  },
  sectionCount: {
    fontSize: 12,
    fontFamily: 'Inter_500Medium',
  },
  card: {
    marginHorizontal: 16,
    marginBottom: 18,
    borderRadius: 22,
    borderWidth: 1,
    overflow: 'hidden',
  },
  photoWrap: {
    height: 256,
    width: '100%',
    position: 'relative',
    justifyContent: 'space-between',
  },
  photo: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  photoFallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoBadgesRow: {
    padding: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    zIndex: 2,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  statusPillText: {
    fontSize: 11,
    fontFamily: 'Inter_600SemiBold',
  },
  photoCountBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(7, 7, 9, 0.76)',
    borderColor: 'rgba(255, 255, 255, 0.14)',
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  photoCountText: {
    fontSize: 11,
    fontFamily: 'Inter_600SemiBold',
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  overlayLeft: {
    flex: 1,
  },
  vehicleMeta: {
    fontSize: 11,
    fontFamily: 'Inter_700Bold',
    letterSpacing: 1,
  },
  vehicleName: {
    fontSize: 20,
    fontFamily: 'Inter_700Bold',
    letterSpacing: -0.3,
    marginTop: 2,
  },
  priceGlass: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'flex-end',
  },
  priceValue: {
    fontSize: 17,
    fontFamily: 'Inter_700Bold',
  },
  priceUnit: {
    fontSize: 10,
    fontFamily: 'Inter_500Medium',
  },
  cardBody: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 16,
    gap: 12,
  },
  specsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  specChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
  },
  specText: {
    fontSize: 12,
    fontFamily: 'Inter_500Medium',
  },
  ctaBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    borderRadius: 14,
  },
  ctaBarText: {
    fontSize: 14,
    fontFamily: 'Inter_700Bold',
    letterSpacing: 0.2,
  },
  centerState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
    gap: 10,
  },
  emptyCard: {
    margin: 16,
    padding: 32,
    borderRadius: 20,
    backgroundColor: '#111116',
    borderWidth: 1,
    borderColor: '#24242F',
    alignItems: 'center',
    gap: 10,
  },
  stateTitle: {
    fontSize: 16,
    fontFamily: 'Inter_600SemiBold',
    textAlign: 'center',
  },
  stateText: {
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
    textAlign: 'center',
  },
  retryBtn: {
    marginTop: 8,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 10,
  },
  retryBtnText: {
    fontSize: 14,
    fontFamily: 'Inter_700Bold',
  },
  dateFilterBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 16,
    borderWidth: 1,
    gap: 10,
  },
  dateFilterLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  dateFilterIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: 'rgba(232, 190, 75, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateFilterLabel: {
    fontSize: 10,
    fontFamily: 'Inter_700Bold',
    letterSpacing: 0.7,
  },
  dateFilterValue: {
    fontSize: 13,
    fontFamily: 'Inter_600SemiBold',
    marginTop: 2,
  },
  dateClearBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  priceStrike: {
    fontSize: 11,
    fontFamily: 'Inter_500Medium',
    textDecorationLine: 'line-through',
  },
  tierChipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 10,
  },
  tierChip: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: 'rgba(232, 190, 75, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(232, 190, 75, 0.25)',
  },
  tierChipSavings: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: 'rgba(232, 190, 75, 0.22)',
    borderWidth: 1,
    borderColor: 'rgba(232, 190, 75, 0.55)',
  },
  tierChipText: {
    fontSize: 11,
    fontFamily: 'Inter_600SemiBold',
    color: '#E8BE4B',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.76)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    padding: 18,
    paddingBottom: 28,
    gap: 12,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  modalTitle: {
    fontSize: 18,
    fontFamily: 'Inter_700Bold',
  },
  modalSub: {
    fontSize: 12,
    fontFamily: 'Inter_500Medium',
    marginTop: 2,
  },
  modalCloseBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  calendarHint: {
    fontSize: 13,
    fontFamily: 'Inter_600SemiBold',
    textAlign: 'center',
  },
  modalActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  modalSecondaryBtn: {
    flex: 1,
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalSecondaryText: {
    fontSize: 14,
    fontFamily: 'Inter_600SemiBold',
  },
  modalPrimaryBtn: {
    flex: 2,
    height: 46,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalPrimaryText: {
    fontSize: 14,
    fontFamily: 'Inter_700Bold',
  },
});
