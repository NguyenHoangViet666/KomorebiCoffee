import type { SupportedLocale } from '@komorebi/shared';

export type LocaleText = Record<SupportedLocale, string>;

export interface SeedCategory {
  slug: string;
  sortOrder: number;
  names: LocaleText;
}

export interface SeedOption {
  key: string;
  priceDelta: number;
  isDefault: boolean;
  sortOrder: number;
  names: LocaleText;
}

export interface SeedOptionGroup {
  key: string;
  selectionType: 'SINGLE' | 'MULTI';
  isRequired: boolean;
  minSelect: number;
  maxSelect: number;
  sortOrder: number;
  names: LocaleText;
  options: SeedOption[];
}

export const SEED_CATEGORIES: SeedCategory[] = [
  {
    slug: 'vietnamese-coffee',
    sortOrder: 1,
    names: {
      vi: 'Cà phê Việt',
      en: 'Vietnamese Coffee',
      ja: 'ベトナムコーヒー',
      zh: '越南咖啡',
      ko: '베트남 커피',
      de: 'Vietnamesischer Kaffee',
      ru: 'Вьетнамский кофе',
    },
  },
  {
    slug: 'espresso',
    sortOrder: 2,
    names: {
      vi: 'Espresso',
      en: 'Espresso',
      ja: 'エスプレッソ',
      zh: '意式浓缩',
      ko: '에스프레소',
      de: 'Espresso',
      ru: 'Эспрессо',
    },
  },
  {
    slug: 'matcha-japanese-tea',
    sortOrder: 3,
    names: {
      vi: 'Matcha & Trà Nhật',
      en: 'Matcha & Japanese Tea',
      ja: '抹茶・日本茶',
      zh: '抹茶与日式茶',
      ko: '말차 & 일본차',
      de: 'Matcha & Japanischer Tee',
      ru: 'Матча и японский чай',
    },
  },
  {
    slug: 'tea',
    sortOrder: 4,
    names: {
      vi: 'Trà',
      en: 'Tea & Infusions',
      ja: 'ティー',
      zh: '精选茶饮',
      ko: '티',
      de: 'Tee',
      ru: 'Чай',
    },
  },
  {
    slug: 'caffeine-free',
    sortOrder: 5,
    names: {
      vi: 'Đồ uống không caffeine',
      en: 'Caffeine-Free',
      ja: 'カフェインレス',
      zh: '无咖啡因饮品',
      ko: '논카페인',
      de: 'Koffeinfrei',
      ru: 'Без кофеина',
    },
  },
  {
    slug: 'japanese-pastries',
    sortOrder: 6,
    names: {
      vi: 'Bánh ngọt Nhật',
      en: 'Japanese Pastries',
      ja: '和洋菓子',
      zh: '日式甜点',
      ko: '일본 디저트',
      de: 'Japanisches Gebäck',
      ru: 'Японская выпечка',
    },
  },
  {
    slug: 'light-bites',
    sortOrder: 7,
    names: {
      vi: 'Đồ ăn nhẹ',
      en: 'Light Bites',
      ja: '軽食',
      zh: '轻食',
      ko: '라이트 바이트',
      de: 'Kleine Gerichte',
      ru: 'Лёгкие закуски',
    },
  },
];

