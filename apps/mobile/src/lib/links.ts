import * as WebBrowser from 'expo-web-browser';

export function isWebUrl(url: string): boolean {
  return url.startsWith('https://') || url.startsWith('http://');
}

export async function openLink(url: string): Promise<void> {
  if (!isWebUrl(url)) return;
  await WebBrowser.openBrowserAsync(url);
}
