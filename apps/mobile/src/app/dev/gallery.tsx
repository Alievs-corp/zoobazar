import type { ComponentType } from 'react';
import { Redirect } from 'expo-router';

type GalleryModule = typeof import('../../dev/component-gallery');

const Gallery: ComponentType | null = __DEV__
  ? (require('../../dev/component-gallery') as GalleryModule).ComponentGallery
  : null;

export default function DevGalleryRoute() {
  if (Gallery === null) return <Redirect href="/" />;
  return <Gallery />;
}
