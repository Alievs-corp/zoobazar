import { ScrollView, StyleSheet, View } from 'react-native';
import type { BrandRef } from '../api/types';
import {
  EMPTY_FILTERS,
  PRICE_BANDS,
  type PriceBand,
  type PriceBandId,
  type ShopFilters,
} from '../lib/catalog-filters';
import { useT, type Translate } from '../lib/i18n';
import { formatMoney } from '../lib/money';
import { spacing } from '../theme';
import { Chip, PillButton } from './button';
import { Sheet } from './motion';
import { Label, Title } from './text';

export function priceBandLabel(t: Translate, band: PriceBand): string {
  if (band.min === undefined && band.max !== undefined) return t('priceUnder', { max: formatMoney(band.max) });
  if (band.min !== undefined && band.max === undefined) return t('priceOver', { min: formatMoney(band.min) });
  return t('priceBetween', { min: formatMoney(band.min ?? '0'), max: formatMoney(band.max ?? '0') });
}

export interface ShopFilterSheetProps {
  readonly visible: boolean;
  readonly filters: ShopFilters;
  readonly brands: readonly BrandRef[];
  readonly onChange: (next: ShopFilters) => void;
  readonly onClose: () => void;
}

export function ShopFilterSheet({ visible, filters, brands, onChange, onClose }: ShopFilterSheetProps) {
  const t = useT('shop');
  const common = useT('common');

  const toggleBrand = (slug: string) => onChange({ ...filters, brand: filters.brand === slug ? null : slug });
  const toggleBand = (id: PriceBandId) => onChange({ ...filters, priceBand: filters.priceBand === id ? null : id });

  return (
    <Sheet visible={visible} onClose={onClose} closeLabel={common('close')}>
      <ScrollView contentContainerStyle={styles.body}>
        <Title>{t('filters')}</Title>
        {brands.length > 0 ? (
          <View style={styles.group}>
            <Label>{t('brand')}</Label>
            <View style={styles.chips}>
              {brands.map((brand) => (
                <Chip
                  key={brand.slug}
                  label={brand.name}
                  selected={filters.brand === brand.slug}
                  onPress={() => toggleBrand(brand.slug)}
                />
              ))}
            </View>
          </View>
        ) : null}
        <View style={styles.group}>
          <Label>{t('price')}</Label>
          <View style={styles.chips}>
            {PRICE_BANDS.map((band) => (
              <Chip
                key={band.id}
                label={priceBandLabel(t, band)}
                selected={filters.priceBand === band.id}
                onPress={() => toggleBand(band.id)}
              />
            ))}
          </View>
        </View>
        <View style={styles.chips}>
          <Chip
            label={t('inStock')}
            selected={filters.inStock}
            onPress={() => onChange({ ...filters, inStock: !filters.inStock })}
          />
        </View>
        <PillButton label={t('showResults')} onPress={onClose} />
        <PillButton label={t('clearFilters')} variant="outline" onPress={() => onChange(EMPTY_FILTERS)} />
      </ScrollView>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  body: { padding: spacing[4], gap: spacing[5] },
  group: { gap: spacing[2] },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing[2] },
});
