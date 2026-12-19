import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

export interface SeedImageAsset {
  key: string;
  unsplashUrl: string;
  aspect: '4:5' | '16:9' | '3:4';
  label: string;
}

export const SEED_IMAGES: SeedImageAsset[] = [
  // Editorial / Home / Storytelling images
  {
    key: 'editorial-hero',
    unsplashUrl: 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=1600&q=85',
    aspect: '16:9',
    label: 'Warm sunlit specialty coffee table',
  },
  {
    key: 'editorial-hero-side',
    unsplashUrl: 'https://images.unsplash.com/photo-1515823064-d6e0c04616a7?auto=format&fit=crop&w=1000&q=85',
    aspect: '3:4',
    label: 'Ceremonial matcha bowl in warm light',
  },
  {
    key: 'editorial-story-01-origin',
    unsplashUrl: 'https://images.unsplash.com/photo-1447933601403-0c6688de566e?auto=format&fit=crop&w=1200&q=85',
    aspect: '3:4',
    label: 'Highland coffee cherries and roasted beans',
  },
  {
    key: 'editorial-story-02-roast',
    unsplashUrl: 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=1200&q=85',
    aspect: '3:4',
    label: 'Small-batch light-medium roast',
  },
  {
    key: 'editorial-story-03-brew',
    unsplashUrl: 'https://images.unsplash.com/photo-1442512595331-e89e73853f31?auto=format&fit=crop&w=1200&q=85',
    aspect: '3:4',
    label: 'Slow hand-poured extraction',
  },
  {
    key: 'editorial-story-04-cup',
    unsplashUrl: 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=1200&q=85',
    aspect: '3:4',
    label: 'Quiet morning cup at Komorebi',
  },
  {
    key: 'editorial-space',
    unsplashUrl: 'https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=1600&q=85',
    aspect: '16:9',
    label: 'Minimalist wood and paper cafe space',
  },
  {
    key: 'editorial-craft',
    unsplashUrl: 'https://images.unsplash.com/photo-1498804103079-a6351b050096?auto=format&fit=crop&w=1200&q=85',
    aspect: '3:4',
    label: 'Barista crafting espresso',
  },

  // Menu photography pool (4:5 portrait)
  {
    key: 'menu-iced-milk-coffee',
    unsplashUrl: 'https://images.unsplash.com/photo-1517701550927-30cf4ba1dba5?auto=format&fit=crop&w=900&q=80',
    aspect: '4:5',
    label: 'Vietnamese iced milk coffee',
  },
  {
    key: 'menu-black-coffee',
    unsplashUrl: 'https://images.unsplash.com/photo-1507133750040-4a8f57021571?auto=format&fit=crop&w=900&q=80',
    aspect: '4:5',
    label: 'Dark roasted Vietnamese black coffee',
  },
  {
    key: 'menu-bac-xiu',
    unsplashUrl: 'https://images.unsplash.com/photo-1461023058943-07fcbe16d735?auto=format&fit=crop&w=900&q=80',
    aspect: '4:5',
    label: 'Layered creamy coffee',
  },
  {
    key: 'menu-salt-coffee',
    unsplashUrl: 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=900&q=80',
    aspect: '4:5',
    label: 'Salted cream coffee',
  },
  {
    key: 'menu-egg-coffee',
    unsplashUrl: 'https://images.unsplash.com/photo-1572442388796-11668a67e53d?auto=format&fit=crop&w=900&q=80',
    aspect: '4:5',
    label: 'Velvety egg foam coffee',
  },
  {
    key: 'menu-espresso',
    unsplashUrl: 'https://images.unsplash.com/photo-1510707577719-ae7c14805e3a?auto=format&fit=crop&w=900&q=80',
    aspect: '4:5',
    label: 'Double espresso shot',
  },
  {
    key: 'menu-latte',
    unsplashUrl: 'https://images.unsplash.com/photo-1541167760496-1628856ab772?auto=format&fit=crop&w=900&q=80',
    aspect: '4:5',
    label: 'Silky café latte',
  },
  {
    key: 'menu-oat-latte',
    unsplashUrl: 'https://images.unsplash.com/photo-1534778101976-62847782c213?auto=format&fit=crop&w=900&q=80',
    aspect: '4:5',
    label: 'Flat white & oat latte',
  },
  {
    key: 'menu-drip',
    unsplashUrl: 'https://images.unsplash.com/photo-1497935586351-b67a49e012bf?auto=format&fit=crop&w=900&q=80',
    aspect: '4:5',
    label: 'Hand-drip filter coffee',
  },
  {
    key: 'menu-matcha-hot',
    unsplashUrl: 'https://images.unsplash.com/photo-1515823064-d6e0c04616a7?auto=format&fit=crop&w=900&q=80',
    aspect: '4:5',
    label: 'Ceremonial Uji matcha',
  },
  {
    key: 'menu-matcha-whisk',
    unsplashUrl: 'https://images.unsplash.com/photo-1582793988951-9aed5509eb97?auto=format&fit=crop&w=900&q=80',
    aspect: '4:5',
    label: 'Whisked matcha preparation',
  },
  {
    key: 'menu-matcha-iced',
    unsplashUrl: 'https://images.unsplash.com/photo-1536256263959-770b48d82b0a?auto=format&fit=crop&w=900&q=80',
    aspect: '4:5',
    label: 'Iced layered matcha latte',
  },
  {
    key: 'menu-green-tea',
    unsplashUrl: 'https://images.unsplash.com/photo-1564890369478-c89ca6d9cde9?auto=format&fit=crop&w=900&q=80',
    aspect: '4:5',
    label: 'Japanese sencha & green tea',
  },
  {
    key: 'menu-tea-pot',
    unsplashUrl: 'https://images.unsplash.com/photo-1544787219-7f47ccb76574?auto=format&fit=crop&w=900&q=80',
    aspect: '4:5',
    label: 'Artisanal teapot infusion',
  },
  {
    key: 'menu-herbal-tea',
    unsplashUrl: 'https://images.unsplash.com/photo-1597318181409-cf64d0b5d8a2?auto=format&fit=crop&w=900&q=80',
    aspect: '4:5',
    label: 'Floral botanical tea',
  },
  {
    key: 'menu-citrus-drink',
    unsplashUrl: 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?auto=format&fit=crop&w=900&q=80',
    aspect: '4:5',
    label: 'Yuzu citrus sparkling infusion',
  },
  {
    key: 'menu-chocolate',
    unsplashUrl: 'https://images.unsplash.com/photo-1542990253-0d0f5be5f0ed?auto=format&fit=crop&w=900&q=80',
    aspect: '4:5',
    label: 'Warm roasted cocoa & sesame',
  },
  {
    key: 'menu-pastry-cake',
    unsplashUrl: 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=900&q=80',
    aspect: '4:5',
    label: 'Artisanal Japanese cake',
  },
  {
    key: 'menu-cheesecake',
    unsplashUrl: 'https://images.unsplash.com/photo-1533134242443-d4fd215305ad?auto=format&fit=crop&w=900&q=80',
    aspect: '4:5',
    label: 'Basque burnt cheesecake',
  },
  {
    key: 'menu-tiramisu',
    unsplashUrl: 'https://images.unsplash.com/photo-1571877227200-a0d98ea607e9?auto=format&fit=crop&w=900&q=80',
    aspect: '4:5',
    label: 'Layered tiramisu dessert',
  },
  {
    key: 'menu-mochi',
    unsplashUrl: 'https://images.unsplash.com/photo-1563805042-7684c019e1cb?auto=format&fit=crop&w=900&q=80',
    aspect: '4:5',
    label: 'Soft Japanese mochi sweet',
  },
  {
    key: 'menu-castella',
    unsplashUrl: 'https://images.unsplash.com/photo-1563729784474-d77dbb933a9e?auto=format&fit=crop&w=900&q=80',
    aspect: '4:5',
    label: 'Fluffy Japanese castella pastry',
  },
  {
    key: 'menu-croissant',
    unsplashUrl: 'https://images.unsplash.com/photo-1555507036-ab1f4038808a?auto=format&fit=crop&w=900&q=80',
    aspect: '4:5',
    label: 'Flaky butter croissant',
  },
  {
    key: 'menu-sando',
    unsplashUrl: 'https://images.unsplash.com/photo-1528735602780-2552fd46c7af?auto=format&fit=crop&w=900&q=80',
    aspect: '4:5',
    label: 'Japanese milk-bread sando',
  },
  {
    key: 'menu-toast',
    unsplashUrl: 'https://images.unsplash.com/photo-1525351484163-7529414344d8?auto=format&fit=crop&w=900&q=80',
    aspect: '4:5',
    label: 'Thick shokupan morning toast',
  },
];

