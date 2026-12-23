import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { Image } from 'expo-image';
import { backdropColors, type BackdropKey } from '../theme';

export interface ImageBackdropProps {
  readonly backdrop: BackdropKey;
  readonly imageUrl?: string | null;
  readonly contentFit?: 'cover' | 'contain';
  readonly style?: StyleProp<ViewStyle>;
  readonly children?: ReactNode;
}

export function ImageBackdrop({ backdrop, imageUrl, contentFit = 'cover', style, children }: ImageBackdropProps) {
  return (
    <View style={[styles.base, { backgroundColor: backdropColors[backdrop] }, style]}>
      {imageUrl ? (
        <Image source={{ uri: imageUrl }} contentFit={contentFit} transition={200} style={StyleSheet.absoluteFill} />
      ) : null}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  base: { overflow: 'hidden' },
});
