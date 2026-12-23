import { StyleSheet, View } from 'react-native';
import { useOnline } from '../lib/connectivity';
import { useT } from '../lib/i18n';
import { colors, spacing } from '../theme';
import { OfflineNotice } from './states';

export function OfflineBanner() {
  const online = useOnline();
  const t = useT('common');
  return (
    <View accessibilityLiveRegion="polite">
      {online ? null : (
        <View style={styles.banner}>
          <OfflineNotice detail={t('offline')} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  banner: { paddingHorizontal: spacing[4], paddingVertical: spacing[2], backgroundColor: colors.white },
});
