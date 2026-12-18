import { useEffect, useRef, useState } from 'react';
import { FlatList, StyleSheet, useWindowDimensions, View, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';
import { useRouter } from 'expo-router';
import type { HeroSlide } from '../../api/types';
import { HERO_ADVANCE_MS } from '../../content/constants';
import { useT } from '../../lib/i18n';
import { colors, radius, spacing } from '../../theme';
import { PillButton } from '../button';
import { ImageBackdrop } from '../image-backdrop';
import { FadeUp, useReducedMotion } from '../motion';
import { DisplaySm, Display } from '../text';

const HERO_ASPECT = 2.2;
const IMAGE_SHARE = 0.5;
const STAGGER_MS = 80;

function Slide({ slide, width, height }: { readonly slide: HeroSlide; readonly width: number; readonly height: number }) {
  const t = useT('home');
  const router = useRouter();

  const open = () => {
    if (slide.targetSlug !== null) {
      router.push({ pathname: '/product/[slug]', params: { slug: slide.targetSlug } });
      return;
    }
    router.navigate('/shop');
  };

  return (
    <View style={[styles.slide, { width, height }]}>
      <ImageBackdrop
        backdrop="orange"
        imageUrl={slide.imageUrl}
        contentFit="cover"
        style={[styles.image, { width: width * IMAGE_SHARE }]}
      />
      <View style={styles.copy}>
        <FadeUp index={0} step={STAGGER_MS}>
          <DisplaySm tone="yellow" style={styles.right}>
            {slide.eyebrow}
          </DisplaySm>
        </FadeUp>
        <FadeUp index={1} step={STAGGER_MS}>
          <DisplaySm tone="white" style={styles.right}>
            {slide.headline}
          </DisplaySm>
        </FadeUp>
        <FadeUp index={2} step={STAGGER_MS}>
          <Display tone="yellow" style={styles.right}>
            {slide.accent}
          </Display>
        </FadeUp>
        <FadeUp index={3} step={STAGGER_MS} style={styles.cta}>
          <PillButton label={t('shopNow')} arrow onPress={open} style={styles.button} />
        </FadeUp>
      </View>
    </View>
  );
}

export function HeroCarousel({ slides }: { readonly slides: readonly HeroSlide[] }) {
  const { width } = useWindowDimensions();
  const t = useT('home');
  const reduced = useReducedMotion();
  const listRef = useRef<FlatList<HeroSlide>>(null);
  const [index, setIndex] = useState(0);
  const height = Math.round(width / HERO_ASPECT);
  const count = slides.length;

  useEffect(() => {
    if (reduced || count < 2) return;
    const timer = setTimeout(() => setIndex((current) => (current + 1) % count), HERO_ADVANCE_MS);
    return () => clearTimeout(timer);
  }, [index, reduced, count]);

  useEffect(() => {
    listRef.current?.scrollToOffset({ offset: index * width, animated: !reduced });
  }, [index, width, reduced]);

  const settle = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    setIndex(Math.round(event.nativeEvent.contentOffset.x / width));
  };

  return (
    <View style={{ height }}>
      <FlatList
        ref={listRef}
        data={slides}
        keyExtractor={(slide) => slide.id}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={settle}
        getItemLayout={(_, position) => ({ length: width, offset: width * position, index: position })}
        renderItem={({ item }) => <Slide slide={item} width={width} height={height} />}
      />
      <View style={styles.dots} accessibilityLabel={t('heroSlide', { index: index + 1, total: count })}>
        {slides.map((slide, position) => (
          <View key={slide.id} style={[styles.dot, position === index ? styles.dotActive : null]} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  slide: { backgroundColor: colors.orange500, flexDirection: 'row' },
  image: { height: '100%' },
  copy: { flex: 1, justifyContent: 'center', alignItems: 'flex-end', paddingRight: spacing[4], gap: 2 },
  right: { textAlign: 'right' },
  cta: { marginTop: spacing[2] },
  button: { height: 40, paddingHorizontal: spacing[4] },
  dots: { position: 'absolute', left: spacing[4], bottom: spacing[4], flexDirection: 'row', gap: spacing[2], alignItems: 'center' },
  dot: { width: 6, height: 6, borderRadius: radius.full, backgroundColor: colors.white, opacity: 0.6 },
  dotActive: { width: 10, height: 10, opacity: 1 },
});
