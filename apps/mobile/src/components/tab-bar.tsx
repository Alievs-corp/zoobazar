import type { ComponentProps, ComponentType } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { Tabs } from 'expo-router';
import { Bag2, Category, Home2, Menu, Repeat, SearchNormal1 } from 'iconsax-react-nativejs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useT } from '../lib/i18n';
import { useCartCount } from '../store/cart';
import { useMenuSheet } from '../store/menu-sheet';
import { colors, size, spacing, typography, type TabKey } from '../theme';
import { CartBadge } from './cart-badge';
import { useFlyToCart } from './motion';
import { PulseOnActive } from './motion/pulse';

type TabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

interface IconProps {
  readonly size?: number;
  readonly color?: string;
  readonly variant?: 'Linear' | 'Bold';
}

const ICONS: Readonly<Record<TabKey, ComponentType<IconProps>>> = {
  home: Home2,
  menu: Menu,
  search: SearchNormal1,
  shop: Category,
  cart: Bag2,
  reorder: Repeat,
};

const ROUTE_TO_KEY: Readonly<Record<string, TabKey>> = {
  index: 'home',
  menu: 'menu',
  search: 'search',
  shop: 'shop',
  cart: 'cart',
  reorder: 'reorder',
};

export function AppTabBar({ state, navigation }: TabBarProps) {
  const t = useT('tabs');
  const insets = useSafeAreaInsets();
  const count = useCartCount();
  const showMenu = useMenuSheet((store) => store.show);
  const { targetRef } = useFlyToCart();

  return (
    <View style={[styles.bar, { height: size.tabBarHeight + insets.bottom, paddingBottom: insets.bottom }]}>
      {state.routes.map((route, index) => {
        const key = ROUTE_TO_KEY[route.name];
        if (key === undefined) return null;
        const focused = state.index === index;
        const Icon = ICONS[key];
        const label = t(key);

        const onPress = () => {
          if (key === 'menu') {
            showMenu();
            return;
          }
          const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
          if (!focused && !event.defaultPrevented) navigation.navigate(route.name, route.params);
        };

        const icon = (
          <PulseOnActive active={focused}>
            <Icon size={size.iconMd} color={focused ? colors.ink : colors.stone} variant={focused ? 'Bold' : 'Linear'} />
          </PulseOnActive>
        );

        return (
          <Pressable
            key={route.key}
            accessibilityRole="tab"
            accessibilityLabel={label}
            accessibilityState={{ selected: focused }}
            onPress={onPress}
            style={styles.tab}
          >
            {key === 'cart' ? (
              <View ref={targetRef} collapsable={false}>
                {icon}
                <CartBadge count={count} />
              </View>
            ) : (
              icon
            )}
            <Text style={[focused ? typography.tabActive : typography.tab, { color: focused ? colors.ink : colors.stone }]}>
              {label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing[2],
  },
  tab: { flex: 1, alignItems: 'center', gap: spacing[1] },
});
