import { Image } from 'expo-image';
import React from 'react';
import { StyleSheet, View } from 'react-native';

interface AppLogoProps {
  size?: number;
  borderRadius?: number;
}

export function AppLogo({ size = 40, borderRadius = 12 }: AppLogoProps) {
  return (
    <View
      style={[
        styles.container,
        {
          width: size,
          height: size,
          borderRadius,
        },
      ]}
    >
      <Image
        source={require('@/assets/images/logo.png')}
        style={{ width: size - 2, height: size - 2, borderRadius: Math.max(0, borderRadius - 1) }}
        contentFit="contain"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#D1FAE5',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
});
