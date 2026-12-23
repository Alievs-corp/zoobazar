import { StyleSheet, View } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { PillButton } from '../components/button';
import { EmptyState } from '../components/states';
import { useT } from '../lib/i18n';
import { colors } from '../theme';

export default function NotFoundScreen() {
  const t = useT('notFound');
  const router = useRouter();
  return (
    <View style={styles.screen}>
      <Stack.Screen options={{ title: t('title') }} />
      <EmptyState
        title={t('title')}
        detail={t('detail')}
        action={<PillButton label={t('home')} onPress={() => router.replace('/')} />}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.white },
});
