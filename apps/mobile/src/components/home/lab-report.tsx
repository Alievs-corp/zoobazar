import { StyleSheet, View } from 'react-native';
import type { HomeContent } from '../../api/types';
import { openLink } from '../../lib/links';
import { colors, radius, spacing } from '../../theme';
import { Band } from '../band';
import { PillButton } from '../button';
import { FadeUp } from '../motion';
import { Body, DisplayLg } from '../text';

const QR_PATTERN: readonly string[] = [
  '1110101',
  '1010011',
  '1110110',
  '0001001',
  '1101011',
  '0110100',
  '1011101',
];

const CELL = 18;

function QrPlaceholder() {
  return (
    <View style={styles.qr} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {QR_PATTERN.map((row, rowIndex) => (
        <View key={rowIndex} style={styles.qrRow}>
          {row.split('').map((cell, cellIndex) => (
            <View key={cellIndex} style={[styles.cell, cell === '1' ? styles.filled : null]} />
          ))}
        </View>
      ))}
    </View>
  );
}

export function LabReport({ report }: { readonly report: HomeContent['labReport'] }) {
  return (
    <Band color={colors.orange500}>
      <FadeUp>
        <DisplayLg tone="white" style={styles.centred}>
          {report.headline}
        </DisplayLg>
      </FadeUp>
      <Body tone="white" style={styles.body}>
        {report.body}
      </Body>
      <View style={styles.card}>
        <QrPlaceholder />
        <PillButton
          label={report.ctaLabel}
          variant="orange"
          onPress={() => void openLink(report.url)}
          style={styles.cta}
        />
      </View>
    </Band>
  );
}

const styles = StyleSheet.create({
  centred: { textAlign: 'center' },
  body: { textAlign: 'center', marginTop: spacing[3] },
  card: {
    marginTop: spacing[6],
    backgroundColor: colors.black,
    borderRadius: radius.xl,
    padding: spacing[6],
    gap: spacing[6],
    alignItems: 'center',
  },
  qr: { backgroundColor: colors.white, padding: spacing[3], borderRadius: radius.md },
  qrRow: { flexDirection: 'row' },
  cell: { width: CELL, height: CELL },
  filled: { backgroundColor: colors.black },
  cta: { alignSelf: 'stretch' },
});
