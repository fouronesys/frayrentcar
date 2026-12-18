import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { useColors } from '@/hooks/useColors';
import { resolveApiMediaUrl } from '@/lib/media';

interface BrandMarkProps {
  logoUrl?: string | null;
  size?: number;
}

export function BrandMark({ logoUrl, size = 44 }: BrandMarkProps) {
  const colors = useColors();
  const resolvedLogo = resolveApiMediaUrl(logoUrl);

  if (resolvedLogo) {
    return (
      <View
        style={[
          styles.logoContainer,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            borderColor: colors.primary,
            backgroundColor: colors.card,
          },
        ]}
      >
        <Image
          source={{ uri: resolvedLogo }}
          style={{ width: size - 4, height: size - 4, borderRadius: (size - 4) / 2 }}
          contentFit="cover"
        />
      </View>
    );
  }

  return (
    <View
      style={[
        styles.emblem,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          borderColor: colors.primary,
          backgroundColor: colors.background,
        },
      ]}
    >
      <Text
        style={[
          styles.emblemTop,
          { color: colors.foreground, fontSize: Math.max(9, size * 0.22) },
        ]}
      >
        FRAY
      </Text>
      <View style={styles.emblemRow}>
        <Text
          style={[
            styles.emblemSub,
            { color: colors.primary, fontSize: Math.max(6, size * 0.13) },
          ]}
        >
          RENT
        </Text>
        <Text
          style={[
            styles.emblemSub,
            { color: colors.foreground, fontSize: Math.max(6, size * 0.13) },
          ]}
        >
          {' '}
          CAR
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  logoContainer: {
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  emblem: {
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 2,
  },
  emblemTop: {
    fontFamily: 'Inter_700Bold',
    letterSpacing: 0.8,
    lineHeight: 13,
  },
  emblemRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  emblemSub: {
    fontFamily: 'Inter_600SemiBold',
    letterSpacing: 0.4,
  },
});
