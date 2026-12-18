import { FlatList, StyleSheet, useWindowDimensions, View } from 'react-native';
import type { Shelf } from '../../api/types';
import { spacing } from '../../theme';
import { FadeUp } from '../motion';
import { ProductTile } from '../product-tile';
import { Title } from '../text';

const TILE_SHARE = 0.74;

export function NewStuff({ shelf }: { readonly shelf: Shelf }) {
  const { width } = useWindowDimensions();
  const tileWidth = Math.round(width * TILE_SHARE);

  return (
    <View style={styles.section}>
      <FadeUp>
        <Title style={styles.title}>{shelf.title}</Title>
      </FadeUp>
      <FlatList
        data={shelf.products}
        keyExtractor={(product) => product.id}
        horizontal
        showsHorizontalScrollIndicator={false}
        snapToInterval={tileWidth + spacing[3]}
        decelerationRate="fast"
        contentContainerStyle={styles.list}
        ItemSeparatorComponent={() => <View style={styles.gap} />}
        renderItem={({ item }) => <ProductTile product={item} width={tileWidth} variant="shelf" />}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  section: { paddingTop: spacing[8], gap: spacing[6] },
  title: { textAlign: 'center' },
  list: { paddingHorizontal: spacing[4] },
  gap: { width: spacing[3] },
});
