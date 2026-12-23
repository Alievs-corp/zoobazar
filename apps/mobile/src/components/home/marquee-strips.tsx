import { StyleSheet, View } from 'react-native';
import { colors, fonts, spacing } from '../../theme';
import { Marquee } from '../motion';

const STRIP_HEIGHT = 120;
const OVERHANG = -spacing[6];

const textStyle = {
  fontFamily: fonts.bodySemibold,
  fontSize: 12,
  lineHeight: 16,
  letterSpacing: 1,
  textTransform: 'uppercase',
  color: colors.white,
} as const;

export function MarqueeStrips({ dark, blue }: { readonly dark: readonly string[]; readonly blue: readonly string[] }) {
  return (
    <View style={styles.wrap}>
      <View style={[styles.band, styles.blue]}>
        <Marquee items={blue} textStyle={textStyle} dotColor={colors.white} reverse />
      </View>
      <View style={[styles.band, styles.dark]}>
        <Marquee items={dark} textStyle={textStyle} dotColor={colors.yellow400} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { height: STRIP_HEIGHT, overflow: 'hidden', marginTop: spacing[6] },
  band: { position: 'absolute', left: OVERHANG, right: OVERHANG, paddingVertical: spacing[3] },
  dark: { top: spacing[8], backgroundColor: colors.black, transform: [{ rotate: '-3deg' }] },
  blue: { top: spacing[12], backgroundColor: colors.sky500, transform: [{ rotate: '2deg' }] },
});
