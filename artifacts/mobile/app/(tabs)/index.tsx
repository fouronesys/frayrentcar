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
    data: vehicles = [],
    isLoading,
    isError,
    refetch,
    isRefetching,
  } = useListVehicles({ availableOnly: false });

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

  const topPadding = Platform.OS === 'web' ? 67 : insets.top + 10;

  const handleQuickWhatsApp = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    const digits = (settings?.whatsappNumber ?? '18090000000').replace(
      /\D/g,
      '',
    );
    const text = encodeURIComponent(
      'Hola Fray Rent Car, quiero consultar disponibilidad de vehículos.',
    );
    Linking.openURL(`https://wa.me/${digits}?text=${text}`).catch(() => {});
  };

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
            borderColor: colors.border,
            opacity: pressed ? 0.92 : 1,
            transform: [{ scale: pressed ? 0.99 : 1 }],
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
              transition={220}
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

          <View style={styles.photoBadgesRow}>
            <View
              style={[
                styles.statusPill,
                {
                  backgroundColor: item.isAvailable
                    ? 'rgba(11, 11, 13, 0.82)'
                    : 'rgba(239, 68, 68, 0.88)',
                  borderColor: item.isAvailable
                    ? colors.primary
                    : colors.destructive,
                },
              ]}
            >
              <View
                style={[
                  styles.statusDot,
                  {
                    backgroundColor: item.isAvailable
                      ? colors.success
                      : colors.foreground,
                  },
                ]}
              />
              <Text
                style={[styles.statusPillText, { color: colors.foreground }]}
              >
                {item.isAvailable ? 'Disponible' : 'No disponible'}
              </Text>
            </View>

            {item.photos.length > 1 && (
              <View style={styles.photoCountBadge}>
                <Feather name="image" size={12} color={colors.foreground} />
                <Text
                  style={[styles.photoCountText, { color: colors.foreground }]}
                >
                  {item.photos.length}
                </Text>
              </View>
            )}
          </View>
        </View>

        <View style={styles.cardBody}>
          <View style={styles.titleRow}>
            <View style={styles.titleLeft}>
              <Text
                style={[styles.vehicleName, { color: colors.foreground }]}
                numberOfLines={1}
              >
                {item.name}
              </Text>
              <Text
                style={[styles.vehicleMeta, { color: colors.mutedForeground }]}
              >
                {item.year} · {item.category.toUpperCase()}
              </Text>
            </View>

            <View
              style={[
                styles.priceBox,
                { backgroundColor: colors.accent, borderColor: colors.primary },
              ]}
            >
              <Text style={[styles.priceValue, { color: colors.primary }]}>
                {formatUsd(item.pricePerDayUsd)}
              </Text>
              <Text
                style={[styles.priceUnit, { color: colors.accentForeground }]}
              >
                por día
              </Text>
            </View>
          </View>

          <View style={styles.specsRow}>
            <View
              style={[styles.specChip, { backgroundColor: colors.secondary }]}
            >
              <Feather name="settings" size={12} color={colors.primary} />
              <Text
                style={[styles.specText, { color: colors.secondaryForeground }]}
              >
                {item.transmission === 'automatica' ? 'Automática' : 'Manual'}
              </Text>
            </View>
            <View
              style={[styles.specChip, { backgroundColor: colors.secondary }]}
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
                style={[styles.specChip, { backgroundColor: colors.secondary }]}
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

          <View
            style={[
              styles.cardFooter,
              { borderTopColor: colors.border },
            ]}
          >
            <Text
              style={[styles.footerHint, { color: colors.mutedForeground }]}
            >
              Ver disponibilidad y reservar
            </Text>
            <View
              style={[
                styles.footerCta,
                { backgroundColor: colors.primary },
              ]}
            >
              <Text
                style={[
                  styles.footerCtaText,
                  { color: colors.primaryForeground },
                ]}
              >
                Elegir días
              </Text>
              <Feather
                name="arrow-right"
                size={14}
                color={colors.primaryForeground}
              />
            </View>
          </View>
        </View>
      </Pressable>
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
            backgroundColor: colors.background,
          },
        ]}
      >
        <View style={styles.brandRow}>
          <BrandMark logoUrl={settings?.logoUrl} size={44} />
          <View style={styles.brandTexts}>
            <Text style={[styles.brandName, { color: colors.foreground }]}>
              {settings?.businessName ?? 'Fray Rent Car'}
            </Text>
            <Text style={[styles.brandSub, { color: colors.primary }]}>
              @{settings?.instagramHandle ?? 'fray_rentcar'} · RD
            </Text>
          </View>
          <Pressable
            onPress={handleQuickWhatsApp}
            style={[styles.waHeaderBtn, { backgroundColor: colors.whatsapp }]}
            testID="header-whatsapp-btn"
          >
            <Ionicons
              name="logo-whatsapp"
              size={20}
              color={colors.whatsappForeground}
            />
          </Pressable>
        </View>

        <View
          style={[
            styles.searchBox,
            { backgroundColor: colors.input, borderColor: colors.border },
          ]}
        >
          <Feather name="search" size={16} color={colors.mutedForeground} />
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
                    backgroundColor: active ? colors.primary : colors.secondary,
                    borderColor: active ? colors.primary : colors.border,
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
      </View>

      {isLoading ? (
        <View style={styles.centerState}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={[styles.stateText, { color: colors.mutedForeground }]}>
            Cargando flota disponible...
          </Text>
        </View>
      ) : isError ? (
        <View style={styles.centerState}>
          <Feather name="wifi-off" size={32} color={colors.destructive} />
          <Text style={[styles.stateTitle, { color: colors.foreground }]}>
            No pudimos cargar los vehículos
          </Text>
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
          scrollEnabled={filteredVehicles.length > 0}
          contentContainerStyle={[
            styles.listContent,
            { paddingBottom: Platform.OS === 'web' ? 110 : 110 },
          ]}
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
              <Feather name="search" size={30} color={colors.mutedForeground} />
              <Text style={[styles.stateTitle, { color: colors.foreground }]}>
                No hay vehículos en esta categoría
              </Text>
              <Text
                style={[styles.stateText, { color: colors.mutedForeground }]}
              >
                Prueba con otra categoría o limpia el buscador.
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
    paddingBottom: 12,
    borderBottomWidth: 1,
    gap: 12,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  brandTexts: {
    flex: 1,
  },
  brandName: {
    fontSize: 19,
    fontFamily: 'Inter_700Bold',
    letterSpacing: 0.2,
  },
  brandSub: {
    fontSize: 12,
    fontFamily: 'Inter_500Medium',
    marginTop: 1,
  },
  waHeaderBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    height: 42,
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
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  categoryChipText: {
    fontSize: 13,
    fontFamily: 'Inter_600SemiBold',
  },
  listContent: {
    padding: 16,
    gap: 16,
  },
  card: {
    borderRadius: 18,
    borderWidth: 1,
    overflow: 'hidden',
  },
  photoWrap: {
    height: 220,
    width: '100%',
    position: 'relative',
  },
  photo: {
    width: '100%',
    height: '100%',
  },
  photoFallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoBadgesRow: {
    position: 'absolute',
    top: 12,
    left: 12,
    right: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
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
    gap: 4,
    backgroundColor: 'rgba(11, 11, 13, 0.78)',
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 999,
  },
  photoCountText: {
    fontSize: 11,
    fontFamily: 'Inter_600SemiBold',
  },
  cardBody: {
    padding: 14,
    gap: 12,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  titleLeft: {
    flex: 1,
  },
  vehicleName: {
    fontSize: 18,
    fontFamily: 'Inter_700Bold',
  },
  vehicleMeta: {
    fontSize: 12,
    fontFamily: 'Inter_500Medium',
    marginTop: 2,
  },
  priceBox: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'flex-end',
  },
  priceValue: {
    fontSize: 15,
    fontFamily: 'Inter_700Bold',
  },
  priceUnit: {
    fontSize: 10,
    fontFamily: 'Inter_500Medium',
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
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  specText: {
    fontSize: 12,
    fontFamily: 'Inter_500Medium',
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 12,
    borderTopWidth: 1,
  },
  footerHint: {
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
  },
  footerCta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  footerCtaText: {
    fontSize: 13,
    fontFamily: 'Inter_700Bold',
  },
  centerState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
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
