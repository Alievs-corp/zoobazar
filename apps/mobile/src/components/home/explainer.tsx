import { StyleSheet, View } from 'react-native';
import { ArrowDown, Health, Trash } from 'iconsax-react-nativejs';
import type { HomeContent } from '../../api/types';
import { colors, radius, size, spacing } from '../../theme';
import { Band } from '../band';
import { ImageBackdrop } from '../image-backdrop';
import { FadeUp, Wobble } from '../motion';
import { DisplaySm, DisplayXl, Label, ScriptLg } from '../text';

const ICON_SIZE = 72;
const BUBBLE_TILTS: readonly number[] = [-4, 3];

function Stamp({ label, tilt }: { readonly label: string; readonly tilt: number }) {
  return (
    <View style={[styles.stamp, { transform: [{ rotate: `${tilt}deg` }] }]}>
      <DisplaySm tone="white" style={styles.stampText}>
        {label}
      </DisplaySm>
    </View>
  );
}

export function Explainer({ explainer }: { readonly explainer: HomeContent['explainer'] }) {
  const { equation } = explainer;
  return (
    <>
      <Band color={colors.white}>
        <FadeUp>
          <View style={styles.titleRow}>
            <DisplayXl style={styles.titleA}>{explainer.titleA}</DisplayXl>
            <DisplayXl tone="sky">{explainer.titleB}</DisplayXl>
            <DisplayXl>?</DisplayXl>
          </View>
        </FadeUp>
        <View style={styles.bubbles}>
          {explainer.bubbles.map((bubble, index) => (
            <FadeUp key={bubble.id} index={index + 1} style={styles.bubbleCell}>
              <Wobble baseDeg={BUBBLE_TILTS[index % BUBBLE_TILTS.length] ?? 0}>
                <View style={styles.bubble}>
                  <DisplaySm style={styles.bubbleTitle}>{bubble.title}</DisplaySm>
                  <View style={styles.bubbleStamp}>
                    <Label tone="white" style={styles.stampBody}>
                      {bubble.stamp}
                    </Label>
                  </View>
                </View>
              </Wobble>
            </FadeUp>
          ))}
        </View>
      </Band>
      <Band color={colors.cream}>
        <View style={styles.equation}>
          <FadeUp index={0} style={styles.term}>
            <Trash size={ICON_SIZE} color={colors.ink} variant="Bold" />
            <Stamp label={equation.junk} tilt={-2} />
          </FadeUp>
          <DisplayXl style={styles.operator}>+</DisplayXl>
          <FadeUp index={1} style={styles.term}>
            <Health size={ICON_SIZE} color={colors.ink} variant="Bold" />
            <Stamp label={equation.vitamins} tilt={2} />
          </FadeUp>
        </View>
        <DisplayXl style={styles.operatorCentre}>=</DisplayXl>
        <FadeUp index={2} style={styles.result}>
          <DisplayXl>{equation.still}</DisplayXl>
          <View style={styles.resultStamp}>
            <Stamp label={equation.result} tilt={-3} />
          </View>
        </FadeUp>
        <View style={styles.script}>
          <Wobble baseDeg={-3}>
            <ScriptLg tone="ink">{explainer.script}</ScriptLg>
          </Wobble>
          <ArrowDown size={size.iconLg} color={colors.ink} variant="Linear" />
        </View>
        <ImageBackdrop backdrop="cream" imageUrl={explainer.imageUrl} contentFit="contain" style={styles.image} />
      </Band>
    </>
  );
}

const styles = StyleSheet.create({
  titleRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: spacing[2], transform: [{ rotate: '-3deg' }] },
  titleA: { color: colors.ink },
  bubbles: { flexDirection: 'row', gap: spacing[3], marginTop: spacing[8] },
  bubbleCell: { flex: 1 },
  bubble: {
    borderWidth: 3,
    borderColor: colors.ink,
    borderRadius: radius.xl,
    padding: spacing[3],
    gap: spacing[2],
    backgroundColor: colors.white,
  },
  bubbleTitle: { textAlign: 'center' },
  bubbleStamp: { backgroundColor: colors.orange600, padding: spacing[2], transform: [{ rotate: '-3deg' }] },
  stampBody: { textAlign: 'center' },
  equation: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing[3] },
  term: { alignItems: 'center', gap: spacing[2] },
  operator: { marginBottom: spacing[8] },
  operatorCentre: { textAlign: 'center' },
  result: { alignItems: 'center' },
  resultStamp: { marginTop: -spacing[4] },
  stamp: { backgroundColor: colors.orange500, paddingVertical: spacing[1], paddingHorizontal: spacing[3] },
  stampText: { textAlign: 'center' },
  script: { alignItems: 'center', marginTop: spacing[6] },
  image: { height: 200, marginTop: spacing[4] },
});
