export interface DishImagePreset {
  id: string;
  label: string;
  imageUrl: string;
  isVeg: boolean;
}

export const DISH_IMAGE_PRESETS: DishImagePreset[] = [
  {
    id: 'egg-curry',
    label: 'Egg Curry',
    imageUrl:
      'https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?auto=format&fit=crop&w=600&q=80',
    isVeg: false,
  },
  {
    id: 'dal-tadka',
    label: 'Dal Tadka',
    imageUrl:
      'https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=600&q=80',
    isVeg: true,
  },
  {
    id: 'phulka-roti',
    label: 'Phulka / Roti',
    imageUrl:
      'https://images.unsplash.com/photo-1565557623262-b51c2513a641?auto=format&fit=crop&w=600&q=80',
    isVeg: true,
  },
  {
    id: 'kolam-rice',
    label: 'Kolam Rice',
    imageUrl:
      'https://images.unsplash.com/photo-1585937421612-70a008356fbe?auto=format&fit=crop&w=600&q=80',
    isVeg: true,
  },
  {
    id: 'chicken-thali',
    label: 'Chicken Thali',
    imageUrl:
      'https://images.unsplash.com/photo-1626777552726-4a6b54c97e46?auto=format&fit=crop&w=600&q=80',
    isVeg: false,
  },
  {
    id: 'veg-thali',
    label: 'Veg Thali',
    imageUrl:
      'https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=600&q=80',
    isVeg: true,
  },
  {
    id: 'biryani',
    label: 'Biryani',
    imageUrl:
      'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=600&q=80',
    isVeg: false,
  },
];

// Local SVG data-URI fallback so broken external URLs never render an empty box
export const LOCAL_THALI_FALLBACK_SVG =
  "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 120'><rect width='120' height='120' rx='20' fill='%23F5EFE6'/><circle cx='60' cy='60' r='40' fill='%23FFFFFF' stroke='%23C85A32' stroke-width='3'/><circle cx='48' cy='46' r='11' fill='%23C85A32' opacity='0.85'/><circle cx='74' cy='48' r='10' fill='%235C7363' opacity='0.85'/><ellipse cx='60' cy='76' rx='20' ry='10' fill='%23EFE7DA' stroke='%231F1C19' stroke-opacity='0.2'/></svg>";

export function isEggDishName(name: string): boolean {
  return /\b(egg|eggs|anda|omelette|omlette)\b/i.test(name);
}

export function isNonVegDishName(name: string): boolean {
  return /\b(egg|eggs|anda|omelette|omlette|chicken|mutton|fish|surmai|bangda|prawns|keema|lamb|meat)\b/i.test(
    name
  );
}

/**
 * Resolves a custom dish image or smartly maps a matching category fallback
 * by dish name / diet so dish thumbnails never render blank.
 */
export function resolveDishImage(item: {
  name: string;
  image?: string;
  imageUrl?: string;
  isVeg?: boolean;
}): string {
  const custom = (item.imageUrl || item.image || '').trim();
  if (custom) return custom;

  const q = item.name.toLowerCase();
  if (/\b(egg|anda|omelette)\b/.test(q)) return DISH_IMAGE_PRESETS[0].imageUrl;
  if (/\b(dal|tadka|varan|kadhi|sambar)\b/.test(q))
    return DISH_IMAGE_PRESETS[1].imageUrl;
  if (/\b(roti|phulka|chapati|bhakri|poli|puri)\b/.test(q))
    return DISH_IMAGE_PRESETS[2].imageUrl;
  if (/\b(rice|kolam|bhaat|jeera|pulao|khichdi)\b/.test(q))
    return DISH_IMAGE_PRESETS[3].imageUrl;
  if (/\b(biryani)\b/.test(q)) return DISH_IMAGE_PRESETS[6].imageUrl;
  if (/\b(chicken|mutton|fish|surmai|bangda|prawns)\b/.test(q))
    return DISH_IMAGE_PRESETS[4].imageUrl;
  if (/\b(paneer|matar|palak|kaju|bhindi|aloo|gobi|chole|rajma)\b/.test(q)) {
    return 'https://images.unsplash.com/photo-1631452180539-96aca7d48617?auto=format&fit=crop&w=600&q=80';
  }
  if (/\b(gulab|jamun|sweet|halwa|shrikhand|kheer|chaas)\b/.test(q)) {
    return 'https://images.unsplash.com/photo-1589119908995-c6837fa14848?auto=format&fit=crop&w=600&q=80';
  }
  return item.isVeg === false
    ? DISH_IMAGE_PRESETS[4].imageUrl
    : DISH_IMAGE_PRESETS[5].imageUrl;
}

/**
 * Compresses an uploaded image File client-side into a compact JPEG data URL
 * suitable for both API upload and localStorage persistence.
 */
export function compressDishImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.onload = () => {
      const src = String(reader.result || '');
      const img = new Image();
      img.onerror = () => resolve(src);
      img.onload = () => {
        const maxDim = 480;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(src);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.78));
      };
      img.src = src;
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Compresses and uploads a dish image to POST /api/v1/uploads/dish-image,
 * falling back to the compressed base64 data URL if the backend is offline.
 */
export async function uploadDishImage(file: File): Promise<{
  imageUrl: string;
  viaServer: boolean;
}> {
  const compressedDataUrl = await compressDishImageFile(file);

  try {
    const res = await fetch('/api/v1/uploads/dish-image', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        filename: file.name,
        dataUrl: compressedDataUrl,
      }),
    });
    if (res.ok) {
      const data = (await res.json()) as { ok?: boolean; imageUrl?: string };
      if (data.ok && data.imageUrl) {
        return { imageUrl: data.imageUrl, viaServer: true };
      }
    }
  } catch {
    // Fallback to compressed base64 data URL in localStorage
  }

  return { imageUrl: compressedDataUrl, viaServer: false };
}
