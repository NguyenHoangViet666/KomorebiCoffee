import type { MenuTag, SupportedLocale } from '@komorebi/shared';

export type LocaleItemContent = Record<SupportedLocale, { name: string; description: string }>;

export interface SeedMenuItem {
  slug: string;
  categorySlug: string;
  basePrice: number;
  imageKey: string;
  isAvailable: boolean;
  isFeatured: boolean;
  sortOrder: number;
  tags: MenuTag[];
  optionGroupKeys: string[];
  translations: LocaleItemContent;
}

export const SEED_DRINK_ITEMS: SeedMenuItem[] = [
  // === 1. CÀ PHÊ VIỆT (6 items) ===
  {
    slug: 'ca-phe-sua-da',
    categorySlug: 'vietnamese-coffee',
    basePrice: 35000,
    imageKey: 'menu-iced-milk-coffee',
    isAvailable: true,
    isFeatured: true,
    sortOrder: 1,
    tags: ['iced', 'bestseller'],
    optionGroupKeys: ['size', 'ice', 'sugar', 'topping'],
    translations: {
      vi: {
        name: 'Cà phê sữa đá phin',
        description: 'Robusta Cầu Đất rang mộc pha phin chậm, quyện sữa đặc béo thơm và đá già.',
      },
      en: {
        name: 'Vietnamese Iced Milk Coffee',
        description: 'Slow phin-dripped Cau Dat Robusta folded into silky condensed milk over clear ice.',
      },
      ja: {
        name: 'ベトナム練乳アイスコーヒー',
        description: 'ダラット産ロブスタをフィンで丁寧に抽出し、練乳と重ねた定番の一杯。',
      },
      zh: {
        name: '越南冰炼乳咖啡',
        description: '慢滴滤萃取的高原罗布斯塔咖啡，融合香浓炼乳与清透冰块。',
      },
      ko: {
        name: '베트남 연유 아이스 커피',
        description: '핀으로 천천히 내린 달랏 로부스타에 달콤한 연유를 더한 클래식 커피.',
      },
      de: {
        name: 'Vietnamesischer Eiskaffee mit Kondensmilch',
        description: 'Langsam im Phin gebrühter Robusta auf samtiger Kondensmilch über klarem Eis.',
      },
      ru: {
        name: 'Вьетнамский кофе со сгущёнкой со льдом',
        description: 'Медленно заваренная в фине робуста с бархатным сгущённым молоком и льдом.',
      },
    },
  },
  {
    slug: 'ca-phe-den-da',
    categorySlug: 'vietnamese-coffee',
    basePrice: 29000,
    imageKey: 'menu-black-coffee',
    isAvailable: true,
    isFeatured: false,
    sortOrder: 2,
    tags: ['iced', 'vegan'],
    optionGroupKeys: ['size', 'ice', 'sugar'],
    translations: {
      vi: {
        name: 'Cà phê đen đá truyền thống',
        description: 'Hương cacao đắng dịu và hậu ngọt thanh từ hạt Robusta chế biến mật ong.',
      },
      en: {
        name: 'Traditional Iced Black Coffee',
        description: 'Honey-processed Robusta brewed slow with cocoa bitterness and a clean sweet finish.',
      },
      ja: {
        name: 'ベトナムブラックアイスコーヒー',
        description: 'ハニー精製のロブスタが香る、ほろ苦くキレのあるブラックコーヒー。',
      },
      zh: {
        name: '传统越南黑冰咖啡',
        description: '蜜处理罗布斯塔慢萃，带有可可苦韵与干净回甘。',
      },
      ko: {
        name: '전통 베트남 블랙 아이스 커피',
        description: '허니 프로세스 로부스타의 깊은 카카오 향과 깔끔한 여운.',
      },
      de: {
        name: 'Traditioneller Schwarzer Eiskaffee',
        description: 'Honigaufbereiteter Robusta mit feiner Kakaonote und klarem Abgang.',
      },
      ru: {
        name: 'Традиционный чёрный кофе со льдом',
        description: 'Робуста медовой обработки с оттенками какао и чистым послевкусием.',
      },
    },
  },
  {
    slug: 'bac-xiu-saigon',
    categorySlug: 'vietnamese-coffee',
    basePrice: 39000,
    imageKey: 'menu-bac-xiu',
    isAvailable: true,
    isFeatured: true,
    sortOrder: 3,
    tags: ['iced', 'bestseller'],
    optionGroupKeys: ['size', 'ice', 'sugar', 'milk', 'topping'],
    translations: {
      vi: {
        name: 'Bạc xỉu Sài Gòn',
        description: 'Sữa tươi ấm hoà sữa đặc béo nhẹ, điểm lớp cà phê phin thơm thoảng trên bề mặt.',
      },
      en: {
        name: 'Saigon Bac Xiu',
        description: 'Velvety fresh and condensed milk crowned with a gentle aromatic layer of phin coffee.',
      },
      ja: {
        name: 'サイゴン・バクシウ',
        description: 'やさしい甘さのミルクに、香り高いベトナムコーヒーをそっと浮かべて。',
      },
      zh: {
        name: '西贡白咖啡',
        description: '温润鲜奶与炼乳打底，轻覆一层醇香滴滤咖啡。',
      },
      ko: {
        name: '사이공 박씨우',
        description: '부드러운 우유와 연유 위에 향긋한 핀 커피를 얹은 라떼.',
      },
      de: {
        name: 'Saigon Bac Xiu',
        description: 'Cremige Milch und Kondensmilch, gekrönt von einer milden Schicht Phin-Kaffee.',
      },
      ru: {
        name: 'Сайгонский Бак Сиу',
        description: 'Нежное молоко со сгущёнкой и лёгким ароматным слоем кофе из фина.',
      },
    },
  },
  {
    slug: 'ca-phe-muoi-hue',
    categorySlug: 'vietnamese-coffee',
    basePrice: 45000,
    imageKey: 'menu-salt-coffee',
    isAvailable: true,
    isFeatured: true,
    sortOrder: 4,
    tags: ['iced', 'bestseller'],
    optionGroupKeys: ['size', 'ice', 'sugar', 'topping'],
    translations: {
      vi: {
        name: 'Cà phê muối Huế',
        description: 'Cà phê phin đậm đà phủ lớp kem muối biển đánh bông mịn, mặn ngọt cân bằng.',
      },
      en: {
        name: 'Hue Salted Cream Coffee',
        description: 'Rich phin coffee topped with whipped sea-salt cream for a poised sweet-savory harmony.',
      },
      ja: {
        name: 'フエ風ソルトクリームコーヒー',
        description: '深煎りコーヒーにふんわり海塩クリームを重ねた、甘じょっぱい調和。',
      },
      zh: {
        name: '顺化海盐奶盖咖啡',
        description: '浓郁越南咖啡覆以绵密海盐奶霜，咸甜平衡顺滑。',
      },
      ko: {
        name: '후에 소금 크림 커피',
        description: '진한 핀 커피 위 부드러운 천일염 크림의 절묘한 단짠 조화.',
      },
      de: {
        name: 'Hue Salzcreme-Kaffee',
        description: 'Kräftiger Phin-Kaffee mit luftiger Meersalz-Sahnehaube in feiner Balance.',
      },
      ru: {
        name: 'Кофе с солёным кремом Хюэ',
        description: 'Насыщенный кофе из фина под воздушной шапкой сливочного крема с морской солью.',
      },
    },
  },
  {
    slug: 'ca-phe-trung-ha-noi',
    categorySlug: 'vietnamese-coffee',
    basePrice: 49000,
    imageKey: 'menu-egg-coffee',
    isAvailable: true,
    isFeatured: false,
    sortOrder: 5,
    tags: ['hot', 'bestseller'],
    optionGroupKeys: ['size', 'sugar'],
    translations: {
      vi: {
        name: 'Cà phê trứng ấm',
        description: 'Lớp kem trứng đánh tay bông mịn như custard ấm nóng phủ trên nền phin đặc.',
      },
      en: {
        name: 'Warm Hanoi Egg Coffee',
        description: 'Hand-whipped warm custard-like egg foam resting over bold phin-brewed coffee.',
      },
      ja: {
        name: '温かいエッグコーヒー',
        description: 'カスタードのように濃厚で軽やかな卵クリームを重ねたハノイ名物。',
      },
      zh: {
        name: '河内热鸡蛋咖啡',
        description: '手工现打绵密如布丁般的蛋奶霜，覆盖于醇厚热咖啡之上。',
      },
      ko: {
        name: '하노이 에그 커피',
        description: '커스터드처럼 진하고 부드러운 에그폼을 올린 따뜻한 커피.',
      },
      de: {
        name: 'Warmer Hanoi-Eierkaffee',
        description: 'Handaufgeschlagener, samtiger Eierschaum auf kräftigem, heißem Phin-Kaffee.',
      },
      ru: {
        name: 'Тёплый ханойский яичный кофе',
        description: 'Взбитый вручную нежный крем-забайоне поверх крепкого горячего кофе.',
      },
    },
  },
  {
    slug: 'ca-phe-cot-dua',
    categorySlug: 'vietnamese-coffee',
    basePrice: 48000,
    imageKey: 'menu-bac-xiu',
    isAvailable: true,
    isFeatured: false,
    sortOrder: 6,
    tags: ['iced', 'vegan'],
    optionGroupKeys: ['size', 'sugar'],
    translations: {
      vi: {
        name: 'Cà phê cốt dừa Bến Tre',
        description: 'Cốt dừa tươi xay mịn mát lạnh kết hợp shot cà phê phin rang vừa thơm dịu.',
      },
      en: {
        name: 'Ben Tre Coconut Coffee',
        description: 'Silky blended coconut cream paired with an aromatic medium-roast Vietnamese coffee pour.',
      },
      ja: {
        name: 'ココナッツスムージーコーヒー',
        description: 'ベンチェ産ココナッツクリームの滑らかな甘みと芳醇なコーヒーの対比。',
      },
      zh: {
        name: '槟椥椰奶冰沙咖啡',
        description: '清甜细腻的鲜榨椰浆冰沙搭配中度烘焙越南咖啡。',
      },
      ko: {
        name: '코코넛 스무디 커피',
        description: '고소한 코코넛 크림 스무디에 깊은 향의 커피를 더한 시그니처.',
      },
      de: {
        name: 'Ben-Tre-Kokosnuss-Kaffee',
        description: 'Cremiges Kokos-Sorbet vereint mit aromatischem vietnamesischem Kaffee.',
      },
      ru: {
        name: 'Кокосовый кофе Бен Че',
        description: 'Нежный взбитый кокосовый крем в сочетании с ароматным вьетнамским кофе.',
      },
    },
  },
  {
    slug: 'cold-brew-cau-dat',
    categorySlug: 'vietnamese-coffee',
    basePrice: 52000,
    imageKey: 'menu-black-coffee',
    isAvailable: true,
    isFeatured: false,
    sortOrder: 7,
    tags: ['iced', 'vegan'],
    optionGroupKeys: ['size', 'ice', 'sugar'],
    translations: {
      vi: {
        name: 'Cold Brew Cầu Đất ủ 18 giờ',
        description: 'Arabica Cầu Đất ủ lạnh 18 tiếng êm mượt, hậu vị mơ khô và cacao dịu nhẹ.',
      },
      en: {
        name: '18-Hour Cau Dat Cold Brew',
        description: 'Cau Dat Arabica cold-steeped for 18 hours — silky body with dried apricot and soft cocoa.',
      },
      ja: {
        name: '水出しコールドブリュー（18時間）',
        description: 'ダラット産アラビカを18時間低温抽出。アプリコットとココアの滑らかな余韻。',
      },
      zh: {
        name: '18小时冷萃高原咖啡',
        description: '大叻阿拉比卡18小时低温冷萃，顺滑细腻，带杏干与可可尾韵。',
      },
      ko: {
        name: '18시간 콜드브루',
        description: '달랏 아라비카를 18시간 저온 추출해 부드러운 살구와 카카오 향을 담았습니다.',
      },
      de: {
        name: '18h Cau-Dat Cold Brew',
        description: '18 Stunden kalt extrahierter Hochland-Arabica mit Aprikosen- und Kakaonote.',
      },
      ru: {
        name: 'Колд-брю Каудат 18 часов',
        description: 'Арабика холодной экстракции 18 часов с мягкими нотами кураги и какао.',
      },
    },
  },

  // === 2. ESPRESSO (7 items) ===
  {
    slug: 'double-espresso',
    categorySlug: 'espresso',
    basePrice: 38000,
    imageKey: 'menu-espresso',
    isAvailable: true,
    isFeatured: false,
    sortOrder: 1,
    tags: ['hot', 'vegan'],
    optionGroupKeys: ['sugar'],
    translations: {
      vi: {
        name: 'Double Espresso',
        description: 'Arabica Lâm Đồng phối Ethiopia rang vừa, crema mịn với hương cam chanh và sô-cô-la.',
      },
      en: {
        name: 'Double Espresso',
        description: 'House blend of Lam Dong & Ethiopian Arabica with velvet crema, citrus, and dark chocolate notes.',
      },
      ja: {
        name: 'ダブルエスプレッソ',
        description: '柑橘とビターチョコの余韻が広がる、自家焙煎アラビカブレンド。',
      },
      zh: {
        name: '双份意式浓缩',
        description: '高原阿拉比卡与埃塞俄比亚拼配，油脂绵密，带有柑橘与黑巧风味。',
      },
      ko: {
        name: '더블 에스프레소',
        description: '시트러스와 다크 초콜릿 노트가 어우러진 하우스 블렌드 에스프레소.',
      },
      de: {
        name: 'Doppelter Espresso',
        description: 'Hausmischung aus Arabica mit samtiger Crema, Zitrus- und Zartbitternoten.',
      },
      ru: {
        name: 'Двойной эспрессо',
        description: 'Авторский бленд арабики с бархатной крема, нотами цитруса и тёмного шоколада.',
      },
    },
  },
  {
    slug: 'americano-komorebi',
    categorySlug: 'espresso',
    basePrice: 42000,
    imageKey: 'menu-black-coffee',
    isAvailable: true,
    isFeatured: false,
    sortOrder: 2,
    tags: ['iced', 'hot', 'vegan'],
    optionGroupKeys: ['size', 'ice', 'sugar'],
    translations: {
      vi: {
        name: 'Americano Komorebi',
        description: 'Hai shot espresso thanh thoát pha nước lọc tinh khiết, vị chua sáng dễ uống.',
      },
      en: {
        name: 'Komorebi Americano',
        description: 'Double espresso lengthened with filtered water for a crisp, tea-like clarity.',
      },
      ja: {
        name: '木漏れ日アメリカーノ',
        description: '澄んだ口当たりと爽やかな酸味が心地よい、軽やかなアメリカーノ。',
      },
      zh: {
        name: '木漏日美式咖啡',
        description: '双份浓缩配以纯净软水，口感澄澈清爽，微带果酸。',
      },
      ko: {
        name: '코모레비 아메리카노',
        description: '깔끔한 산미와 맑은 바디감이 돋보이는 더블 샷 아메리카노.',
      },
      de: {
        name: 'Komorebi Americano',
        description: 'Doppelter Espresso mit gefiltertem Wasser für klare, elegante Leichtigkeit.',
      },
      ru: {
        name: 'Американо Коморэби',
        description: 'Двойной эспрессо с мягкой водой — чистый, лёгкий и освежающий вкус.',
      },
    },
  },
  {
    slug: 'komorebi-latte',
    categorySlug: 'espresso',
    basePrice: 55000,
    imageKey: 'menu-latte',
    isAvailable: true,
    isFeatured: true,
    sortOrder: 3,
    tags: ['hot', 'iced', 'bestseller'],
    optionGroupKeys: ['size', 'ice', 'sugar', 'milk', 'topping'],
    translations: {
      vi: {
        name: 'Caffè Latte',
        description: 'Espresso sánh ngọt hoà cùng sữa đánh micro-foam mịn mượt như lụa.',
      },
      en: {
        name: 'Caffè Latte',
        description: 'Sweet house espresso unified with glossy micro-foamed milk.',
      },
      ja: {
        name: 'カフェラテ',
        description: 'きめ細かなスチームミルクとエスプレッソが溶け合う定番ラテ。',
      },
      zh: {
        name: '经典拿铁',
        description: '香甜意式浓缩与丝滑微奶泡温柔交融。',
      },
      ko: {
        name: '카페 라떼',
        description: '벨벳처럼 부드러운 스팀 밀크와 에스프레소의 균형 잡힌 조화.',
      },
      de: {
        name: 'Caffè Latte',
        description: 'Milder Haus-Espresso vereint mit glänzendem, feinporigem Milchschaum.',
      },
      ru: {
        name: 'Кафе Латте',
        description: 'Мягкий эспрессо в гармонии с шёлковой молочной микропеной.',
      },
    },
  },
  {
    slug: 'flat-white-oat',
    categorySlug: 'espresso',
    basePrice: 58000,
    imageKey: 'menu-oat-latte',
    isAvailable: true,
    isFeatured: false,
    sortOrder: 4,
    tags: ['hot'],
    optionGroupKeys: ['milk', 'sugar'],
    translations: {
      vi: {
        name: 'Flat White',
        description: 'Ristretto đôi đậm vị hạt dẻ, tỷ lệ sữa vừa phải giữ trọn cấu trúc cà phê.',
      },
      en: {
        name: 'Flat White',
        description: 'Double ristretto with toasted hazelnut depth and thin velvety steamed milk.',
      },
      ja: {
        name: 'フラットホワイト',
        description: 'ダブルリストレットのコクを薄くなめらかなフォームミルクで包んで。',
      },
      zh: {
        name: '澳白咖啡',
        description: '双份精萃浓缩凸显坚果香气，配以轻薄丝绒奶泡。',
      },
      ko: {
        name: '플랫 화이트',
        description: '진한 더블 리스트레토와 얇은 벨벳 폼이 어우러진 깊은 맛.',
      },
      de: {
        name: 'Flat White',
        description: 'Doppelter Ristretto mit gerösteter Haselnussnote und feiner Milchtextur.',
      },
      ru: {
        name: 'Флэт Уайт',
        description: 'Двойной ристретто с ореховым оттенком и тонкой бархатной молочной текстурой.',
      },
    },
  },
  {
    slug: 'dirty-espresso',
    categorySlug: 'espresso',
    basePrice: 59000,
    imageKey: 'menu-iced-milk-coffee',
    isAvailable: true,
    isFeatured: true,
    sortOrder: 5,
    tags: ['iced', 'bestseller'],
    optionGroupKeys: ['milk'],
    translations: {
      vi: {
        name: 'Dirty Espresso',
        description: 'Shot ristretto nóng rót trực tiếp lên sữa lạnh 4°C trong ly thuỷ tinh không đá.',
      },
      en: {
        name: 'Dirty Espresso',
        description: 'Hot double ristretto pulled directly over 4°C chilled milk — zero ice, pure contrast.',
      },
      ja: {
        name: 'ダーティーエスプレッソ',
        description: '氷を使わず冷たいミルクへ熱いリストレットを注ぐ、温度差の余韻。',
      },
      zh: {
        name: '脏咖 Dirty',
        description: '不加冰，将热精萃浓缩直接萃取至冰镇鲜奶表面，冷热交织。',
      },
      ko: {
        name: '더티 에스프레소',
        description: '얼음 없이 차가운 우유 위로 뜨거운 리스트레토를 바로 내린 층별 풍미.',
      },
      de: {
        name: 'Dirty Espresso',
        description: 'Heißer Ristretto direkt auf 4 °C gekühlter Milch — ohne Eis, purer Kontrast.',
      },
      ru: {
        name: 'Дёрти Эспрессо',
        description: 'Горячий ристретто поверх ледяного молока без льда — контраст температур и вкуса.',
      },
    },
  },
  {
    slug: 'pour-over-v60',
    categorySlug: 'espresso',
    basePrice: 68000,
    imageKey: 'menu-drip',
    isAvailable: true,
    isFeatured: false,
    sortOrder: 6,
    tags: ['hot', 'iced', 'vegan'],
    optionGroupKeys: ['ice'],
    translations: {
      vi: {
        name: 'Hand Drip V60 (Single Origin)',
        description: 'Hạt Ethiopia Yirgacheffe rang sáng pha thủ công V60, hương hoa nhài và đào trắng.',
      },
      en: {
        name: 'Hand Drip V60 (Single Origin)',
        description: 'Light-roast Ethiopian Yirgacheffe hand-poured via V60 with jasmine and white peach notes.',
      },
      ja: {
        name: 'ハンドドリップ V60',
        description: 'エチオピア浅煎りをV60で丁寧に抽出。ジャスミンと白桃の香り。',
      },
      zh: {
        name: '手冲 V60 单品咖啡',
        description: '浅烘耶加雪菲手冲萃取，绽放茉莉花与白桃清香。',
      },
      ko: {
        name: '핸드드립 V60 싱글 오리진',
        description: '재스민과 백도 향이 피어나는 라이트 로스트 예가체프 핸드드립.',
      },
      de: {
        name: 'Handfilter V60 (Single Origin)',
        description: 'Hell gerösteter Äthiopien Yirgacheffe mit Jasmin- und Pfirsichnoten.',
      },
      ru: {
        name: 'Воронка V60 (Моносорт)',
        description: 'Эфиопия Иргачеффе светлой обжарки с нотами жасмина и белого персика.',
      },
    },
  },
  {
    slug: 'yuzu-espresso-tonic',
    categorySlug: 'espresso',
    basePrice: 65000,
    imageKey: 'menu-citrus-drink',
    isAvailable: true,
    isFeatured: false,
    sortOrder: 7,
    tags: ['iced', 'vegan'],
    optionGroupKeys: ['size', 'ice'],
    translations: {
      vi: {
        name: 'Yuzu Espresso Tonic',
        description: 'Espresso hoa quả rót tầng trên tonic sủi tăm và mứt vỏ thanh yên Kochi.',
      },
      en: {
        name: 'Yuzu Espresso Tonic',
        description: 'Bright espresso floated over crisp tonic water and aromatic Kochi yuzu marmalade.',
      },
      ja: {
        name: '柚子エスプレッソトニック',
        description: '高知県産柚子とトニックの爽快感にエスプレッソを重ねた一杯。',
      },
      zh: {
        name: '柚子浓缩汤力',
        description: '果香浓缩轻浮于清爽汤力水与高知柚子蜜之上。',
      },
      ko: {
        name: '유자 에스프레소 토닉',
        description: '상큼한 고치 유자와 톡 쏘는 토닉워터, 에스프레소의 청량한 만남.',
      },
      de: {
        name: 'Yuzu Espresso Tonic',
        description: 'Fruchtiger Espresso auf spritzigem Tonic mit aromatischer Kochi-Yuzu.',
      },
      ru: {
        name: 'Юдзу Эспрессо Тоник',
        description: 'Яркий эспрессо поверх искристого тоника с ароматным японским юдзу.',
      },
    },
  },

  // === 3. MATCHA & TRÀ NHẬT (7 items) ===
  {
    slug: 'ceremonial-matcha-usucha',
    categorySlug: 'matcha-japanese-tea',
    basePrice: 65000,
    imageKey: 'menu-matcha-whisk',
    isAvailable: true,
    isFeatured: true,
    sortOrder: 1,
    tags: ['hot', 'vegan'],
    optionGroupKeys: ['sugar'],
    translations: {
      vi: {
        name: 'Usucha Matcha Nghi lễ Uji',
        description: 'Bột matcha thu hoạch vụ xuân Uji đánh tay bằng chổi tre chasen, umami sâu, hậu ngọt thanh.',
      },
      en: {
        name: 'Ceremonial Uji Matcha Usucha',
        description: 'First-harvest Uji matcha hand-whisked with bamboo chasen; luminous jade foam and clean umami.',
      },
      ja: {
        name: '宇治抹茶 薄茶',
        description: '一番茶の宇治抹茶を茶筅で点てた、旨みと清らかな余韻。',
      },
      zh: {
        name: '宇治礼仪级薄茶',
        description: '头采宇治抹茶以竹茶筅现刷，泡沫细腻，鲜甘回味悠长。',
      },
      ko: {
        name: '우지 세레모니얼 말차 우스차',
        description: '첫물 우지 말차를 차선으로 직접 격불한 깊은 감칠맛.',
      },
      de: {
        name: 'Zeremonieller Uji-Matcha Usucha',
        description: 'Erstpflückung aus Uji, mit Bambusbesen aufgeschlagen — samtiges Umami.',
      },
      ru: {
        name: 'Церемониальный матча Усутя (Удзи)',
        description: 'Матча первого сбора из Удзи, взбитый бамбуковым венчиком — нежная пена и умами.',
      },
    },
  },
  {
    slug: 'uji-matcha-latte',
    categorySlug: 'matcha-japanese-tea',
    basePrice: 62000,
    imageKey: 'menu-matcha-iced',
    isAvailable: true,
    isFeatured: true,
    sortOrder: 2,
    tags: ['iced', 'hot', 'bestseller'],
    optionGroupKeys: ['size', 'ice', 'sugar', 'milk', 'topping'],
    translations: {
      vi: {
        name: 'Matcha Latte Uji',
        description: 'Matcha Uji xay cối đá nghiền mịn rót tầng trên sữa tươi lạnh hoặc sữa yến mạch.',
      },
      en: {
        name: 'Uji Matcha Latte',
        description: 'Stone-milled Uji matcha poured gently over chilled fresh milk or creamy oat milk.',
      },
      ja: {
        name: '宇治抹茶ラテ',
        description: '石臼挽きの宇治抹茶をミルクに重ねた、穏やかな苦みと甘み。',
      },
      zh: {
        name: '宇治抹茶拿铁',
        description: '石磨宇治抹茶缓注于鲜奶或燕麦奶之上，茶香清雅绵柔。',
      },
      ko: {
        name: '우지 말차 라떼',
        description: '맷돌로 간 우지 말차와 부드러운 우유가 어우러진 시그니처 라떼.',
      },
      de: {
        name: 'Uji Matcha Latte',
        description: 'Steingemahlener Uji-Matcha sanft geschichtet auf gekühlter Milch oder Hafermilch.',
      },
      ru: {
        name: 'Удзи Матча Латте',
        description: 'Матча каменного помола из Удзи на нежном молоке или овсяном напитке.',
      },
    },
  },
  {
    slug: 'hojicha-latte',
    categorySlug: 'matcha-japanese-tea',
    basePrice: 59000,
    imageKey: 'menu-oat-latte',
    isAvailable: true,
    isFeatured: true,
    sortOrder: 3,
    tags: ['hot', 'iced', 'bestseller'],
    optionGroupKeys: ['size', 'ice', 'sugar', 'milk', 'topping'],
    translations: {
      vi: {
        name: 'Hojicha Latte rang than',
        description: 'Trà xanh Kyoto rang chậm dậy mùi gỗ nướng và caramel dịu, ít caffeine, êm bụng.',
      },
      en: {
        name: 'Charcoal-Roasted Hojicha Latte',
        description: 'Slow-roasted Kyoto green tea with toasted cedar and caramel warmth, gently low in caffeine.',
      },
      ja: {
        name: '焙じ茶ラテ',
        description: '京都産ほうじ茶の香ばしい焙煎香とキャラメルのような優しい甘み。',
      },
      zh: {
        name: '炭焙焙茶拿铁',
        description: '京都慢焙焙茶散发烘焙木质与焦糖香气，低因温润。',
      },
      ko: {
        name: '호지차 라떼',
        description: '교토산 로스팅 녹차의 구수한 향과 은은한 캐러멜 여운.',
      },
      de: {
        name: 'Gerösteter Hojicha Latte',
        description: 'Langsam gerösteter Kyoto-Grüntee mit warmen Karamell- und Holznoten.',
      },
      ru: {
        name: 'Ходзитя Латте',
        description: 'Обжаренный зелёный чай из Киото с тёплыми карамельными и древесными нотами.',
      },
    },
  },
  {
    slug: 'matcha-yuzu-sparkling',
    categorySlug: 'matcha-japanese-tea',
    basePrice: 66000,
    imageKey: 'menu-matcha-hot',
    isAvailable: true,
    isFeatured: false,
    sortOrder: 4,
    tags: ['iced', 'vegan'],
    optionGroupKeys: ['size', 'ice', 'sugar'],
    translations: {
      vi: {
        name: 'Matcha Yuzu Soda',
        description: 'Nước ép thanh yên Nhật mát lành, soda sủi nhẹ và tầng matcha đánh bông trên cùng.',
      },
      en: {
        name: 'Matcha Yuzu Sparkler',
        description: 'Bright Kochi yuzu juice and fine sparkling soda crowned with whisked emerald matcha.',
      },
      ja: {
        name: '抹茶柚子ソーダ',
        description: '爽やかな柚子ソーダに鮮やかな抹茶を浮かべた清涼ドリンク。',
      },
      zh: {
        name: '抹茶柚子气泡饮',
        description: '清爽柚子气泡水叠加现刷翡翠抹茶，清新解腻。',
      },
      ko: {
        name: '말차 유자 스파클링',
        description: '청량한 유자 소다 위에 진한 말차를 얹은 상쾌한 음료.',
      },
      de: {
        name: 'Matcha Yuzu Spritzer',
        description: 'Spritziges Yuzu-Soda gekrönt von frisch aufgeschlagenem Matcha.',
      },
      ru: {
        name: 'Матча Юдзу Сода',
        description: 'Искристая содовая с юдзу, увенчанная изумрудным слоем матча.',
      },
    },
  },
  {
    slug: 'genmaicha-kyusu',
    categorySlug: 'matcha-japanese-tea',
    basePrice: 52000,
    imageKey: 'menu-green-tea',
    isAvailable: true,
    isFeatured: false,
    sortOrder: 5,
    tags: ['hot', 'vegan'],
    optionGroupKeys: [],
    translations: {
      vi: {
        name: 'Trà Genmaicha ấm đất Kyusu',
        description: 'Trà xanh Sencha phối gạo lứt rang nổ thơm bùi, phục vụ theo ấm đất Nhật.',
      },
      en: {
        name: 'Kyusu Genmaicha Pot',
        description: 'Toasted brown-rice green tea steeped in a clay kyusu teapot; nutty and soothing.',
      },
      ja: {
        name: '急須淹れ 玄米茶',
        description: '香ばしい炒り玄米と煎茶の優しい調和を急須でお届けします。',
      },
      zh: {
        name: '急须壶玄米茶',
        description: '煎茶佐以烘烤糙米，米香温润，以日式陶壶现泡。',
      },
      ko: {
        name: '교수 겐마이차 (현미녹차)',
        description: '구수한 볶은 현미와 센차의 조화를 다관에 담아 제공합니다.',
      },
      de: {
        name: 'Genmaicha aus der Kyusu-Kanne',
        description: 'Sencha mit geröstetem Naturreis — nussig, mild und aus der Tonkanne serviert.',
      },
      ru: {
        name: 'Гэммайтя в чайнике кюсу',
        description: 'Зелёный чай сэнтя с обжаренным бурым рисом — уютный ореховый аромат.',
      },
    },
  },
  {
    slug: 'sencha-cold-brew',
    categorySlug: 'matcha-japanese-tea',
    basePrice: 54000,
    imageKey: 'menu-green-tea',
    isAvailable: true,
    isFeatured: false,
    sortOrder: 6,
    tags: ['iced', 'vegan'],
    optionGroupKeys: ['size', 'ice'],
    translations: {
      vi: {
        name: 'Sencha ủ lạnh Mizudashi 12 giờ',
        description: 'Trà lá Shizuoka ủ nước lạnh qua đêm giảm chát tối đa, vị ngọt dịu thanh khiết.',
      },
      en: {
        name: '12-Hour Mizudashi Cold Brew Sencha',
        description: 'Shizuoka leaf cold-steeped overnight for luminous sweetness and virtually zero astringency.',
      },
      ja: {
        name: '水出し煎茶（12時間抽出）',
        description: '静岡産煎茶を低温でじっくり抽出した、渋みの少ない澄んだ甘み。',
      },
      zh: {
        name: '12小时冷萃静冈煎茶',
        description: '低温慢萃整夜，去除苦涩，尽显甘甜清鲜。',
      },
      ko: {
        name: '12시간 미즈다시 냉침 센차',
        description: '시즈오카 찻잎을 밤새 냉침해 떫은맛 없이 맑고 달콤한 녹차.',
      },
      de: {
        name: '12h Mizudashi Cold-Brew Sencha',
        description: 'Über Nacht kalt gezogener Shizuoka-Grüntee — mild, klar und ohne Bitterkeit.',
      },
      ru: {
        name: 'Сэнтя холодного настаивания 12ч',
        description: 'Чай из Сидзуоки, настоянный в холодной воде — чистая сладость без терпкости.',
      },
    },
  },
  {
    slug: 'dirty-matcha-espresso',
    categorySlug: 'matcha-japanese-tea',
    basePrice: 68000,
    imageKey: 'menu-matcha-iced',
    isAvailable: false, // Intentionally seeded as out-of-stock to demonstrate sold-out UI state
    isFeatured: false,
    sortOrder: 7,
    tags: ['iced'],
    optionGroupKeys: ['size', 'ice', 'sugar', 'milk'],
    translations: {
      vi: {
        name: 'Dirty Matcha Espresso',
        description: 'Ba tầng hài hoà giữa sữa lạnh, matcha Uji đánh tay và một shot espresso đậm đà.',
      },
      en: {
        name: 'Dirty Matcha Espresso',
        description: 'Three distinct layers of chilled milk, hand-whisked Uji matcha, and a velvet espresso shot.',
      },
      ja: {
        name: 'ダーティー抹茶エスプレッソ',
        description: 'ミルク・宇治抹茶・エスプレッソの三層が織りなす奥行きある味わい。',
      },
      zh: {
        name: '三重奏抹茶浓缩',
        description: '冰牛奶、宇治抹茶与意式浓缩三层渐变，茶咖交融。',
      },
      ko: {
        name: '더티 말차 에스프레소',
        description: '우유, 우지 말차, 에스프레소가 세 층을 이루는 깊은 풍미.',
      },
      de: {
        name: 'Dirty Matcha Espresso',
        description: 'Drei Schichten aus kalter Milch, Uji-Matcha und samtigem Espresso.',
      },
      ru: {
        name: 'Дёрти Матча Эспрессо',
        description: 'Три слоя: холодное молоко, матча Удзи и насыщенный шот эспрессо.',
      },
    },
  },

  // === 4. TRÀ (4 items) ===
  {
    slug: 'peach-oolong-tea',
    categorySlug: 'tea',
    basePrice: 52000,
    imageKey: 'menu-tea-pot',
    isAvailable: true,
    isFeatured: false,
    sortOrder: 1,
    tags: ['iced', 'vegan', 'bestseller'],
    optionGroupKeys: ['size', 'ice', 'sugar', 'topping'],
    translations: {
      vi: {
        name: 'Trà Ô long đào vàng',
        description: 'Ô long Bảo Lộc hương hoa nhẹ kết hợp lát đào ngâm giòn và sả thanh mát.',
      },
      en: {
        name: 'Golden Peach Oolong',
        description: 'Highland Bao Loc oolong infused with orchard peach slices and a whisper of lemongrass.',
      },
      ja: {
        name: '白桃烏龍ティー',
        description: '華やかな高山烏龍茶に瑞々しい桃とレモングラスを添えて。',
      },
      zh: {
        name: '黄金蜜桃乌龙茶',
        description: '高山清香乌龙配清脆蜜桃果肉与淡淡香茅草气息。',
      },
      ko: {
        name: '피치 우롱 티',
        description: '은은한 꽃향의 우롱차에 달콤한 복숭아와 레몬그라스를 더했습니다.',
      },
      de: {
        name: 'Goldpfirsich-Oolong',
        description: 'Hochland-Oolong mit aromatischen Pfirsichscheiben und einem Hauch Zitronengras.',
      },
      ru: {
        name: 'Персиковый улун',
        description: 'Высокогорный улун с дольками сочного персика и лёгкой нотой лемонграсса.',
      },
    },
  },
  {
    slug: 'osmanthus-oolong-cheese',
    categorySlug: 'tea',
    basePrice: 58000,
    imageKey: 'menu-herbal-tea',
    isAvailable: true,
    isFeatured: false,
    sortOrder: 2,
    tags: ['iced'],
    optionGroupKeys: ['size', 'ice', 'sugar', 'topping'],
    translations: {
      vi: {
        name: 'Ô long hoa quế kem cheese',
        description: 'Trà Ô long ướp hoa mộc tê thơm ngọt phủ lớp kem phô mai mặn béo nhẹ.',
      },
      en: {
        name: 'Osmanthus Oolong Cheese Cap',
        description: 'Fragrant osmanthus-scented oolong crowned with light salted cheese foam.',
      },
      ja: {
        name: '金木犀烏龍チーズティー',
        description: '金木犀が香る烏龍茶に、ほのかな塩味のチーズフォームを重ねて。',
      },
      zh: {
        name: '桂花乌龙芝士奶盖',
        description: '金桂窨制乌龙茶，覆盖绵密微咸芝士奶盖。',
      },
      ko: {
        name: '계화 우롱 치즈폼 티',
        description: '향긋한 계화 우롱차 위에 부드러운 솔티드 치즈폼을 올렸습니다.',
      },
      de: {
        name: 'Osmanthus-Oolong mit Käseschaum',
        description: 'Blumiger Osmanthus-Oolong gekrönt von leicht gesalzenem Frischkäseschaum.',
      },
      ru: {
        name: 'Улун с османтусом и сырной пенкой',
        description: 'Ароматный улун с цветами османтуса под нежной солёной сырной пенкой.',
      },
    },
  },
  {
    slug: 'lychee-rose-black-tea',
    categorySlug: 'tea',
    basePrice: 54000,
    imageKey: 'menu-herbal-tea',
    isAvailable: true,
    isFeatured: false,
    sortOrder: 3,
    tags: ['iced', 'vegan'],
    optionGroupKeys: ['size', 'ice', 'sugar', 'topping'],
    translations: {
      vi: {
        name: 'Hồng trà vải hoa hồng',
        description: 'Hồng trà ủ lạnh quyện vải thiều mọng nước và cánh hồng sấy thanh tao.',
      },
      en: {
        name: 'Lychee Rose Cold-Steeped Tea',
        description: 'Cold-steeped black tea layered with sweet lychee fruit and organic rose petals.',
      },
      ja: {
        name: 'ライチローズ紅茶',
        description: '水出し紅茶に瑞々しいライチと薔薇の花びらが香る優雅な一杯。',
      },
      zh: {
        name: '荔枝玫瑰红茶',
        description: '冷萃红茶交织清甜荔枝果肉与淡雅重瓣玫瑰。',
      },
      ko: {
        name: '리치 로즈 홍차',
        description: '냉침 홍차에 달콤한 리치와 은은한 장미 꽃잎을 블렌딩했습니다.',
      },
      de: {
        name: 'Litschi-Rosen-Schwarztee',
        description: 'Kalt gezogener Schwarztee mit saftiger Litschi und feinen Rosenblüten.',
      },
      ru: {
        name: 'Чёрный чай с личи и розой',
        description: 'Чёрный чай холодного заваривания со сладким личи и лепестками роз.',
      },
    },
  },
  {
    slug: 'earl-grey-bergamot-latte',
    categorySlug: 'tea',
    basePrice: 56000,
    imageKey: 'menu-tea-pot',
    isAvailable: true,
    isFeatured: false,
    sortOrder: 4,
    tags: ['hot', 'iced'],
    optionGroupKeys: ['size', 'ice', 'sugar', 'milk'],
    translations: {
      vi: {
        name: 'Trà sữa Earl Grey cam Bergamot',
        description: 'Hồng trà bá tước thơm tinh dầu cam bergamot hoà sữa tươi thanh nhẹ.',
      },
      en: {
        name: 'Bergamot Earl Grey Tea Latte',
        description: 'Fragrant Calabrian bergamot Earl Grey steeped strong and softened with steamed milk.',
      },
      ja: {
        name: 'アールグレイ・ティーラテ',
        description: 'ベルガモット香るアールグレイをミルクで優しく仕立てたロイヤルラテ。',
      },
      zh: {
        name: '伯爵佛手柑鲜奶茶',
        description: '佛手柑伯爵红茶醇香萃出，融入柔滑鲜奶。',
      },
      ko: {
        name: '베르가못 얼그레이 밀크티',
        description: '베르가못 향이 풍부한 얼그레이를 우유에 깊게 우려낸 티 라떼.',
      },
      de: {
        name: 'Earl Grey Bergamotte Latte',
        description: 'Duftender Earl Grey mit Bergamotte, verfeinert mit seidiger Milch.',
      },
      ru: {
        name: 'Эрл Грей Латте с бергамотом',
        description: 'Ароматный чай Эрл Грей с бергамотом и шёлковым молоком.',
      },
    },
  },

  // === 5. ĐỒ UỐNG KHÔNG CAFFEINE (4 items) ===
  {
    slug: 'yuzu-honey-warm',
    categorySlug: 'caffeine-free',
    basePrice: 52000,
    imageKey: 'menu-citrus-drink',
    isAvailable: true,
    isFeatured: false,
    sortOrder: 1,
    tags: ['hot', 'iced', 'caffeine-free', 'vegan'],
    optionGroupKeys: ['size', 'ice', 'sugar'],
    translations: {
      vi: {
        name: 'Trà thanh yên Yuzu mật ong',
        description: 'Mứt thanh yên Kochi ủ mật ong rừng, ấm cổ họng vào buổi sáng hoặc mát dịu với đá.',
      },
      en: {
        name: 'Kochi Yuzu & Wild Honey',
        description: 'Aromatic Japanese yuzu preserve steeped with forest honey — comforting warm or crisp iced.',
      },
      ja: {
        name: '高知柚子とはちみつ',
        description: '香り豊かな高知産柚子茶に優しいはちみつを合わせた温まる一杯。',
      },
      zh: {
        name: '高知柚子蜂蜜饮',
        description: '日本高知柚子蜜搭配百花蜜，温饮润喉、冰饮沁爽。',
      },
      ko: {
        name: '고치 유자 허니 티',
        description: '향긋한 유자청과 야생화 꿀을 블렌딩한 논카페인 음료.',
      },
      de: {
        name: 'Kochi-Yuzu & Waldhonig',
        description: 'Aromatische japanische Yuzu mit mildem Honig — wohltuend heiß oder erfrischend kalt.',
      },
      ru: {
        name: 'Юдзу с лесным мёдом',
        description: 'Ароматный японский юдзу с цветочным мёдом — согревает горячим и освежает со льдом.',
      },
    },
  },
  {
    slug: 'black-sesame-oat-latte',
    categorySlug: 'caffeine-free',
    basePrice: 58000,
    imageKey: 'menu-chocolate',
    isAvailable: true,
    isFeatured: true,
    sortOrder: 2,
    tags: ['hot', 'iced', 'caffeine-free', 'vegan'],
    optionGroupKeys: ['size', 'ice', 'sugar', 'milk'],
    translations: {
      vi: {
        name: 'Mè đen rang sữa yến mạch (Kurogoma)',
        description: 'Mè đen Nhật xay mịn thủ công đánh cùng sữa yến mạch béo bùi, không caffeine.',
      },
      en: {
        name: 'Roasted Black Sesame Oat Latte',
        description: 'Stone-ground Japanese black sesame whisked into creamy oat milk; deeply nutty and caffeine-free.',
      },
      ja: {
        name: '黒ごまオーツラテ',
        description: '香ばしい練り黒ごまとオーツミルクが織りなす、カフェインレスの優しいコク。',
      },
      zh: {
        name: '黑芝麻燕麦拿铁',
        description: '手磨日式焙煎黑芝麻融合醇厚燕麦奶，无咖啡因更安心。',
      },
      ko: {
        name: '흑임자 오트 라떼 (쿠로고마)',
        description: '고소하게 볶은 흑임자 페이스트와 오트 밀크의 담백한 논카페인 라떼.',
      },
      de: {
        name: 'Schwarzer-Sesam-Hafer-Latte',
        description: 'Fein gemahlener gerösteter schwarzer Sesam in cremiger Hafermilch, koffeinfrei.',
      },
      ru: {
        name: 'Латте с чёрным кунжутом на овсяном молоке',
        description: 'Тёртый обжаренный японский чёрный кунжут с овсяным молоком, без кофеина.',
      },
    },
  },
  {
    slug: 'roasted-barley-mugicha',
    categorySlug: 'caffeine-free',
    basePrice: 38000,
    imageKey: 'menu-tea-pot',
    isAvailable: true,
    isFeatured: false,
    sortOrder: 3,
    tags: ['iced', 'hot', 'caffeine-free', 'vegan'],
    optionGroupKeys: ['size', 'ice'],
    translations: {
      vi: {
        name: 'Trà lúa mạch rang Mugicha',
        description: 'Lúa mạch Nhật rang thơm mộc mạc, thanh nhiệt, hoàn toàn không đường và không caffeine.',
      },
      en: {
        name: 'Roasted Barley Mugicha',
        description: 'Wholesome roasted Japanese barley infusion — naturally sweet, zero caffeine, zero sugar.',
      },
      ja: {
        name: '香ばし麦茶',
        description: '六条大麦をじっくり焙煎した、すっきりと喉を潤すカフェインレス茶。',
      },
      zh: {
        name: '日式烘焙大麦茶',
        description: '日本焙煎大麦现泡，清爽解渴，零糖零咖啡因。',
      },
      ko: {
        name: '일본식 구수한 보리차 (무기차)',
        description: '깊게 볶은 보리의 깔끔하고 구수한 논카페인 무당 차.',
      },
      de: {
        name: 'Gerösteter Gerstentee (Mugicha)',
        description: 'Japanischer gerösteter Gerstenaufguss — mild, erfrischend, ganz ohne Koffein.',
      },
      ru: {
        name: 'Ячменный чай Мугитя',
        description: 'Настой обжаренного японского ячменя — освежающий, без сахара и кофеина.',
      },
    },
  },
  {
    slug: 'hibiscus-berry-cooler',
    categorySlug: 'caffeine-free',
    basePrice: 54000,
    imageKey: 'menu-herbal-tea',
    isAvailable: true,
    isFeatured: false,
    sortOrder: 4,
    tags: ['iced', 'caffeine-free', 'vegan'],
    optionGroupKeys: ['size', 'ice', 'sugar'],
    translations: {
      vi: {
        name: 'Trà atiso đỏ & dâu tằm Đà Lạt',
        description: 'Đài hoa hibiscus ủ lạnh cùng mứt dâu tằm Đà Lạt chua thanh, sắc hồng ngọc tự nhiên.',
      },
      en: {
        name: 'Hibiscus & Da Lat Mulberry Cooler',
        description: 'Ruby-hued cold hibiscus steeped with Da Lat mulberry compote — tart, bright, and floral.',
      },
      ja: {
        name: 'ハイビスカス＆桑の実クーラー',
        description: 'ルビー色のハイビスカスにダラット産マルベリーの甘酸っぱさを添えて。',
      },
      zh: {
        name: '洛神花大叻桑葚冰饮',
        description: '冷泡洛神花融合大叻桑葚果酱，酸甜明快、色泽如红宝石。',
      },
      ko: {
        name: '히비스커스 & 달랏 오디 쿨러',
        description: '루비빛 히비스커스에 달랏 오디 콩포트를 더한 상큼한 논카페인 음료.',
      },
      de: {
        name: 'Hibiskus-Maulbeer-Cooler',
        description: 'Rubinroter Hibiskusaufguss mit fruchtigem Maulbeerkompott aus Da Lat.',
      },
      ru: {
        name: 'Гибискус и шелковица Далата',
        description: 'Рубиновый настой каркаде с далатской шелковицей — яркий и освежающий.',
      },
    },
  },
];
