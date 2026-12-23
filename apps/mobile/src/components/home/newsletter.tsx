import type { ComponentType } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Facebook, Instagram, Youtube } from 'iconsax-react-nativejs';
import type { HomeContent, SocialLink } from '../../api/types';
import { openLink } from '../../lib/links';
import { colors, radius, size, spacing } from '../../theme';
import { Band } from '../band';
import { FadeUp } from '../motion';
import { Body } from '../text';

interface IconProps {
  readonly size?: number;
  readonly color?: string;
  readonly variant?: 'Bold';
}

const ICONS: Readonly<Record<SocialLink['kind'], ComponentType<IconProps>>> = {
  instagram: Instagram,
  facebook: Facebook,
  youtube: Youtube,
};

export function Newsletter({ newsletter }: { readonly newsletter: HomeContent['newsletter'] }) {
  return (
    <Band color={colors.orange600}>
      <FadeUp>
        <Body tone="white" style={styles.body}>
          {newsletter.body}
        </Body>
      </FadeUp>
      <View style={styles.row}>
        {newsletter.socials.map((social) => {
          const Icon = ICONS[social.kind];
          return (
            <Pressable
              key={social.id}
              accessibilityRole="link"
              accessibilityLabel={social.kind}
              onPress={() => void openLink(social.url)}
              style={styles.circle}
            >
              <Icon size={size.iconMd} color={colors.ink} variant="Bold" />
            </Pressable>
          );
        })}
      </View>
    </Band>
  );
}

const styles = StyleSheet.create({
  body: { textAlign: 'center' },
  row: { flexDirection: 'row', justifyContent: 'center', gap: spacing[4], marginTop: spacing[6] },
  circle: {
    width: size.touchTarget,
    height: size.touchTarget,
    borderRadius: radius.full,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