function getDimensions(aspect: SeedImageAsset['aspect']): { width: number; height: number } {
  switch (aspect) {
    case '16:9':
      return { width: 1200, height: 675 };
    case '3:4':
      return { width: 900, height: 1200 };
    case '4:5':
    default:
      return { width: 800, height: 1000 };
  }
}

function buildFallbackSvg(width: number, height: number, label: string): Buffer {
  const safeLabel = label.replace(/[<>&"]/g, '');
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
      <rect width="100%" height="100%" fill="#EFECE4"/>
      <rect x="36" y="36" width="${width - 72}" height="${height - 72}" fill="none" stroke="#D8D4CA" stroke-width="1"/>
      <circle cx="${Math.round(width * 0.5)}" cy="${Math.round(height * 0.44)}" r="${Math.round(Math.min(width, height) * 0.14)}" fill="none" stroke="#3F5B4A" stroke-width="1.2" opacity="0.55"/>
      <line x1="${Math.round(width * 0.35)}" y1="${Math.round(height * 0.62)}" x2="${Math.round(width * 0.65)}" y2="${Math.round(height * 0.62)}" stroke="#6B6A66" stroke-width="1" opacity="0.5"/>
      <text x="50%" y="${Math.round(height * 0.69)}" text-anchor="middle" font-family="serif" font-size="22" fill="#1C1C1A" opacity="0.72">木漏れ日</text>
      <text x="50%" y="${Math.round(height * 0.74)}" text-anchor="middle" font-family="monospace" font-size="13" letter-spacing="3" fill="#6B6A66">${safeLabel.toUpperCase().slice(0, 36)}</text>
    </svg>
  `;
  return Buffer.from(svg);
}

/**
 * Download and apply uniform warm editorial grading (subtle desaturation + warm washi cast)
 * using sharp. Idempotent: skips already-generated files. Falls back to neutral SVG if offline.
 */
export async function ensureSeedImages(uploadDir: string): Promise<void> {
  const seedDir = path.join(uploadDir, 'seed');
  await fs.mkdir(seedDir, { recursive: true });

  // Process in small batches of 5 to keep memory low
  for (let i = 0; i < SEED_IMAGES.length; i += 5) {
    const batch = SEED_IMAGES.slice(i, i + 5);
    await Promise.all(
      batch.map(async (asset) => {
        const targetPath = path.join(seedDir, `${asset.key}.webp`);
        try {
          await fs.access(targetPath);
          return; // Already exists -> idempotent
        } catch {
          // Need to generate
        }

        const { width, height } = getDimensions(asset.aspect);
        let inputBuffer: Buffer | null = null;

        try {
          const controller = new AbortController();
          const timeout = setTimeout(() => controller.abort(), 12000);
          const res = await fetch(asset.unsplashUrl, { signal: controller.signal });
          clearTimeout(timeout);
          if (res.ok) {
            inputBuffer = Buffer.from(await res.arrayBuffer());
          }
        } catch {
          inputBuffer = null;
        }

        if (inputBuffer) {
          // Uniform Japanese editorial warm grading: gently desaturated, subtle warm paper bias
          await sharp(inputBuffer)
            .resize(width, height, { fit: 'cover', position: 'centre' })
            .modulate({ saturation: 0.78, brightness: 1.02 })
            .recomb([
              [1.03, 0.01, 0.0],
              [0.01, 1.0, 0.0],
              [0.0, 0.01, 0.94],
            ])
            .webp({ quality: 82 })
            .toFile(targetPath);
        } else {
          await sharp(buildFallbackSvg(width, height, asset.label))
            .webp({ quality: 85 })
            .toFile(targetPath);
        }
      }),
    );
  }
}

export function seedImageUrl(key: string): string {
  return `/uploads/seed/${key}.webp`;
}
