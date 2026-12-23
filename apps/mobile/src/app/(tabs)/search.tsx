import { useCallback, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, useWindowDimensions, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { CloseCircle, SearchNormal1 } from 'iconsax-react-nativejs';
import { useCategories, useProducts, useTrending } from '../../api/queries';
import { Chip, PillButton } from '../../components/button';
import { FadeIn, Skeleton } from '../../components/motion';
import { ProductTile } from '../../components/product-tile';
import { EmptyState } from '../../components/states';
import { Label, Title } from '../../components/text';
import { TextField } from '../../components/text-field';
import { SEARCH_DEBOUNCE_MS, SEARCH_RESULT_PAGE_SIZE } from '../../content/constants';
import { useT } from '../../lib/i18n';
import { forgetSearches, readRecent, rememberSearch } from '../../lib/recent-searches';
import { isSearchable, matchCategories, normalizeSearchTerm } from '../../lib/search';
import { useDebouncedValue } from '../../lib/use-debounced-value';
import { colors, radius, size, spacing } from '../../theme';

const GAP = spacing[3];

export default function SearchScreen() {
  const t = useT('search');
  const router = useRouter();
  const { width } = useWindowDimensions();
  const input = useRef<TextInput>(null);
  const [text, setText] = useState('');
  const [recent, setRecent] = useState<readonly string[]>(() => readRecent());
  const trending = useTrending();
  const { categories } = useCategories();

  useFocusEffect(
    useCallback(() => {
      const timer = setTimeout(() => input.current?.focus(), 50);
      return () => clearTimeout(timer);
    }, []),
  );

  const [submitted, setSubmitted] = useState<string | null>(null);
  const debounced = useDebouncedValue(normalizeSearchTerm(text), SEARCH_DEBOUNCE_MS);
  const term = submitted ?? debounced;

  const active = isSearchable(term);
  const query = useMemo(() => ({ q: term, size: SEARCH_RESULT_PAGE_SIZE }), [term]);
  const { products, isLoading, hasNextPage, isFetchingNextPage, fetchNextPage } = useProducts(query, active);

  const matchingCategories = useMemo(() => matchCategories(categories, term), [categories, term]);

  const tileWidth = Math.floor((width - spacing[4] * 2 - GAP) / 2);

  const changeText = (value: string) => {
    setText(value);
    setSubmitted(null);
  };

  const submit = (value: string) => {
    const clean = normalizeSearchTerm(value);
    setText(clean);
    setSubmitted(clean);
    if (isSearchable(clean)) setRecent(rememberSearch(clean));
  };

  const rememberTerm = () => {
    if (active) setRecent(rememberSearch(term));
  };

  const clearRecent = () => {
    forgetSearches();
    setRecent([]);
  };

  return (
    <ScrollView
      style={styles.screen}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      contentContainerStyle={styles.content}
    >
      <View>
        <TextField
          ref={input}
          value={text}
          onChangeText={changeText}
          placeholder={t('placeholder')}
          returnKeyType="search"
          onSubmitEditing={() => submit(text)}
          style={styles.field}
        />
        <View style={styles.fieldIcon} pointerEvents="box-none">
          {text === '' ? (
            <SearchNormal1 size={size.iconMd} color={colors.stone} variant="Linear" />
          ) : (
            <Pressable accessibilityRole="button" accessibilityLabel={t('clear')} onPress={() => changeText('')}>
              <CloseCircle size={size.iconMd} color={colors.stone} variant="Bold" />
            </Pressable>
          )}
        </View>
      </View>

      {active ? (
        <View style={styles.results}>
          {matchingCategories.length > 0 ? (
            <View style={styles.group}>
              <Title>{t('categories')}</Title>
              <View style={styles.chips}>
                {matchingCategories.map((category) => (
                  <Chip
                    key={category.id}
                    label={category.name}
                    onPress={() => {
                      rememberTerm();
                      router.navigate({ pathname: '/shop', params: { pet: category.petType ?? 'ALL' } });
                    }}
                  />
                ))}
              </View>
            </View>
          ) : null}
          <View style={styles.group}>
            <Title>{t('products')}</Title>
            {isLoading ? (
              <View style={styles.grid}>
                {[0, 1].map((index) => (
                  <Skeleton key={index} width={tileWidth} height={tileWidth / 0.8} radius={radius.xl} />
                ))}
              </View>
            ) : products.length === 0 ? (
              <EmptyState title={t('noResults')} detail={t('noResultsDetail')} />
            ) : (
              <View style={styles.group}>
                <FadeIn style={styles.grid}>
                  {products.map((product) => (
                    <ProductTile
                      key={product.id}
                      product={product}
                      width={tileWidth}
                      variant="grid"
                      onOpen={rememberTerm}
                    />
                  ))}
                </FadeIn>
                {hasNextPage ? (
                  <PillButton
                    label={t('showMore')}
                    variant="outline"
                    busy={isFetchingNextPage}
                    onPress={() => {
                      if (!isFetchingNextPage) fetchNextPage();
                    }}
                  />
                ) : null}
              </View>
            )}
          </View>
        </View>
      ) : (
        <View style={styles.results}>
          {recent.length > 0 ? (
            <View style={styles.group}>
              <View style={styles.rowBetween}>
                <Title>{t('recent')}</Title>
                <Pressable accessibilityRole="button" onPress={clearRecent}>
                  <Label tone="muted">{t('clear')}</Label>
                </Pressable>
              </View>
              <View style={styles.chips}>
                {recent.map((entry) => (
                  <Chip key={entry} tone="soft" label={entry} onPress={() => submit(entry)} />
                ))}
              </View>
            </View>
          ) : null}
          <View style={styles.group}>
            <Title>{t('trending')}</Title>
            <View style={styles.chips}>
              {trending.map((entry) => (
                <Chip key={entry} label={entry} onPress={() => submit(entry)} />
              ))}
            </View>
          </View>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.white },
  content: { padding: spacing[4], gap: spacing[6] },
  field: { paddingRight: spacing[12] },
  fieldIcon: { position: 'absolute', right: spacing[4], top: 0, bottom: 0, justifyContent: 'center' },
  results: { gap: spacing[6] },
  group: { gap: spacing[3] },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing[2] },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: GAP },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
});
