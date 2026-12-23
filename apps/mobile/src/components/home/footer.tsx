import { Pressable, StyleSheet, View } from 'react-native';
import type { HomeContent } from '../../api/types';
import { useT } from '../../lib/i18n';
import { openLink } from '../../lib/links';
import { colors, size, spacing } from '../../theme';
import { Band } from '../band';
import { Body, Display, Meta } from '../text';

export function Footer({ footer }: { readonly footer: HomeContent['footer'] }) {
  const t = useT('brand');
  return (
    <Band color={colors.ink} style={styles.band}>
      <Display tone="white">{t('name')}</Display>
      <Body tone="onDarkMuted">{footer.tagline}</Body>
      <View style={styles.links}>
        {footer.links.map((link) => (
          <Pressable
            key={link.id}
            accessibilityRole="link"
            accessibilityLabel={link.label}
            onPress={() => void openLink(link.url)}
            style={styles.link}
          >
            <Body tone="white">{link.label}</Body>
          </Pressable>
        ))}
      </View>
      <View style={styles.contact}>
        <Body tone="white">{footer.phone}</Body>
        <Body tone="white">{footer.email}</Body>
      </View>
      <Meta tone="onDarkMuted">{footer.copyright}</Meta>
    </Band>
  );
}

const styles = StyleSheet.create({
  band: { gap: spacing[4] },
  links: { flexDirection: 'row', flexWrap: 'wrap' },
  link: { width: '50%', minHeight: size.touchTarget, justifyContent: 'center' },
  contact: { gap: spacing[1] },
});
