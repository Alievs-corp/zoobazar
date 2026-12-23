import { Tabs } from 'expo-router';
import { AppTabBar } from '../../components/tab-bar';
import { ShellHeader } from '../../components/shell-header';
import { colors } from '../../theme';

export default function TabsLayout() {
  return (
    <Tabs
      tabBar={(props) => <AppTabBar {...props} />}
      screenOptions={{
        header: () => <ShellHeader />,
        sceneStyle: { backgroundColor: colors.white },
        animation: 'fade',
      }}
    >
      <Tabs.Screen name="index" />
      <Tabs.Screen name="menu" />
      <Tabs.Screen name="search" />
      <Tabs.Screen name="shop" />
      <Tabs.Screen name="cart" />
      <Tabs.Screen name="reorder" />
    </Tabs>
  );
}
