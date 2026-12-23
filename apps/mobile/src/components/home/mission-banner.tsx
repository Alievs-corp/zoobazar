import { StyleSheet, View } from 'react-native';
import type { HomeContent } from '../../api/types';
import { colors, spacing } from '../../theme';
import { Band } from '../band';
import { ImageBackdrop } from '../image-backdrop';
import { FadeUp, Wobble } from '../motion';
import { DisplayLg, DisplaySm, Script } from '../text';

const IMAGE_SHARE = 0.42;

export function MissionBanner({ mission }: { readonly mission: HomeContent['mission'] }) {
  return (
    <Band color={colors.orange500} padded={false} style={styles.band}>
      <ImageBackdrop backdrop="orange" imageUrl={mission.imageUrl} style={styles.image} />
      <View style={styles.copy}>
        <Wobble baseDeg={-6} style={styles.script}>
          <Script tone="yellow">{mission.script}</Script>
        </Wobble>
        <FadeUp index={0}>
          <DisplaySm tone="white">{mission.headline}</DisplaySm>
        </FadeUp>
        <FadeUp index={1}>
          <DisplayLg tone="yellow">{mission.accent}</DisplayLg>
        </FadeUp>
        <FadeUp index={2}>
          <DisplaySm tone="white">{mission.sub}</DisplaySm>
        </FadeUp>
      </View>
    </Band>
  );
}

const styles = StyleSheet.create({
  band: { flexDirection: 'row', minHeight: 230, marginTop: spacing[10] },
  image: { width: `${IMAGE_SHARE * 100}%`, alignSelf: 'stretch' },
  copy: { flex: 1, justifyContent: 'center', paddingHorizontal: spacing[4], paddingVertical: spacing[6] },
  script: { alignSelf: 'flex-start', marginBottom: -spacing[1] },
});
