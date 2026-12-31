import leviUrl from '../assets/levi.png';
import lydiaUrl from '../assets/lydia.png';
import momUrl from '../assets/mom.png';
import dadUrl from '../assets/dad.png';
import sodaUrl from '../assets/powerup_soda.png';
import cakeUrl from '../assets/powerup_cake.png';
import nuggetsUrl from '../assets/powerup_nuggets.png';
import goatUrl from '../assets/angry_goat.png';

export const ASSET_URLS = {
  levi: leviUrl,
  lydia: lydiaUrl,
  mom: momUrl,
  dad: dadUrl,
  soda: sodaUrl,
  cake: cakeUrl,
  nuggets: nuggetsUrl,
  goat: goatUrl,
};

const imageCache = new Map();
const dataUrlCache = new Map();

function loadOne(key, url) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      imageCache.set(key, img);
      try {
        const c = document.createElement('canvas');
        c.width = img.naturalWidth || 256;
        c.height = img.naturalHeight || 256;
        const ctx = c.getContext('2d');
        ctx.drawImage(img, 0, 0);
        dataUrlCache.set(key, c.toDataURL('image/png'));
      } catch (_) {
        dataUrlCache.set(key, url);
      }
      resolve(img);
    };
    img.onerror = () => {
      dataUrlCache.set(key, url);
      resolve(null);
    };
    img.src = url;
  });
}

let preloadPromise = null;

export function preloadAllAssets() {
  if (!preloadPromise) {
    preloadPromise = Promise.all(
      Object.entries(ASSET_URLS).map(([k, url]) => loadOne(k, url))
    );
  }
  return preloadPromise;
}

export function getCachedImage(key) {
  return imageCache.get(key) || null;
}

export function getCachedSrc(key) {
  return dataUrlCache.get(key) || ASSET_URLS[key] || '';
}