export const SEED_OPTION_GROUPS: SeedOptionGroup[] = [
  {
    key: 'size',
    selectionType: 'SINGLE',
    isRequired: true,
    minSelect: 1,
    maxSelect: 1,
    sortOrder: 1,
    names: {
      vi: 'Kích cỡ',
      en: 'Size',
      ja: 'サイズ',
      zh: '杯型',
      ko: '사이즈',
      de: 'Größe',
      ru: 'Размер',
    },
    options: [
      {
        key: 's',
        priceDelta: 0,
        isDefault: true,
        sortOrder: 1,
        names: { vi: 'Nhỏ (S)', en: 'Small (S)', ja: 'Sサイズ', zh: '小杯 (S)', ko: '스몰 (S)', de: 'Klein (S)', ru: 'Малый (S)' },
      },
      {
        key: 'm',
        priceDelta: 5000,
        isDefault: false,
        sortOrder: 2,
        names: { vi: 'Vừa (M)', en: 'Medium (M)', ja: 'Mサイズ', zh: '中杯 (M)', ko: '미디엄 (M)', de: 'Mittel (M)', ru: 'Средний (M)' },
      },
      {
        key: 'l',
        priceDelta: 10000,
        isDefault: false,
        sortOrder: 3,
        names: { vi: 'Lớn (L)', en: 'Large (L)', ja: 'Lサイズ', zh: '大杯 (L)', ko: '라지 (L)', de: 'Groß (L)', ru: 'Большой (L)' },
      },
    ],
  },
  {
    key: 'ice',
    selectionType: 'SINGLE',
    isRequired: true,
    minSelect: 1,
    maxSelect: 1,
    sortOrder: 2,
    names: {
      vi: 'Mức đá',
      en: 'Ice Level',
      ja: '氷の量',
      zh: '冰量',
      ko: '얼음량',
      de: 'Eismenge',
      ru: 'Лёд',
    },
    options: [
      {
        key: 'none',
        priceDelta: 0,
        isDefault: false,
        sortOrder: 1,
        names: { vi: 'Không đá', en: 'No Ice', ja: '氷なし', zh: '去冰', ko: '얼음 없음', de: 'Ohne Eis', ru: 'Без льда' },
      },
      {
        key: 'less',
        priceDelta: 0,
        isDefault: false,
        sortOrder: 2,
        names: { vi: 'Ít đá', en: 'Less Ice', ja: '氷少なめ', zh: '少冰', ko: '얼음 적게', de: 'Wenig Eis', ru: 'Мало льда' },
      },
      {
        key: 'normal',
        priceDelta: 0,
        isDefault: true,
        sortOrder: 3,
        names: { vi: 'Bình thường', en: 'Regular Ice', ja: '普通', zh: '正常冰', ko: '보통', de: 'Normal', ru: 'Обычно' },
      },
    ],
  },
  {
    key: 'sugar',
    selectionType: 'SINGLE',
    isRequired: true,
    minSelect: 1,
    maxSelect: 1,
    sortOrder: 3,
    names: {
      vi: 'Mức đường',
      en: 'Sweetness',
      ja: '甘さ',
      zh: '甜度',
      ko: '당도',
      de: 'Süße',
      ru: 'Сахар',
    },
    options: [
      {
        key: '0',
        priceDelta: 0,
        isDefault: false,
        sortOrder: 1,
        names: { vi: '0% (Không đường)', en: '0% (Unsweetened)', ja: '無糖 (0%)', zh: '无糖 (0%)', ko: '무당 (0%)', de: '0% (Ungesüßt)', ru: '0% (Без сахара)' },
      },
      {
        key: '30',
        priceDelta: 0,
        isDefault: false,
        sortOrder: 2,
        names: { vi: '30% (Ít ngọt)', en: '30% (Light)', ja: '控えめ (30%)', zh: '三分糖 (30%)', ko: '덜 달게 (30%)', de: '30% (Leicht)', ru: '30% (Чуть сладко)' },
      },
      {
        key: '50',
        priceDelta: 0,
        isDefault: false,
        sortOrder: 3,
        names: { vi: '50% (Vừa nhẹ)', en: '50% (Half)', ja: '半分 (50%)', zh: '五分糖 (50%)', ko: '반당 (50%)', de: '50% (Halb)', ru: '50% (Половина)' },
      },
      {
        key: '70',
        priceDelta: 0,
        isDefault: true,
        sortOrder: 4,
        names: { vi: '70% (Tiêu chuẩn)', en: '70% (Standard)', ja: '標準 (70%)', zh: '七分糖 (70%)', ko: '기본 (70%)', de: '70% (Standard)', ru: '70% (Стандарт)' },
      },
      {
        key: '100',
        priceDelta: 0,
        isDefault: false,
        sortOrder: 5,
        names: { vi: '100% (Ngọt đầy)', en: '100% (Full)', ja: '甘め (100%)', zh: '全糖 (100%)', ko: '달게 (100%)', de: '100% (Voll)', ru: '100% (Полный)' },
      },
    ],
  },
  {
    key: 'milk',
    selectionType: 'SINGLE',
    isRequired: true,
    minSelect: 1,
    maxSelect: 1,
    sortOrder: 4,
    names: {
      vi: 'Loại sữa',
      en: 'Milk Choice',
      ja: 'ミルクの種類',
      zh: '牛奶选择',
      ko: '우유 선택',
      de: 'Milchauswahl',
      ru: 'Выбор молока',
    },
    options: [
      {
        key: 'fresh-milk',
        priceDelta: 0,
        isDefault: true,
        sortOrder: 1,
        names: { vi: 'Sữa tươi thanh trùng', en: 'Fresh Whole Milk', ja: 'フレッシュミルク', zh: '鲜牛奶', ko: '신선한 우유', de: 'Frische Vollmilch', ru: 'Свежее молоко' },
      },
      {
        key: 'oat-milk',
        priceDelta: 10000,
        isDefault: false,
        sortOrder: 2,
        names: { vi: 'Sữa yến mạch Oatside', en: 'Oat Milk', ja: 'オーツミルク', zh: '燕麦奶', ko: '오트 밀크', de: 'Hafermilch', ru: 'Овсяное молоко' },
      },
      {
        key: 'almond-milk',
        priceDelta: 10000,
        isDefault: false,
        sortOrder: 3,
        names: { vi: 'Sữa hạnh nhân', en: 'Almond Milk', ja: 'アーモンドミルク', zh: '杏仁奶', ko: '아몬드 밀크', de: 'Mandelmilch', ru: 'Миндальное молоко' },
      },
    ],
  },
  {
    key: 'topping',
    selectionType: 'MULTI',
    isRequired: false,
    minSelect: 0,
    maxSelect: 3,
    sortOrder: 5,
    names: {
      vi: 'Topping thêm',
      en: 'Add-ons & Toppings',
      ja: 'トッピング',
      zh: '加料',
      ko: '토핑 추가',
      de: 'Extras & Toppings',
      ru: 'Добавки',
    },
    options: [
      {
        key: 'brown-sugar-boba',
        priceDelta: 8000,
        isDefault: false,
        sortOrder: 1,
        names: { vi: 'Trân châu đường đen', en: 'Brown Sugar Boba', ja: '黒糖タピオカ', zh: '黑糖珍珠', ko: '흑당 펄', de: 'Brauner Zucker Boba', ru: 'Тапиока с тростниковым сахаром' },
      },
      {
        key: 'cheese-foam',
        priceDelta: 10000,
        isDefault: false,
        sortOrder: 2,
        names: { vi: 'Kem cheese béo mặn', en: 'Salted Cheese Foam', ja: 'チーズフォーム', zh: '咸芝士奶盖', ko: '치즈 폼', de: 'Käseschaum', ru: 'Сырная пенка' },
      },
      {
        key: 'extra-espresso',
        priceDelta: 12000,
        isDefault: false,
        sortOrder: 3,
        names: { vi: 'Thêm 1 shot Espresso', en: 'Extra Espresso Shot', ja: 'エスプレッソ追加', zh: '加浓缩一份', ko: '에스프레소 샷 추가', de: 'Extra Espresso-Shot', ru: 'Доп. шот эспрессо' },
      },
      {
        key: 'matcha-jelly',
        priceDelta: 8000,
        isDefault: false,
        sortOrder: 4,
        names: { vi: 'Thạch matcha Uji', en: 'Uji Matcha Jelly', ja: '宇治抹茶ゼリー', zh: '宇治抹茶冻', ko: '우지 말차 젤리', de: 'Uji-Matcha-Gelee', ru: 'Желе матча Удзи' },
      },
      {
        key: 'salted-cream',
        priceDelta: 8000,
        isDefault: false,
        sortOrder: 5,
        names: { vi: 'Kem muối Huế', en: 'Salted Cream Cap', ja: 'ソルトクリーム', zh: '海盐奶盖', ko: '솔티드 크림', de: 'Gesalzene Sahnehaube', ru: 'Солёный крем' },
      },
    ],
  },
];
