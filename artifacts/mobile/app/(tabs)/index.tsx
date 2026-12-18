import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Linking,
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
import { formatUsd, resolveApiMediaUrl } from '@/lib/media';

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

  const { data: settings } = useGetBusinessSettings();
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
                backgroundColor: 'rgba(17, 17, 22, 0.78)',
                borderColor: 'rgba(37, 211, 102, 0.45)',
                opacity: pressed ? 0.8 : 1,
              },
            ]}
            testID="header-whatsapp-btn"
          >
            <Ionicons name="logo-whatsapp" size={16} color={colors.whatsapp} />
            <Text style={[styles.conciergeText, { color: colors.foreground }]}>
              WhatsApp
            </Text>
          </Pressable>
        </View>

        <View style={styles.heroCopyBlock}>
          <View style={styles.eyebrowRow}>
            <View
              style={[styles.eyebrowDot, { backgroundColor: colors.primary }]}
            />
            <Text style={[styles.eyebrowText, { color: colors.primary }]}>
              SHOWROOM PRIVADO · REPÚBLICA DOMINICANA
            </Text>
          </View>
          <Text style={[styles.heroHeadline, { color: colors.foreground }]}>
            Conduce con presencia.
          </Text>
          <Text
            style={[styles.heroSubtitle, { color: 'rgba(250, 250, 252, 0.76)' }]}
          >
            Disponibilidad real, tarifas transparentes en USD y coordinación
            inmediata por WhatsApp.
          </Text>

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

    return (
      <Pressable
        onPress={() => {
          Haptics.selectionAsync().catch(() => {});
          router.push(`/vehicle/${item.id}`);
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
            colors={[
              'rgba(7, 7, 9, 0.45)',
              'transparent',
              'rgba(7, 7, 9, 0.72)',
              '#111116',
            ]}
            locations={[0, 0.32, 0.74, 1]}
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

          <View style={styles.photoOverlayFooter}>
            <View style={styles.overlayLeft}>
              <Text style={[styles.vehicleMeta, { color: colors.primary }]}>
                {item.year} · {item.category.toUpperCase()}
              </Text>
              <Text
                style={[styles.vehicleName, { color: colors.foreground }]}
                numberOfLines={1}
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
              <Text style={[styles.priceValue, { color: colors.primary }]}>
                {formatUsd(item.pricePerDayUsd)}
              </Text>
              <Text
                style={[styles.priceUnit, { color: colors.mutedForeground }]}
              >
                por día
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.cardBody}>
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
          </View>

          <LinearGradient
            colors={['#F5D26B', '#D9A72E']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.ctaBar}
          >
            <Text
              style={[styles.ctaBarText, { color: colors.primaryForeground }]}
            >
              Ver disponibilidad y reservar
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
              <Feather name="search" size={28} color={colors.primary} />
              <Text style={[styles.stateTitle, { color: colors.foreground }]}>
                Sin vehículos en esta categoría
              </Text>
              <Text
                style={[styles.stateText, { color: colors.mutedForeground }]}
              >
                Prueba otra categoría o limpia el filtro de búsqueda.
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
  listContent: {
    paddingBottom: 118,
  },
  heroWrapper: {
    marginBottom: 8,
  },
  heroBanner: {
    width: '100%',
    minHeight: 356,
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
    paddingTop: 58,
    gap: 8,
    zIndex: 2,
  },
  eyebrowRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  eyebrowDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  eyebrowText: {
    fontSize: 10,
    fontFamily: 'Inter_700Bold',
    letterSpacing: 1.4,
  },
  heroHeadline: {
    fontSize: 30,
    fontFamily: 'Inter_700Bold',
    letterSpacing: -0.6,
    lineHeight: 34,
  },
  heroSubtitle: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    lineHeight: 19,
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
  photoOverlayFooter: {
    paddingHorizontal: 16,
    paddingBottom: 14,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 12,
    zIndex: 2,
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
    fontSize: 22,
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
    paddingTop: 6,
    paddingBottom: 16,
    gap: 14,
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
});
