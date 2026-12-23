import { StyleSheet, Text, View } from 'react-native';
import { colors, fonts, radius } from '../theme';
import { BounceOnChange } from './motion';

const MAX_SHOWN = 99;

export function CartBadge({ count }: { readonly count: number }) {
  if (count <= 0) return null;
  return (
    <BounceOnChange trigger={count} style={styles.anchor}>
      <View style={styles.badge}>
        <Text style={styles.text}>{count > MAX_SHOWN ? `${MAX_SHOWN}+` : String(count)}</Text>
      </View>
    </BounceOnChange>
  );
}

const styles = StyleSheet.create({
  anchor: { position: 'absolute', top: -6, right: -10 },
  badge: {
    minWidth: 18,
    height: 18,
    paddingHorizontal: 4,
    borderRadius: radius.full,
    backgroundColor: colors.orange500,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { fontFamily: fonts.bodyBold, fontSize: 11, lineHeight: 14, color: colors.white },
});
