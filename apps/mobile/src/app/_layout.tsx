import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { Anton_400Regular } from '@expo-google-fonts/anton';
import { Caveat_700Bold } from '@expo-google-fonts/caveat';
import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold } from '@expo-google-fonts/inter';
import { MenuSheet } from '../components/menu-sheet';
import { FlyToCartProvider } from '../components/motion';
import { startConnectivity } from '../lib/connectivity';
import { AppIntlProvider, useT } from '../lib/i18n';
import { createQueryClient, persistOptions } from '../lib/offline';
import { colors, fonts } from '../theme';

void SplashScreen.preventAutoHideAsync();

const queryClient = createQueryClient();

export const unstable_settings = { initialRouteName: '(tabs)' };

function AppStack() {
  const t = useT();
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.white },
        headerTintColor: colors.ink,
        headerShadowVisible: false,
        headerTitleStyle: { fontFamily: fonts.bodyBold },
        headerBackButtonDisplayMode: 'minimal',
        contentStyle: { backgroundColor: colors.white },
        animation: 'slide_from_right',
      }}
    >
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="product/[slug]" options={{ headerShown: false, animation: 'slide_from_right' }} />
      <Stack.Screen name="checkout" options={{ presentation: 'modal', animation: 'slide_from_bottom', title: t('checkout.title') }} />
      <Stack.Screen name="order-confirmed" options={{ headerShown: false, gestureEnabled: false, animation: 'fade' }} />
      <Stack.Screen name="orders/index" options={{ title: t('orders.title') }} />
      <Stack.Screen name="orders/[id]" options={{ title: t('orders.title') }} />
      <Stack.Screen name="sign-in" options={{ presentation: 'modal', animation: 'slide_from_bottom', title: t('auth.title') }} />
      <Stack.Screen name="dev/gallery" options={{ title: t('gallery.title') }} />
      <Stack.Screen name="+not-found" options={{ title: t('notFound.title') }} />
    </Stack>
  );
}

export default function RootLayout() {
  const [loaded, failed] = useFonts({
    [fonts.display]: Anton_400Regular,
    [fonts.script]: Caveat_700Bold,
    [fonts.body]: Inter_400Regular,
    [fonts.bodyMedium]: Inter_500Medium,
    [fonts.bodySemibold]: Inter_600SemiBold,
    [fonts.bodyBold]: Inter_700Bold,
  });

  useEffect(() => startConnectivity(), []);

  useEffect(() => {
    if (loaded || failed !== null) void SplashScreen.hideAsync();
  }, [loaded, failed]);

  if (!loaded && failed === null) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: colors.white }}>
      <SafeAreaProvider>
        <PersistQueryClientProvider client={queryClient} persistOptions={persistOptions()}>
          <AppIntlProvider>
            <FlyToCartProvider>
              <StatusBar style="dark" />
              <AppStack />
              <MenuSheet />
            </FlyToCartProvider>
          </AppIntlProvider>
        </PersistQueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
