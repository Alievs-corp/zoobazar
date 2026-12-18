import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, useWindowDimensions, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { CloseCircle, SearchNormal1 } from 'iconsax-react-nativejs';
import { useCategories, useProducts, useTrending } from '../../api/queries';
import { Chip } from '../../components/button';
import { FadeIn, Skeleton } from '../../components/motion';
import { ProductTile } from '../../components/product-tile';
import { EmptyState } from '../../components/states';
import { Label, Title } from '../../components/text';
import { TextField } from '../../components/text-field';
import { SEARCH_MIN_LENGTH } from '../../content/constants';
import { useT } from '../../lib/i18n';
import { forgetSearches, readRecent, rememberSearch } from '../../lib/recent-searches';
import { colors, radius, size, spacing } from '../../theme';

const DEBOUNCE_MS = 250;
const GAP = spacing[3];

export default function SearchScreen() {
  const t = useT('search');
  const router = useRouter();
  const { width } = useWindowDimensions();
  const input = useRef<TextInput>(null);
  const [text, setText] = useState('');
  const [term, setTerm] = useState('');
  const [recent, setRecent] = useState<readonly string[]>(() => readRecent());
  const trending = useTrending();
  const { categories } = useCategories();

  useFocusEffect(
    useCallback(() => {
      const timer = setTimeout(() => input.current?.focus(), 50);
      return () => clearTimeout(timer);
    }, []),
  );

  useEffect(() => {
    const timer = setTimeout(() => setTerm(text.trim()), DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [text]);

  const active = term.length >= SEARCH_MIN_LENGTH;
  const query = useMemo(() => ({ q: term }), [term]);
  const { products, isLoading } = useProducts(query, active);

  const matchingCategories = useMemo(
    () => (active ? categories.filter((category) => category.name.toLowerCase().includes(term.toLowerCase())) : []),
    [active, categories, term],
  );

  const tileWidth = Math.floor((width - spacing[4] * 2 - GAP) / 2);

  const submit = (value: string) => {
    setText(value);
    setTerm(value.trim());
    setRecent(rememberSearch(value));
  };

  const clearRecent = () => {
    forgetSearches();
    setRecent([]);
  };

  return (
    <ScrollView style={styles.screen} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
      <View>
        <TextField
          ref={input}
          value={text}
          onChangeText={setText}
          placeholder={t('placeholder')}
          returnKeyType="search"
          onSubmitEditing={() => submit(text)}
          style={styles.field}
        />
        <View style={styles.fieldIcon} pointerEvents="box-none">
          {text === '' ? (
            <SearchNormal1 size={size.iconMd} color={colors.stone} variant="Linear" />
          ) : (
            <Pressable accessibilityRole="button" accessibilityLabel={t('clear')} onPress={() => setText('')}>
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
                    onPress={() => router.navigate({ pathname: '/shop', params: { pet: category.petType ?? 'ALL' } })}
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
              <FadeIn style={styles.grid}>
                {products.map((product) => (
                  <ProductTile key={product.id} product={product} width={tileWidth} variant="grid" />
                ))}
              </FadeIn>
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
