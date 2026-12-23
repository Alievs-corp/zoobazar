import { StyleSheet, View } from 'react-native';
import type { HomeContent } from '../../api/types';
import { colors, radius, spacing } from '../../theme';
import { Band } from '../band';
import { ImageBackdrop } from '../image-backdrop';
import { FadeUp } from '../motion';
import { Body, DisplayLg, Label } from '../text';

const PHOTO_SIZE = 200;

const CHIP_STYLES: readonly { readonly background: string; readonly text: string; readonly shift: number }[] = [
  { background: colors.purple500, text: colors.white, shift: -spacing[6] },
  { background: colors.pink600, text: colors.white, shift: spacing[4] },
  { background: colors.orange600, text: colors.white, shift: -spacing[2] },
  { background: colors.sky300, text: colors.ink, shift: spacing[6] },
];

export function TrustBand({ trust }: { readonly trust: HomeContent['trust'] }) {
  return (
    <Band color={colors.charcoal}>
      <FadeUp>
        <DisplayLg tone="white" style={styles.centred}>
          {trust.headline}
        </DisplayLg>
      </FadeUp>
      <Body tone="onDarkMuted" style={styles.body}>
        {trust.body}
      </Body>
      <ImageBackdrop backdrop="ink" imageUrl={trust.imageUrl} style={styles.photo} />
      <View style={styles.chips}>
        {trust.nutrients.map((nutrient, index) => {
          const look = CHIP_STYLES[index % CHIP_STYLES.length] ?? CHIP_STYLES[0];
          return (
            <FadeUp key={nutrient.id} index={index} style={{ transform: [{ translateX: look?.shift ?? 0 }] }}>
              <View style={[styles.chip, { backgroundColor: look?.background }]}>
                <Label style={{ color: look?.text }}>{nutrient.label}</Label>
              </View>
            </FadeUp>
          );
        })}
      </View>
    </Band>
  );
}

const styles = StyleSheet.create({
  centred: { textAlign: 'center' },
  body: { textAlign: 'center', marginTop: spacing[3] },
  photo: {
    width: PHOTO_SIZE,
    height: PHOTO_SIZE,
    borderRadius: radius.full,
    alignSelf: 'center',
    marginVertical: spacing[6],
  },
  chips: { alignItems: 'center', gap: spacing[3] },
  chip: { height: 40, borderRadius: radius.full, paddingHorizontal: spacing[6], justifyContent: 'center' },
});
