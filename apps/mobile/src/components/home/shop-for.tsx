import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import type { ShopForCard } from '../../api/types';
import { useT } from '../../lib/i18n';
import { colors, radius, shadow, spacing } from '../../theme';
import { ImageBackdrop } from '../image-backdrop';
import { FadeUp, PressableScale, Wobble } from '../motion';
import { DisplayXl, DisplaySm } from '../text';

const CARD_ASPECT = 0.8;

function Card({ card, index }: { readonly card: ShopForCard; readonly index: number }) {
  const t = useT();
  const router = useRouter();
  const tabColor = card.petType === 'CAT' ? colors.yellow400 : colors.orange500;

  return (
    <FadeUp index={index} style={styles.cell}>
      <PressableScale
        accessibilityRole="button"
        accessibilityLabel={card.label}
        haptic
        onPress={() => router.navigate({ pathname: '/shop', params: { pet: card.petType } })}
        style={styles.card}
      >
        <ImageBackdrop backdrop="cream" imageUrl={card.imageUrl} style={styles.image}>
          <DisplayXl style={styles.ghost} numberOfLines={1} adjustsFontSizeToFit>
            {t(`shop.pet.${card.petType}`)}
          </DisplayXl>
        </ImageBackdrop>
        <View style={styles.tabWrap}>
          <Wobble baseDeg={-2}>
            <View style={[styles.tab, { backgroundColor: tabColor }]}>
              <DisplaySm numberOfLines={2} style={styles.tabText}>
                {card.label}
              </DisplaySm>
            </View>
          </Wobble>
        </View>
      </PressableScale>
    </FadeUp>
  );
}

export function ShopFor({ cards }: { readonly cards: readonly ShopForCard[] }) {
  return (
    <View style={styles.row}>
      {cards.map((card, index) => (
        <Card key={card.id} card={card} index={index} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing[3], paddingHorizontal: spacing[4], paddingTop: spacing[4] },
  cell: { flex: 1 },
  card: {
    aspectRatio: CARD_ASPECT,
    borderRadius: radius.xl,
    backgroundColor: colors.white,
    overflow: 'hidden',
    ...shadow.card,
  },
  image: { ...StyleSheet.absoluteFill, justifyContent: 'center', alignItems: 'center' },
  ghost: { color: colors.creamDeep, opacity: 0.9 },
  tabWrap: { position: 'absolute', left: spacing[3], right: spacing[3], bottom: spacing[4] },
  tab: { paddingVertical: spacing[2], paddingHorizontal: spacing[3], alignItems: 'center' },
  tabText: { textAlign: 'center' },
});
