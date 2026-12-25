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
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useColors } from '@/hooks/useColors';

const SECTIONS = [
  {
    title: '1. Información que recopilamos',
    body: 'Cuando envías una solicitud de reserva en Fray Rent Car, guardamos únicamente los datos necesarios para coordinar tu alquiler: nombre completo, número de teléfono o WhatsApp, fechas de recogida y devolución, lugar de entrega seleccionado y notas opcionales.',
  },
  {
    title: '2. Documentos de identidad y pagos',
    body: 'La aplicación no solicita, almacena ni procesa licencias de conducir, pasaportes, cédulas ni tarjetas de crédito o débito. La verificación de documentos y el pago se coordinan directamente con nuestro equipo por WhatsApp oficial.',
  },
  {
    title: '3. Notificaciones push opcionales',
    body: 'Si aceptas recibir notificaciones, registramos un token anónimo de tu dispositivo para avisarte cuando el estado de tu reserva cambia (confirmada, activa o completada) Las promociones y otros avisos generales solo se envían si los activas en Contacto > Promociones y ofertas (vienen desactivados), y puedes desactivarlos allí mismo. También puedes apagar todas las notificaciones desde los ajustes de tu teléfono.',
  },
  {
    title: '4. Uso y protección de datos',
    body: 'No vendemos ni compartimos tus datos con terceros con fines publicitarios ni realizamos rastreo entre aplicaciones. La información de solicitudes se utiliza exclusivamente para gestionar la disponibilidad de vehículos y atender tus reservas en República Dominicana.',
  },
  {
    title: '5. Eliminación de datos y contacto',
    body: 'Puedes solicitar la consulta, corrección o eliminación de tus datos de reserva en cualquier momento escribiéndonos a nuestro WhatsApp oficial +1 (809) 884-8355 o vía Instagram @fray_rentcar.',
  },
];

export default function PrivacyScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const topPadding = Platform.OS === 'web' ? 24 : insets.top + 10;

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <View
        style={[
          styles.header,
          { paddingTop: topPadding, borderBottomColor: colors.border },
        ]}
      >
        <Pressable
          onPress={() => router.back()}
          style={[
            styles.backBtn,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
          testID="privacy-back-btn"
        >
          <Feather name="arrow-left" size={18} color={colors.foreground} />
        </Pressable>
        <View style={styles.headerTexts}>
          <Text style={[styles.eyebrow, { color: colors.primary }]}>
            FRAY RENT CAR · LEGAL
          </Text>
          <Text style={[styles.title, { color: colors.foreground }]}>
            Política de Privacidad
          </Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Text style={[styles.updated, { color: colors.mutedForeground }]}>
          Última actualización: Diciembre 2026 · República Dominicana
        </Text>

        {SECTIONS.map((sec) => (
          <View
            key={sec.title}
            style={[
              styles.card,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.cardTitle, { color: colors.primary }]}>
              {sec.title}
            </Text>
            <Text style={[styles.cardBody, { color: colors.foreground }]}>
              {sec.body}
            </Text>
          </View>
        ))}

        <Pressable
          onPress={() =>
            Linking.openURL('https://frayrentcar.com/privacy').catch(() => {})
          }
          style={[
            styles.webLinkBtn,
            {
              backgroundColor: colors.secondary,
              borderColor: 'rgba(232, 190, 75, 0.32)',
            },
          ]}
        >
          <Feather name="external-link" size={15} color={colors.primary} />
          <Text style={[styles.webLinkText, { color: colors.foreground }]}>
            Ver versión web (frayrentcar.com/privacy)
          </Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTexts: {
    flex: 1,
  },
  eyebrow: {
    fontSize: 10,
    fontFamily: 'Inter_700Bold',
    letterSpacing: 1.4,
  },
  title: {
    fontSize: 20,
    fontFamily: 'Inter_700Bold',
    marginTop: 2,
  },
  content: {
    padding: 16,
    paddingBottom: 48,
    gap: 14,
  },
  updated: {
    fontSize: 12,
    fontFamily: 'Inter_500Medium',
  },
  card: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
    gap: 8,
  },
  cardTitle: {
    fontSize: 14,
    fontFamily: 'Inter_700Bold',
  },
  cardBody: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    lineHeight: 20,
  },
  webLinkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 14,
    borderWidth: 1,
    marginTop: 4,
  },
  webLinkText: {
    fontSize: 13,
    fontFamily: 'Inter_600SemiBold',
  },
});
