import { RefreshControl, ScrollView, StyleSheet } from 'react-native';
import { useHomeContent } from '../../api/queries';
import { Explainer } from '../../components/home/explainer';
import { Footer } from '../../components/home/footer';
import { HeroCarousel } from '../../components/home/hero-carousel';
import { LabReport } from '../../components/home/lab-report';
import { MarqueeStrips } from '../../components/home/marquee-strips';
import { MissionBanner } from '../../components/home/mission-banner';
import { NewStuff } from '../../components/home/new-stuff';
import { Newsletter } from '../../components/home/newsletter';
import { ShopFor } from '../../components/home/shop-for';
import { TrustBand } from '../../components/home/trust-band';
import { colors } from '../../theme';

export default function HomeScreen() {
  const { content, isRefreshing, refresh } = useHomeContent();
  const shelf = content.shelves[0];

  return (
    <ScrollView
      style={styles.screen}
      showsVerticalScrollIndicator={false}
      refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={refresh} tintColor={colors.orange500} />}
    >
      <HeroCarousel slides={content.heroSlides} />
      {shelf === undefined ? null : <NewStuff shelf={shelf} />}
      <MarqueeStrips dark={content.marquee.dark} blue={content.marquee.blue} />
      <ShopFor cards={content.shopFor} />
      <MissionBanner mission={content.mission} />
      <Explainer explainer={content.explainer} />
      <TrustBand trust={content.trust} />
      <LabReport report={content.labReport} />
      <Newsletter newsletter={content.newsletter} />
      <Footer footer={content.footer} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.white },
});
