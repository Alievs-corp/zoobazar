import { StyleSheet, View } from 'react-native';
import { colors, radius, spacing } from '../theme';
import { Label } from './text';

export function PriceBadge({ label }: { readonly label: string }) {
  return (
    <View style={styles.badge}>
      <Label tone="white" numberOfLines={1}>
        {label}
      </Label>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    minHeight: 24,
    paddingHorizontal: spacing[3],
    justifyContent: 'center',
    borderRadius: radius.full,
    backgroundColor: colors.orange500,
  },
});
