export interface TastingProfile {
  isFood: boolean;
  /** 1..5 intensity (for drinks: body/roast; for food: richness) */
  body: number;
  /** 1..5 (for drinks: bright acidity/floral; for food: crispness/texture) */
  acidity: number;
  /** 1..5 natural or milk sweetness */
  sweetness: number;
  /** 0..5 caffeine level (0 = caffeine-free) */
  caffeine: number;
  /** Ordered category slugs for 1-tap editorial pairing suggestions */
  pairCategorySlugs: string[];
  /** Concise sensory notes keywords */
  notes: string[];
}

const SLUG_OVERRIDES: Record<string, Partial<TastingProfile>> = {
  'ca-phe-sua-da': {
    body: 5,
    acidity: 2,
    sweetness: 4,
    caffeine: 5,
    notes: ['Dark Cocoa', 'Caramel', 'Condensed Milk'],
  },
  'ca-phe-den-da': {
    body: 5,
    acidity: 2,
    sweetness: 1,
    caffeine: 5,
    notes: ['Roasted Cacao', 'Toasted Nut', 'Bold Finish'],
  },
  'bac-xiu-saigon': {
    body: 3,
    acidity: 1,
    sweetness: 4,
    caffeine: 3,
    notes: ['Velvety Milk', 'Sweet Caramel', 'Gentle Phin'],
  },
  'ca-phe-muoi-hue': {
    body: 4,
    acidity: 2,
    sweetness: 4,
    caffeine: 4,
    notes: ['Sea Salt Cream', 'Toffee', 'Dark Roast'],
  },
  'ca-phe-trung-ha-noi': {
    body: 5,
    acidity: 1,
    sweetness: 4,
    caffeine: 4,
    notes: ['Whipped Custard', 'Vanilla', 'Velvet Robusta'],
  },
  'cold-brew-cau-dat': {
    body: 3,
    acidity: 4,
    sweetness: 2,
    caffeine: 4,
    notes: ['Bright Citrus', 'Honey', 'Clean Arabica'],
  },
  'ceremonial-matcha-usucha': {
    body: 3,
    acidity: 2,
    sweetness: 1,
    caffeine: 4,
    notes: ['First-Harvest Umami', 'Sweet Grass', 'Clean Finish'],
  },
  'uji-matcha-latte': {
    body: 4,
    acidity: 1,
    sweetness: 3,
    caffeine: 4,
    notes: ['Ceremonial Uji', 'Creamy Umami', 'Silky Oat/Milk'],
  },
  'hojicha-latte': {
    body: 4,
    acidity: 1,
    sweetness: 3,
    caffeine: 2,
    notes: ['Roasted Twig Tea', 'Hojicha Smokiness', 'Warm Nut'],
  },
  'pour-over-v60': {
    body: 3,
    acidity: 4,
    sweetness: 3,
    caffeine: 4,
    notes: ['Jasmine Floral', 'Stone Fruit', 'Tea-like Body'],
  },
  'yuzu-espresso-tonic': {
    body: 3,
    acidity: 5,
    sweetness: 3,
    caffeine: 4,
    notes: ['Kochi Yuzu', 'Sparkling Tonic', 'Bright Crema'],
  },
};

/**
 * Computes a curated Japanese specialty coffee/pastry tasting profile & pairing rules
 * for any Komorebi menu item by slug, category, and tags.
 */
export function getTastingProfile(
  slug: string,
  categorySlug: string,
  tags: string[] = [],
): TastingProfile {
  const isCaffeineFree = tags.includes('caffeine-free');

  let base: TastingProfile;
  if (categorySlug === 'vietnamese-coffee') {
    base = {
      isFood: false,
      body: 5,
      acidity: 2,
      sweetness: 3,
      caffeine: 5,
      pairCategorySlugs: ['japanese-pastries', 'light-bites'],
      notes: ['Cau Dat Highland', 'Slow Phin', 'Dark Chocolate'],
    };
  } else if (categorySlug === 'espresso') {
    base = {
      isFood: false,
      body: 4,
      acidity: 3,
      sweetness: 2,
      caffeine: 4,
      pairCategorySlugs: ['japanese-pastries', 'light-bites'],
      notes: ['Medium Roast', 'Balanced Crema', 'Hazelnut'],
    };
  } else if (categorySlug === 'matcha-japanese-tea') {
    base = {
      isFood: false,
      body: 3,
      acidity: 2,
      sweetness: 2,
      caffeine: isCaffeineFree ? 0 : 3,
      pairCategorySlugs: ['japanese-pastries', 'light-bites'],
      notes: ['Uji Kyoto', 'Stone-Milled', 'Umami'],
    };
  } else if (categorySlug === 'tea') {
    base = {
      isFood: false,
      body: 2,
      acidity: 4,
      sweetness: 3,
      caffeine: isCaffeineFree ? 0 : 2,
      pairCategorySlugs: ['japanese-pastries', 'light-bites'],
      notes: ['Floral Aroma', 'Crisp Botanical', 'Light Finish'],
    };
  } else if (categorySlug === 'caffeine-free') {
    base = {
      isFood: false,
      body: 3,
      acidity: 2,
      sweetness: 3,
      caffeine: 0,
      pairCategorySlugs: ['japanese-pastries', 'light-bites'],
      notes: ['Zero Caffeine', 'Gentle Warmth', 'Evening Friendly'],
    };
  } else if (categorySlug === 'japanese-pastries') {
    base = {
      isFood: true,
      body: 3,
      acidity: 1,
      sweetness: 3,
      caffeine: 0,
      pairCategorySlugs: ['matcha-japanese-tea', 'vietnamese-coffee', 'espresso'],
      notes: ['Baked Daily', 'Delicate Crumb', 'Less Sweet'],
    };
  } else {
    base = {
      isFood: true,
      body: 4,
      acidity: 2,
      sweetness: 2,
      caffeine: 0,
      pairCategorySlugs: ['espresso', 'vietnamese-coffee', 'tea'],
      notes: ['Savory Craft', 'Fresh Shokupan', 'Light Bite'],
    };
  }

  const override = SLUG_OVERRIDES[slug];
  return {
    ...base,
    ...override,
    caffeine: isCaffeineFree ? 0 : (override?.caffeine ?? base.caffeine),
  };
}
