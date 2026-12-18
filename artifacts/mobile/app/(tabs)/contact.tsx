import React from 'react';
import {
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather, Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useGetBusinessSettings } from '@workspace/api-client-react';
import { useColors } from '@/hooks/useColors';
import { BrandMark } from '@/components/BrandMark';

export default function ContactScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { data: settings } = useGetBusinessSettings();

  const topPadding = Platform.OS === 'web' ? 67 : insets.top + 14;

  const whatsappDigits = (settings?.whatsappNumber ?? '18090000000').replace(
    /\D/g,
    '',
  );
  const phoneDisplay = settings?.phoneNumber ?? '+1 (809) 000-0000';
  const instagramHandle = settings?.instagramHandle ?? 'fray_rentcar';
  const instagramUrl =
    settings?.instagramUrl ?? `https://www.instagram.com/${instagramHandle}`;
  const locations = settings?.pickupLocations ?? [
    'Oficina Fray Rent Car',
    'Aeropuerto Las Américas (SDQ)',
    'Aeropuerto Punta Cana (PUJ)',
    'Aeropuerto Internacional del Cibao (STI)',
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

  return (
    <ScrollView
      style={[styles.screen, { backgroundColor: colors.background }]}
      contentContainerStyle={[
        styles.content,
        { paddingTop: topPadding, paddingBottom: 110 },
      ]}
    >
      <View
        style={[
          styles.heroCard,
          { backgroundColor: colors.card, borderColor: colors.primary },
        ]}
      >
        <BrandMark logoUrl={settings?.logoUrl} size={74} />
        <Text style={[styles.brandName, { color: colors.foreground }]}>
          {settings?.businessName ?? 'Fray Rent Car'}
        </Text>
        <Text style={[styles.tagline, { color: colors.mutedForeground }]}>
          {settings?.tagline ?? 'Alquiler de vehículos en República Dominicana'}
        </Text>

        <View style={styles.actionsRow}>
          <Pressable
            onPress={openWhatsApp}
            style={[styles.primaryCta, { backgroundColor: colors.whatsapp }]}
            testID="contact-whatsapp-btn"
          >
            <Ionicons
              name="logo-whatsapp"
              size={20}
              color={colors.whatsappForeground}
            />
            <Text
              style={[
                styles.primaryCtaText,
                { color: colors.whatsappForeground },
              ]}
            >
              WhatsApp
            </Text>
          </Pressable>

          <Pressable
            onPress={openCall}
            style={[
              styles.secondaryCta,
              { backgroundColor: colors.secondary, borderColor: colors.border },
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

      <View
        style={[
          styles.infoCard,
          { backgroundColor: colors.card, borderColor: colors.border },
        ]}
      >
        <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
          Información del negocio
        </Text>

        <View style={styles.infoRow}>
          <View
            style={[styles.iconCircle, { backgroundColor: colors.secondary }]}
          >
            <Feather name="phone-call" size={16} color={colors.primary} />
          </View>
          <View style={styles.infoTexts}>
            <Text style={[styles.infoLabel, { color: colors.mutedForeground }]}>
              Teléfono / WhatsApp
            </Text>
            <Text style={[styles.infoValue, { color: colors.foreground }]}>
              {phoneDisplay}
            </Text>
          </View>
        </View>

        <View style={styles.infoRow}>
          <View
            style={[styles.iconCircle, { backgroundColor: colors.secondary }]}
          >
            <Feather name="clock" size={16} color={colors.primary} />
          </View>
          <View style={styles.infoTexts}>
            <Text style={[styles.infoLabel, { color: colors.mutedForeground }]}>
              Horario de atención
            </Text>
            <Text style={[styles.infoValue, { color: colors.foreground }]}>
              {settings?.businessHours ?? 'Lunes a Domingo · 8:00 AM - 8:00 PM'}
            </Text>
          </View>
        </View>

        <View style={styles.infoRow}>
          <View
            style={[styles.iconCircle, { backgroundColor: colors.secondary }]}
          >
            <Feather name="map-pin" size={16} color={colors.primary} />
          </View>
          <View style={styles.infoTexts}>
            <Text style={[styles.infoLabel, { color: colors.mutedForeground }]}>
              Ubicación
            </Text>
            <Text style={[styles.infoValue, { color: colors.foreground }]}>
              {settings?.address ?? 'República Dominicana'}
            </Text>
          </View>
        </View>

        <Pressable
          onPress={openInstagram}
          style={[
            styles.igRow,
            { backgroundColor: colors.secondary, borderColor: colors.border },
          ]}
          testID="contact-instagram-btn"
        >
          <Ionicons name="logo-instagram" size={20} color={colors.primary} />
          <View style={styles.infoTexts}>
            <Text style={[styles.infoValue, { color: colors.foreground }]}>
              @{instagramHandle}
            </Text>
            <Text style={[styles.infoLabel, { color: colors.mutedForeground }]}>
              Ver novedades y entregas en Instagram
            </Text>
          </View>
          <Feather
            name="external-link"
            size={16}
            color={colors.mutedForeground}
          />
        </Pressable>
      </View>

      <View
        style={[
          styles.infoCard,
          { backgroundColor: colors.card, borderColor: colors.border },
        ]}
      >
        <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
          Puntos de entrega disponibles
        </Text>
        <View style={styles.locationsList}>
          {locations.map((loc) => (
            <View key={loc} style={styles.locationItem}>
              <Feather name="check" size={15} color={colors.primary} />
              <Text style={[styles.locationText, { color: colors.foreground }]}>
                {loc}
              </Text>
            </View>
          ))}
        </View>
      </View>

      <View
        style={[
          styles.infoCard,
          { backgroundColor: colors.accent, borderColor: colors.primary },
        ]}
      >
        <Text style={[styles.sectionTitle, { color: colors.primary }]}>
          Cómo completar tu reserva
        </Text>
        <Text style={[styles.reqText, { color: colors.foreground }]}>
          1. Selecciona tu vehículo y los días disponibles en la app.{'\n'}
          2. Toca Reservar por WhatsApp para enviar tus datos automáticamente.
          {'\n'}
          3. Envía tu licencia de conducir vigente e identificación/pasaporte y
          coordina el pago directo con el propietario.
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 16,
    gap: 16,
  },
  heroCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 22,
    alignItems: 'center',
    gap: 10,
  },
  brandName: {
    fontSize: 22,
    fontFamily: 'Inter_700Bold',
    marginTop: 4,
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
    marginTop: 8,
  },
  primaryCta: {
    flex: 1.3,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    borderRadius: 12,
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
    paddingVertical: 13,
    borderRadius: 12,
    borderWidth: 1,
  },
  secondaryCtaText: {
    fontSize: 15,
    fontFamily: 'Inter_600SemiBold',
  },
  infoCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
    gap: 14,
  },
  sectionTitle: {
    fontSize: 16,
    fontFamily: 'Inter_700Bold',
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: 10,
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
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginTop: 4,
  },
  locationsList: {
    gap: 10,
  },
  locationItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  locationText: {
    fontSize: 14,
    fontFamily: 'Inter_500Medium',
  },
  reqText: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    lineHeight: 21,
  },
});
