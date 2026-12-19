import type { SeedMenuItem } from './seed-catalog-drinks.js';

export const SEED_FOOD_ITEMS: SeedMenuItem[] = [
  // === 6. BÁNH NGỌT NHẬT (7 items) ===
  {
    slug: 'azuki-dorayaki',
    categorySlug: 'japanese-pastries',
    basePrice: 42000,
    imageKey: 'menu-castella',
    isAvailable: true,
    isFeatured: false,
    sortOrder: 1,
    tags: ['caffeine-free', 'bestseller'],
    optionGroupKeys: [],
    translations: {
      vi: {
        name: 'Bánh Dorayaki đậu đỏ Hokkaido',
        description: 'Hai lớp vỏ bánh mật ong mềm xốp kẹp nhân đậu đỏ Hokkaido ninh chậm ít ngọt.',
      },
      en: {
        name: 'Hokkaido Red Bean Dorayaki',
        description: 'Pillowy honey-kissed castella pancakes embracing slow-simmered Hokkaido azuki paste.',
      },
      ja: {
        name: '北海道小豆のどら焼き',
        description: 'はちみつ香るしっとり生地で、甘さ控えめの北海道産粒あんを挟みました。',
      },
      zh: {
        name: '北海道红豆铜锣烧',
        description: '松软蜂蜜饼皮夹入慢煮低糖北海道红豆馅。',
      },
      ko: {
        name: '홋카이도 팥 도라야키',
        description: '부드러운 꿀 팬케이크 사이에 천천히 졸인 홋카이도 팥앙금을 채웠습니다.',
      },
      de: {
        name: 'Hokkaido-Azuki-Dorayaki',
        description: 'Luftige Honig-Pfannkuchen gefüllt mit sanft gekochter roter Bohnenpaste.',
      },
      ru: {
        name: 'Дораяки с красной фасолью Хоккайдо',
        description: 'Пышные медовые оладьи с нежной несладкой пастой из бобов адзуки.',
      },
    },
  },
  {
    slug: 'nagasaki-honey-castella',
    categorySlug: 'japanese-pastries',
    basePrice: 48000,
    imageKey: 'menu-castella',
    isAvailable: true,
    isFeatured: false,
    sortOrder: 2,
    tags: ['caffeine-free'],
    optionGroupKeys: [],
    translations: {
      vi: {
        name: 'Bánh bông lan Castella mật ong',
        description: 'Công thức Nagasaki nướng khung gỗ, cốt bánh ẩm mịn cùng lớp đường hạt giòn đáy bánh.',
      },
      en: {
        name: 'Nagasaki Honey Castella',
        description: 'Traditional wooden-frame sponge with fine-grained honey crumb and caramelized zarame sugar base.',
      },
      ja: {
        name: '長崎はちみつカステラ',
        description: 'しっとりきめ細かな生地と、底に敷いたザラメの食感が上品な味わい。',
      },
      zh: {
        name: '长崎蜂蜜长崎蛋糕',
        description: '古法烘焙绵密蛋香，底部点缀清脆粗粒焦糖。',
      },
      ko: {
        name: '나가사키 허니 카스텔라',
        description: '촉촉한 꿀 스펀지 바닥에 바삭한 자라메 설탕이 씹히는 정통 카스텔라.',
      },
      de: {
        name: 'Nagasaki Honig-Castella',
        description: 'Feinporiger japanischer Honigbiskuit mit knusprigem Zarame-Zuckerboden.',
      },
      ru: {
        name: 'Медовая кастелла Нагасаки',
        description: 'Нежнейший японский медовый бисквит с хрустящей сахарной корочкой на дне.',
      },
    },
  },
  {
    slug: 'strawberry-daifuku-mochi',
    categorySlug: 'japanese-pastries',
    basePrice: 45000,
    imageKey: 'menu-mochi',
    isAvailable: true,
    isFeatured: true,
    sortOrder: 3,
    tags: ['caffeine-free', 'bestseller'],
    optionGroupKeys: [],
    translations: {
      vi: {
        name: 'Mochi Daifuku dâu tây Đà Lạt',
        description: 'Vỏ gạo nếp Nhật mỏng dẻo bọc nhân kem đậu trắng và trái dâu tươi mọng nước.',
      },
      en: {
        name: 'Da Lat Strawberry Daifuku Mochi',
        description: 'Gossamer soft rice cake wrapping delicate white-bean paste and a whole fresh strawberry.',
      },
      ja: {
        name: 'いちご大福',
        description: '柔らかな求肥で白あんと瑞々しい完熟いちごを丸ごと包みました。',
      },
      zh: {
        name: '大叻草莓大福麻糬',
        description: '软糯冰皮包裹细腻白豆沙与整颗新鲜草莓。',
      },
      ko: {
        name: '딸기 다이후쿠 모찌',
        description: '얇고 쫀득한 떡 안에 백앙금과 싱싱한 생딸기를 통째로 담았습니다.',
      },
      de: {
        name: 'Erdbeer-Daifuku-Mochi',
        description: 'Hauchzarter Reisteig gefüllt mit heller Bohnenpaste und ganzer frischer Erdbeere.',
      },
      ru: {
        name: 'Моти Дайфуку с клубникой',
        description: 'Тончайшее рисовое тесто с нежной белой пастой и целой свежей клубникой.',
      },
    },
  },
  {
    slug: 'uji-matcha-tiramisu',
    categorySlug: 'japanese-pastries',
    basePrice: 68000,
    imageKey: 'menu-tiramisu',
    isAvailable: true,
    isFeatured: true,
    sortOrder: 4,
    tags: ['bestseller'],
    optionGroupKeys: [],
    translations: {
      vi: {
        name: 'Matcha Tiramisu hộp gỗ Masu',
        description: 'Kem mascarpone béo nhẹ xen lớp bánh ladyfinger thấm trà Uji, rắc bột matcha xanh mướt.',
      },
      en: {
        name: 'Masu Box Uji Matcha Tiramisu',
        description: 'Cloud-light mascarpone layered with Uji matcha-soaked sponge, dusted with vibrant ceremonial tea.',
      },
      ja: {
        name: '枡入り宇治抹茶ティラミス',
        description: '濃厚なマスカルポーネとほろ苦い宇治抹茶が重なる、看板ドルチェ。',
      },
      zh: {
        name: '木枡宇治抹茶提拉米苏',
        description: '轻盈马斯卡彭芝士层叠宇治抹茶手指饼，表面覆满翠绿茶粉。',
      },
      ko: {
        name: '우지 말차 티라미수',
        description: '부드러운 마스카포네 크림과 진한 우지 말차가 어우러진 시그니처 디저트.',
      },
      de: {
        name: 'Uji-Matcha-Tiramisu',
        description: 'Luftige Mascarpone geschichtet mit Matcha-Biskuit, fein bestäubt mit Uji-Matcha.',
      },
      ru: {
        name: 'Тирамису с матча Удзи',
        description: 'Воздушный маскарпоне с бисквитом, пропитанным матча, под изумрудной пудрой чая.',
      },
    },
  },
  {
    slug: 'hojicha-basque-cheesecake',
    categorySlug: 'japanese-pastries',
    basePrice: 72000,
    imageKey: 'menu-cheesecake',
    isAvailable: true,
    isFeatured: false,
    sortOrder: 5,
    tags: ['bestseller'],
    optionGroupKeys: [],
    translations: {
      vi: {
        name: 'Basque Cheesecake Hojicha',
        description: 'Mặt bánh cháy xém thơm mùi đường caramel, tâm bánh mềm tan dậy hương trà rang Kyoto.',
      },
      en: {
        name: 'Hojicha Basque Burnt Cheesecake',
        description: 'Deeply caramelized crust yielding to a molten Kyoto roasted-tea cream cheese center.',
      },
      ja: {
        name: '焙じ茶バスクチーズケーキ',
        description: '香ばしい焼き目ととろける中心に、焙じ茶の豊かな風味が寄り添います。',
      },
      zh: {
        name: '焙茶巴斯克芝士蛋糕',
        description: '焦香微苦外层包裹流心芝士，散发京都焙茶暖香。',
      },
      ko: {
        name: '호지차 바스크 치즈케이크',
        description: '그을린 캐러멜 겉면 속 촉촉하게 녹아내리는 호지차 크림치즈.',
      },
      de: {
        name: 'Hojicha Basque Cheesecake',
        description: 'Karamellisierte Kruste mit cremig-weichem Kern aus geröstetem Kyoto-Hojicha.',
      },
      ru: {
        name: 'Баскский чизкейк с ходзитя',
        description: 'Карамелизованная корочка и тающая серединка с ароматом обжаренного чая.',
      },
    },
  },
  {
    slug: 'yuzu-white-chocolate-tart',
    categorySlug: 'japanese-pastries',
    basePrice: 65000,
    imageKey: 'menu-pastry-cake',
    isAvailable: true,
    isFeatured: false,
    sortOrder: 6,
    tags: ['caffeine-free'],
    optionGroupKeys: [],
    translations: {
      vi: {
        name: 'Tart thanh yên Yuzu',
        description: 'Đế bánh bơ giòn rụm ôm trọn nhân kem yuzu chua dịu và lớp meringue nướng vàng nhẹ.',
      },
      en: {
        name: 'Kochi Yuzu Curd Tart',
        description: 'Crisp almond pâte sucrée filled with luminous yuzu curd and softly torched meringue.',
      },
      ja: {
        name: '高知柚子のタルト',
        description: 'サクサクのタルト生地に爽やかな柚子カードと焼きメレンゲを添えて。',
      },
      zh: {
        name: '高知柚子凝乳塔',
        description: '酥脆杏仁塔壳盛满清新柚子凝乳与微炙蛋白霜。',
      },
      ko: {
        name: '고치 유자 타르트',
        description: '바삭한 타르트지 위에 상큼한 유자 커드와 구운 머랭을 올렸습니다.',
      },
      de: {
        name: 'Kochi-Yuzu-Tarte',
        description: 'Knuspriger Mürbeteig mit feiner Yuzu-Creme und leicht geflämmtem Baiser.',
      },
      ru: {
        name: 'Тарт с кремом юдзу',
        description: 'Хрустящая песочная основа с ярким кремом юдзу и лёгкой обожжённой меренгой.',
      },
    },
  },
  {
    slug: 'black-sesame-choux',
    categorySlug: 'japanese-pastries',
    basePrice: 46000,
    imageKey: 'menu-pastry-cake',
    isAvailable: true,
    isFeatured: false,
    sortOrder: 7,
    tags: ['caffeine-free'],
    optionGroupKeys: [],
    translations: {
      vi: {
        name: 'Bánh su kem mè đen giòn',
        description: 'Vỏ choux craquelin nướng giòn rụm, bơm đầy kem mè đen rang lạnh khi khách gọi.',
      },
      en: {
        name: 'Black Sesame Craquelin Choux',
        description: 'Crackling cookie-crusted choux pastry piped to order with chilled roasted sesame diplomat cream.',
      },
      ja: {
        name: '黒ごまクッキーシュー',
        description: 'ザクザクのシュー皮に、注文ごとに冷たい黒ごまクリームを詰めます。',
      },
      zh: {
        name: '黑芝麻脆皮泡芙',
        description: '酥脆菠萝泡芙外壳，现点现挤冰凉黑芝麻卡仕达奶油。',
      },
      ko: {
        name: '흑임자 크라클린 슈',
        description: '바삭한 쿠키 슈 안에 주문 즉시 차가운 흑임자 크림을 채워드립니다.',
      },
      de: {
        name: 'Schwarzer-Sesam-Craquelin-Windbeutel',
        description: 'Knuspriger Brandteig, frisch gefüllt mit gekühlter Sesam-Diplomatencreme.',
      },
      ru: {
        name: 'Шу кракелин с чёрным кунжутом',
        description: 'Хрустящее заварное пирожное с холодным кремом из обжаренного кунжута.',
      },
    },
  },
  {
    slug: 'matcha-roll-cake',
    categorySlug: 'japanese-pastries',
    basePrice: 58000,
    imageKey: 'menu-pastry-cake',
    isAvailable: true,
    isFeatured: false,
    sortOrder: 8,
    tags: [],
    optionGroupKeys: [],
    translations: {
      vi: {
        name: 'Bánh cuộn Matcha kem tươi Hokkaido',
        description: 'Cốt bánh bông lan matcha Nhật mềm ẩm cuộn kem tươi đánh bông nhẹ thanh.',
      },
      en: {
        name: 'Uji Matcha Hokkaido Cream Roll',
        description: 'Supple Uji matcha chiffon rolled around lightly sweetened Hokkaido fresh whipped cream.',
      },
      ja: {
        name: '宇治抹茶ロールケーキ',
        description: 'ふわふわの抹茶シフォンで北海道生クリームを優しく巻き上げました。',
      },
      zh: {
        name: '宇治抹茶北海道奶油卷',
        description: '松软抹茶戚风卷入轻盈北海道动物鲜奶油。',
      },
      ko: {
        name: '우지 말차 생크림 롤케이크',
        description: '폭신한 말차 시트 안에 홋카이도 생크림을 듬뿍 말아냈습니다.',
      },
      de: {
        name: 'Uji-Matcha-Sahnerolle',
        description: 'Luftiger Matcha-Biskuit gerollt mit feiner Hokkaido-Schlagsahne.',
      },
      ru: {
        name: 'Рулет с матча и сливками Хоккайдо',
        description: 'Нежный бисквит с матча Удзи и лёгкими взбитыми сливками Хоккайдо.',
      },
    },
  },

  // === 7. ĐỒ ĂN NHẸ (5 items) ===
  {
    slug: 'tamago-sando',
    categorySlug: 'light-bites',
    basePrice: 59000,
    imageKey: 'menu-sando',
    isAvailable: true,
    isFeatured: false,
    sortOrder: 1,
    tags: ['caffeine-free', 'bestseller'],
    optionGroupKeys: [],
    translations: {
      vi: {
        name: 'Tamago Sando bánh mì sữa Shokupan',
        description: 'Bánh mì sữa Nhật nướng tại quán, kẹp trứng gà ta đánh béo cùng sốt mayo Kewpie.',
      },
      en: {
        name: 'Classic Tamago Sando',
        description: 'House-baked fluffy shokupan milk bread filled with creamy Kewpie egg salad and soft yolk.',
      },
      ja: {
        name: '自家製たまごサンド',
        description: 'ふわふわの食パンに濃厚なたまごフィリングをたっぷり挟んだ定番軽食。',
      },
      zh: {
        name: '经典玉子烧三明治',
        description: '自制松软生吐司夹入绵密蛋沙拉与溏心蛋。',
      },
      ko: {
        name: '타마고 산도',
        description: '부드러운 쇼쿠판 식빵 사이에 크리미한 에그 샐러드를 듬뿍 채운 샌드위치.',
      },
      de: {
        name: 'Klassisches Tamago Sando',
        description: 'Fluffiges hausgebackenes Milchbrot gefüllt mit cremiger japanischer Eiersalat-Füllung.',
      },
      ru: {
        name: 'Классический Тамаго Сандо',
        description: 'Воздушный японский молочный хлеб с нежным яичным салатом и соусом Кьюпи.',
      },
    },
  },
  {
    slug: 'chicken-katsu-sando',
    categorySlug: 'light-bites',
    basePrice: 79000,
    imageKey: 'menu-sando',
    isAvailable: true,
    isFeatured: false,
    sortOrder: 2,
    tags: ['caffeine-free'],
    optionGroupKeys: [],
    translations: {
      vi: {
        name: 'Chicken Katsu Sando',
        description: 'Ức gà tẩm vụn panko chiên giòn rụm, bắp cải thái sợi mỏng và sốt tonkatsu nhà làm.',
      },
      en: {
        name: 'Crispy Chicken Katsu Sando',
        description: 'Golden panko-crusted chicken cutlet, finely shaved cabbage, and house tonkatsu glaze on milk bread.',
      },
      ja: {
        name: 'チキンカツサンド',
        description: 'サクサクの衣と千切りキャベツ、特製ソースを食パンで挟みました。',
      },
      zh: {
        name: '日式脆鸡排三明治',
        description: '金黄酥脆鸡排配清爽卷心菜丝与自制猪排酱。',
      },
      ko: {
        name: '치킨 가츠 산도',
        description: '바삭한 치킨 가츠와 아삭한 양배추, 특제 소스를 더한 든든한 산도.',
      },
      de: {
        name: 'Knuspriges Chicken Katsu Sando',
        description: 'Goldbraun paniertes Hähnchenkotelett mit feinem Weißkohl und Haus-Tonkatsu-Sauce.',
      },
      ru: {
        name: 'Чикен Кацу Сандо',
        description: 'Хрустящая куриная котлета в панировке панко, тонкая капуста и домашний соус тонкацу.',
      },
    },
  },
  {
    slug: 'ogura-butter-toast',
    categorySlug: 'light-bites',
    basePrice: 55000,
    imageKey: 'menu-toast',
    isAvailable: true,
    isFeatured: false,
    sortOrder: 3,
    tags: ['hot', 'caffeine-free'],
    optionGroupKeys: [],
    translations: {
      vi: {
        name: 'Ogura Toast bơ muối & đậu đỏ',
        description: 'Lát bánh mì Shokupan dày 3cm nướng vàng bơ Pháp, dùng kèm mứt đậu đỏ ấm kiểu Nagoya.',
      },
      en: {
        name: 'Nagoya Ogura Butter Toast',
        description: 'Thick-cut shokupan toasted golden with cultured salted butter and warm sweet red-bean spread.',
      },
      ja: {
        name: '名古屋風 小倉バタートースト',
        description: '厚切りトーストに有塩バターと温かい小倉あんをたっぷり添えて。',
      },
      zh: {
        name: '名古屋红豆黄油厚吐司',
        description: '3厘米厚切生吐司烤至金黄，搭配发酵咸黄油与温热红豆泥。',
      },
      ko: {
        name: '나고야 오구라 버터 토스트',
        description: '도톰한 쇼쿠판 위에 가염 버터와 따뜻한 단팥을 얹은 모닝 토스트.',
      },
      de: {
        name: 'Nagoya Ogura-Butter-Toast',
        description: 'Dick geschnittenes Milchbrot, goldbraun geröstet mit Salzbutter und warmer Azuki-Paste.',
      },
      ru: {
        name: 'Тост Огура с маслом и адзуки',
        description: 'Толстый ломтик поджаренного молочного хлеба с солёным маслом и тёплой пастой адзуки.',
      },
    },
  },
  {
    slug: 'cultured-butter-croissant',
    categorySlug: 'light-bites',
    basePrice: 45000,
    imageKey: 'menu-croissant',
    isAvailable: true,
    isFeatured: false,
    sortOrder: 4,
    tags: ['hot', 'caffeine-free'],
    optionGroupKeys: [],
    translations: {
      vi: {
        name: 'Croissant bơ lên men nướng sáng',
        description: '27 lớp bột ngàn lớp cán bơ Pháp, nướng nóng mỗi sáng, thơm ngậy mà nhẹ xốp.',
      },
      en: {
        name: 'Cultured Butter Croissant',
        description: 'Flaky laminated French-butter pastry baked fresh every morning for crisp golden layers.',
      },
      ja: {
        name: '発酵バタークロワッサン',
        description: '毎朝焼き上げる、外はパリッと中は軽やかな発酵バターの香り。',
      },
      zh: {
        name: '每日现烤发酵黄油可颂',
        description: '法式发酵黄油开酥，每日清晨出炉，层层酥脆奶香四溢。',
      },
      ko: {
        name: '발효 버터 크루아상',
        description: '매일 아침 갓 구워내는 바삭하고 고소한 프랑스산 발효 버터 크루아상.',
      },
      de: {
        name: 'Croissant mit Sauerrahmbutter',
        description: 'Jeden Morgen frisch gebacken aus fein touriertem Butter-Blätterteig.',
      },
      ru: {
        name: 'Круассан на ферментированном масле',
        description: 'Хрустящий слоёный круассан на французском масле, выпекается каждое утро.',
      },
    },
  },
  {
    slug: 'avocado-miso-sourdough',
    categorySlug: 'light-bites',
    basePrice: 75000,
    imageKey: 'menu-toast',
    isAvailable: true,
    isFeatured: false,
    sortOrder: 5,
    tags: ['vegan', 'caffeine-free'],
    optionGroupKeys: [],
    translations: {
      vi: {
        name: 'Sourdough bơ sáp & sốt Miso trắng',
        description: 'Bánh mì men tự nhiên nướng giòn, bơ sáp Đắk Lắk nghiền, sốt miso trắng và mè rang.',
      },
      en: {
        name: 'Avocado & White Miso Sourdough',
        description: 'Crisp naturally leavened toast layered with ripe avocado, white miso dressing, and toasted sesame.',
      },
      ja: {
        name: 'アボカドと白味噌のサワードウトースト',
        description: '香ばしいカンパーニュに完熟アボカドと白味噌ソース、煎りごまを添えて。',
      },
      zh: {
        name: '牛油果白味噌酸种吐司',
        description: '天然酵母酸种面包配绵密牛油果、白味噌酱与烘焙白芝麻。',
      },
      ko: {
        name: '아보카도 화이트 미소 사워도우',
        description: '구운 사워도우 위 부드러운 아보카도와 백된장 드레싱, 볶은 깨의 조화.',
      },
      de: {
        name: 'Avocado-Weißmiso-Sauerteigtoast',
        description: 'Knuspriges Sauerteigbrot mit reifer Avocado, mildem Weißmiso und geröstetem Sesam.',
      },
      ru: {
        name: 'Тартин с авокадо и белым мисо',
        description: 'Хрустящий хлеб на закваске со спелым авокадо, заправкой из белого мисо и кунжутом.',
      },
    },
  },
];

// Combine 28 drinks + 12 food items = 40 items total
export const TOTAL_FOOD_COUNT = SEED_FOOD_ITEMS.length;
