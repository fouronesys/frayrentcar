import React from 'react';
import {
  Alert,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather, Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useGetBusinessSettings } from '@workspace/api-client-react';
import { useColors } from '@/hooks/useColors';
import { BrandMark } from '@/components/BrandMark';
import { useAppContext } from '@/context/AppContext';

const SHOWROOM_HERO = require('@/assets/images/showroom-hero.png');

export default function ContactScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { data: settings } = useGetBusinessSettings();
  const { promoOptIn, setPromoOptIn, isRequestingPush } = useAppContext();

  const togglePromos = async (enabled: boolean) => {
    const saved = await setPromoOptIn(enabled);
    if (saved) return;
    Alert.alert(
      'No se pudo guardar',
      enabled
        ? 'Revisa tu conexión y que las notificaciones estén permitidas en los ajustes del teléfono.'
        : 'Revisa tu conexión e inténtalo de nuevo.',
      [
        { text: 'Cerrar', style: 'cancel' },
        { text: 'Abrir ajustes', onPress: () => Linking.openSettings() },
      ],
    );
  };

  const topPadding = Platform.OS === 'web' ? 67 : insets.top + 14;

  const whatsappDigits = (settings?.whatsappNumber ?? '18098848355').replace(
    /\D/g,
    '',
  );
  const phoneDisplay = settings?.phoneNumber ?? '+1 (809) 884-8355';
  const instagramHandle = settings?.instagramHandle ?? 'fray_rentcar';
  const instagramUrl =
    settings?.instagramUrl ?? `https://www.instagram.com/${instagramHandle}`;
  const mapsUrl = 'https://share.google/mFVPeSHI1ImKOlbyB';
  const locations = settings?.pickupLocations ?? [
    'Oficina Fray Rent Car',
    'Aeropuerto Las Américas (SDQ)',
    'Aeropuerto Punta Cana (PUJ)',
    'Aeropuerto Internacional del Cibao (STI)',
    'Aeropuerto Puerto Plata (POP)',
    'Aeropuerto La Romana (LRM)',
    'Entrega a domicilio',
  ];

  const openWhatsApp = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    const msg = encodeURIComponent(
      'Hola Fray Rent Car, me gustaría información para alquilar un vehículo.',
    );
    Linking.openURL(`https://wa.me/${whatsappDigits}?text=${msg}`).catch(
      () => {},
    );
  };

  const openCall = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    const digits = phoneDisplay.replace(/[^\d+]/g, '');
    Linking.openURL(`tel:${digits}`).catch(() => {});
  };

  const openInstagram = () => {
    Haptics.selectionAsync().catch(() => {});
    Linking.openURL(instagramUrl).catch(() => {});
  };

  const openLocationMap = () => {
    Haptics.selectionAsync().catch(() => {});
    Linking.openURL(mapsUrl).catch(() => {});
  };

  return (
    <ScrollView
      style={[styles.screen, { backgroundColor: colors.background }]}
      contentContainerStyle={{ paddingBottom: 116 }}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.heroHeader}>
        <Image
          source={SHOWROOM_HERO}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
        />
        <LinearGradient
          colors={[
            'rgba(7, 7, 9, 0.72)',
            'rgba(7, 7, 9, 0.65)',
            '#070709',
          ]}
          locations={[0, 0.55, 1]}
          style={StyleSheet.absoluteFill}
        />

        <View style={[styles.heroInner, { paddingTop: topPadding + 10 }]}>
          <BrandMark logoUrl={settings?.logoUrl} size={78} />
          <Text style={[styles.eyebrow, { color: colors.primary }]}>
            CONCIERGE · REPÚBLICA DOMINICANA
          </Text>
          <Text style={[styles.brandName, { color: colors.foreground }]}>
            {settings?.businessName ?? 'Fray Rent Car'}
          </Text>
          <Text style={[styles.tagline, { color: colors.mutedForeground }]}>
            {settings?.tagline ?? 'Alquiler de vehículos en República Dominicana'}
          </Text>

          <View style={styles.actionsRow}>
            <Pressable
              onPress={openWhatsApp}
              style={({ pressed }) => [
                styles.primaryCtaWrap,
                {
                  opacity: pressed ? 0.88 : 1,
                  transform: [{ scale: pressed ? 0.985 : 1 }],
                },
              ]}
              testID="contact-whatsapp-btn"
            >
              <LinearGradient
                colors={['#F5D26B', '#D9A72E']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.primaryCta}
              >
                <Ionicons
                  name="logo-whatsapp"
                  size={19}
                  color={colors.primaryForeground}
                />
                <Text
                  style={[
                    styles.primaryCtaText,
                    { color: colors.primaryForeground },
                  ]}
                >
                  WhatsApp Directo
                </Text>
              </LinearGradient>
            </Pressable>

            <Pressable
              onPress={openCall}
              style={({ pressed }) => [
                styles.secondaryCta,
                {
                  backgroundColor: 'rgba(17, 17, 22, 0.85)',
                  borderColor: 'rgba(232, 190, 75, 0.32)',
                  opacity: pressed ? 0.84 : 1,
                },
              ]}
              testID="contact-call-btn"
            >
              <Feather name="phone" size={18} color={colors.primary} />
              <Text
                style={[styles.secondaryCtaText, { color: colors.foreground }]}
              >
                Llamar
              </Text>
            </Pressable>
          </View>
        </View>
      </View>

      <View style={styles.content}>
        <View
          style={[
            styles.infoCard,
            {
              backgroundColor: colors.card,
              borderColor: 'rgba(232, 190, 75, 0.18)',
            },
          ]}
        >
          <Text style={[styles.sectionEyebrow, { color: colors.primary }]}>
            CONTACTO OFICIAL
          </Text>

          <View style={styles.infoRow}>
            <View
              style={[styles.iconCircle, { backgroundColor: colors.accent }]}
            >
              <Feather name="phone-call" size={16} color={colors.primary} />
            </View>
            <View style={styles.infoTexts}>
              <Text
                style={[styles.infoLabel, { color: colors.mutedForeground }]}
              >
                Teléfono / WhatsApp
              </Text>
              <Text style={[styles.infoValue, { color: colors.foreground }]}>
                {phoneDisplay}
              </Text>
            </View>
          </View>

          <View style={styles.infoRow}>
            <View
              style={[styles.iconCircle, { backgroundColor: colors.accent }]}
            >
              <Feather name="clock" size={16} color={colors.primary} />
            </View>
            <View style={styles.infoTexts}>
              <Text
                style={[styles.infoLabel, { color: colors.mutedForeground }]}
              >
                Horario de atención
              </Text>
              <Text style={[styles.infoValue, { color: colors.foreground }]}>
                {settings?.businessHours ??
                  'Lunes a Domingo · 8:00 AM - 8:00 PM'}
              </Text>
            </View>
          </View>

          <Pressable onPress={openLocationMap} style={styles.infoRow} testID="contact-location-btn">
            <View
              style={[styles.iconCircle, { backgroundColor: colors.accent }]}
            >
              <Feather name="map-pin" size={16} color={colors.primary} />
            </View>
            <View style={styles.infoTexts}>
              <Text
                style={[styles.infoLabel, { color: colors.mutedForeground }]}
              >
                Ubicación · Tocar para ver en Google Maps
              </Text>
              <Text style={[styles.infoValue, { color: colors.foreground }]}>
                {settings?.address ?? 'República Dominicana · Entrega en todos los aeropuertos'}
              </Text>
            </View>
            <Feather name="external-link" size={15} color={colors.primary} />
          </Pressable>

          <Pressable
            onPress={openInstagram}
            style={[
              styles.igRow,
              {
                backgroundColor: colors.secondary,
                borderColor: 'rgba(232, 190, 75, 0.25)',
              },
            ]}
            testID="contact-instagram-btn"
          >
            <Ionicons name="logo-instagram" size={20} color={colors.primary} />
            <View style={styles.infoTexts}>
              <Text style={[styles.infoValue, { color: colors.foreground }]}>
                @{instagramHandle}
              </Text>
              <Text
                style={[styles.infoLabel, { color: colors.mutedForeground }]}
              >
                Ver entregas y vehículos en Instagram
              </Text>
            </View>
            <Feather
              name="arrow-up-right"
              size={18}
              color={colors.primary}
            />
          </Pressable>
        </View>

        <View
          style={[
            styles.infoCard,
            {
              backgroundColor: colors.card,
              borderColor: colors.border,
            },
          ]}
        >
          <Text style={[styles.sectionEyebrow, { color: colors.primary }]}>
            PUNTOS DE ENTREGA VIP
          </Text>
          <View style={styles.locationsList}>
            {locations.map((loc) => (
              <View key={loc} style={styles.locationItem}>
                <View
                  style={[
                    styles.checkCircle,
                    { backgroundColor: colors.accent },
                  ]}
                >
                  <Feather name="check" size={12} color={colors.primary} />
                </View>
                <Text
                  style={[styles.locationText, { color: colors.foreground }]}
                >
                  {loc}
                </Text>
              </View>
            ))}
          </View>
        </View>

        <View
          style={[
            styles.infoCard,
            {
              backgroundColor: colors.accent,
              borderColor: 'rgba(232, 190, 75, 0.4)',
            },
          ]}
        >
          <Text style={[styles.sectionEyebrow, { color: colors.primary }]}>
            PROCESO DE RESERVA
          </Text>
          <View style={styles.stepsList}>
            {[
              'Elige tu vehículo y selecciona tus días disponibles en el calendario.',
              'Toca Reservar por WhatsApp para enviar tus datos prellenados al instante.',
              'Envía tu licencia de conducir e identificación/pasaporte y coordina el pago directo.',
            ].map((step, idx) => (
              <View key={step} style={styles.stepRow}>
                <Text style={[styles.stepNum, { color: colors.primary }]}>
                  0{idx + 1}
                </Text>
                <Text style={[styles.reqText, { color: colors.foreground }]}>
                  {step}
                </Text>
              </View>
            ))}
          </View>
        </View>

        {Platform.OS !== 'web' && (
          <View
            style={[
              styles.igRow,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <Feather name="tag" size={18} color={colors.primary} />
            <View style={styles.infoTexts}>
              <Text style={[styles.infoValue, { color: colors.foreground }]}>
                Promociones y ofertas
              </Text>
              <Text
                style={[styles.infoLabel, { color: colors.mutedForeground }]}
              >
                Recibir publicidad por notificación. Puedes desactivarlo cuando
                quieras.
              </Text>
            </View>
            <Switch
              value={promoOptIn}
              onValueChange={togglePromos}
              disabled={isRequestingPush}
              trackColor={{ true: colors.primary, false: colors.border }}
              accessibilityLabel="Recibir promociones y ofertas"
              testID="contact-promo-switch"
            />
          </View>
        )}

        <Pressable
          onPress={() => {
            Haptics.selectionAsync().catch(() => {});
            router.push('/privacy');
          }}
          style={[
            styles.igRow,
            {
              backgroundColor: colors.card,
              borderColor: colors.border,
            },
          ]}
          testID="contact-privacy-btn"
        >
          <Feather name="shield" size={18} color={colors.primary} />
          <View style={styles.infoTexts}>
            <Text style={[styles.infoValue, { color: colors.foreground }]}>
              Política de Privacidad
            </Text>
            <Text
              style={[styles.infoLabel, { color: colors.mutedForeground }]}
            >
              Consulta cómo protegemos tus datos en Fray Rent Car
            </Text>
          </View>
          <Feather name="chevron-right" size={18} color={colors.mutedForeground} />
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  heroHeader: {
    width: '100%',
    minHeight: 300,
    overflow: 'hidden',
  },
  heroInner: {
    paddingHorizontal: 16,
    paddingBottom: 24,
    alignItems: 'center',
    gap: 8,
  },
  eyebrow: {
    fontSize: 10,
    fontFamily: 'Inter_700Bold',
    letterSpacing: 1.5,
    marginTop: 6,
  },
  brandName: {
    fontSize: 26,
    fontFamily: 'Inter_700Bold',
    letterSpacing: -0.3,
  },
  tagline: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    textAlign: 'center',
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
    marginTop: 12,
  },
  primaryCtaWrap: {
    flex: 1.4,
    borderRadius: 14,
    overflow: 'hidden',
  },
  primaryCta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    paddingHorizontal: 14,
    borderRadius: 14,
  },
  primaryCtaText: {
    fontSize: 15,
    fontFamily: 'Inter_700Bold',
  },
  secondaryCta: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 14,
    borderWidth: 1,
  },
  secondaryCtaText: {
    fontSize: 15,
    fontFamily: 'Inter_600SemiBold',
  },
  content: {
    paddingHorizontal: 16,
    gap: 16,
  },
  infoCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 18,
    gap: 14,
  },
  sectionEyebrow: {
    fontSize: 11,
    fontFamily: 'Inter_700Bold',
    letterSpacing: 1.3,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoTexts: {
    flex: 1,
  },
  infoLabel: {
    fontSize: 11,
    fontFamily: 'Inter_500Medium',
  },
  infoValue: {
    fontSize: 14,
    fontFamily: 'Inter_600SemiBold',
    marginTop: 1,
  },
  igRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 13,
    borderRadius: 14,
    borderWidth: 1,
    marginTop: 2,
  },
  locationsList: {
    gap: 11,
  },
  locationItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  checkCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  locationText: {
    fontSize: 14,
    fontFamily: 'Inter_500Medium',
  },
  stepsList: {
    gap: 12,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  stepNum: {
    fontSize: 13,
    fontFamily: 'Inter_700Bold',
    marginTop: 2,
  },
  reqText: {
    flex: 1,
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    lineHeight: 20,
  },
});
