import { useEffect } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { useMenuSheet } from '../../store/menu-sheet';

export default function MenuRoute() {
  const router = useRouter();
  const show = useMenuSheet((state) => state.show);

  useEffect(() => {
    show();
    router.replace('/');
  }, [show, router]);

  return <View />;
}
