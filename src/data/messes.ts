import {
  DayKey,
  DailyMenuBySlot,
  Mess,
  WeeklySchedule,
} from '../types/mess';

export const ORDERED_DAYS: DayKey[] = [
  'mon',
  'tue',
  'wed',
  'thu',
  'fri',
  'sat',
  'sun',
];

export const DAY_LABELS: Record<DayKey, string> = {
  mon: 'Mon',
  tue: 'Tue',
  wed: 'Wed',
  thu: 'Thu',
  fri: 'Fri',
  sat: 'Sat',
  sun: 'Sun',
};

export function getCurrentDayKey(): DayKey {
  const jsDay = new Date().getDay(); // 0=Sun..6=Sat
  const map: DayKey[] = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
  return map[jsDay] ?? 'mon';
}

export function getMessOpenStatus(mess: Mess): {
  label: string;
  isOpen: boolean;
} {
  const todayKey = getCurrentDayKey();
  const todaySched = mess.weeklySchedule?.[todayKey];
  if (todaySched?.isWeeklyOff) {
    return { label: 'Closed today (Weekly Off)', isOpen: false };
  }
  if (mess.isOpenNow) {
    return { label: 'Open now', isOpen: true };
  }
  const opensAt = todaySched?.lunchOpen || '12:00 PM';
  return { label: `Opens at ${opensAt}`, isOpen: false };
}

function createWeeklySchedule(
  weeklyOffDay?: DayKey,
  lunchOnly = false
): WeeklySchedule {
  const base = (day: DayKey) => ({
    lunchOpen: '12:00 PM',
    lunchClose: '3:00 PM',
    dinnerOpen: lunchOnly ? '—' : '7:30 PM',
    dinnerClose: lunchOnly ? '—' : '10:15 PM',
    isWeeklyOff: day === weeklyOffDay,
  });

  return {
    mon: base('mon'),
    tue: base('tue'),
    wed: base('wed'),
    thu: base('thu'),
    fri: base('fri'),
    sat: base('sat'),
    sun: base('sun'),
  };
}

const IMG = {
  thali1:
    'https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=900&q=80',
  thali2:
    'https://images.unsplash.com/photo-1585937421612-70a008356fbe?auto=format&fit=crop&w=900&q=80',
  thali3:
    'https://images.unsplash.com/photo-1631452180519-c014fe946bc7?auto=format&fit=crop&w=900&q=80',
  curry1:
    'https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?auto=format&fit=crop&w=800&q=80',
  dal: 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=600&q=80',
  roti: 'https://images.unsplash.com/photo-1565557623262-b51c2513a641?auto=format&fit=crop&w=600&q=80',
  biryani:
    'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=800&q=80',
  paneer:
    'https://images.unsplash.com/photo-1631452180539-96aca7d48617?auto=format&fit=crop&w=600&q=80',
  fish: 'https://images.unsplash.com/photo-1626777552726-4a6b54c97e46?auto=format&fit=crop&w=800&q=80',
  sweets:
    'https://images.unsplash.com/photo-1589119908995-c6837fa14848?auto=format&fit=crop&w=600&q=80',
};

function createWeeklyMenus(
  lunchMain: { name: string; desc: string; price: number; isVeg: boolean; img: string },
  dinnerMain: { name: string; desc: string; price: number; isVeg: boolean; img: string },
  altVeg: { name: string; desc: string; price: number }
): Record<DayKey, DailyMenuBySlot> {
  const baseLunch = [
    {
      id: 'l-main',
      name: lunchMain.name,
      description: lunchMain.desc,
      price: lunchMain.price,
      isVeg: lunchMain.isVeg,
      image: lunchMain.img,
      tag: 'Chef Special',
    },
    {
      id: 'l-dal',
      name: 'Homestyle Dal Tadka',
      description: 'Yellow toor dal tempered with roasted cumin, garlic & pure ghee',
      price: 25,
      isVeg: true,
      image: IMG.dal,
    },
    {
      id: 'l-roti',
      name: '3 Phulka Rotis',
      description: 'Soft whole-wheat chapatis brushed lightly with desi ghee',
      price: 24,
      isVeg: true,
      image: IMG.roti,
    },
    {
      id: 'l-rice',
      name: 'Steamed Kolam Rice & Papad',
      description: 'Fluffy kolam rice served with roasted urad papad & pickle',
      price: 20,
      isVeg: true,
      image: IMG.thali2,
    },
  ];

  const baseDinner = [
    {
      id: 'd-main',
      name: dinnerMain.name,
      description: dinnerMain.desc,
      price: dinnerMain.price,
      isVeg: dinnerMain.isVeg,
      image: dinnerMain.img,
      tag: 'Popular',
    },
    {
      id: 'd-sabzi',
      name: altVeg.name,
      description: altVeg.desc,
      price: altVeg.price,
      isVeg: true,
      image: IMG.paneer,
    },
    {
      id: 'd-roti',
      name: '3 Tawa Chapatis',
      description: 'Freshly rolled chakki atta rotis made to order',
      price: 24,
      isVeg: true,
      image: IMG.roti,
    },
    {
      id: 'd-sweet',
      name: 'Gulab Jamun / Chaas',
      description: 'Warm cardamom gulab jamun or spiced buttermilk',
      price: 18,
      isVeg: true,
      image: IMG.sweets,
    },
  ];

  const monMenu: DailyMenuBySlot = {
    lunch: baseLunch,
    dinner: baseDinner,
  };

  const tueMenu: DailyMenuBySlot = {
    lunch: [
      {
        ...baseLunch[0],
        id: 'tue-l-1',
        name: altVeg.name,
        description: altVeg.desc,
        price: altVeg.price,
        isVeg: true,
      },
      baseLunch[1],
      baseLunch[2],
      baseLunch[3],
    ],
    dinner: [
      baseDinner[0],
      {
        id: 'tue-d-2',
        name: 'Jeera Aloo & Green Peas',
        description: 'Baby potatoes tossed with roasted cumin, coriander & turmeric',
        price: 30,
        isVeg: true,
        image: IMG.thali3,
      },
      baseDinner[2],
      baseDinner[3],
    ],
  };

  const wedMenu: DailyMenuBySlot = {
    lunch: baseLunch,
    dinner: [
      {
        id: 'wed-d-1',
        name: 'Dal Khichdi & Kadhi',
        description: 'Comforting ghee dal khichdi served with spiced buttermilk kadhi',
        price: 45,
        isVeg: true,
        image: IMG.thali2,
        tag: 'Midweek Comfort',
      },
      baseDinner[1],
      baseDinner[2],
      baseDinner[3],
    ],
  };

  const thuMenu: DailyMenuBySlot = {
    lunch: [
      !lunchMain.isVeg
        ? { ...baseLunch[0], id: 'th-l-1', tag: 'Thursday Special' }
        : {
            id: 'th-l-1',
            name: 'Rajma Masala Bowl',
            description:
              'Slow-simmered red kidney beans in spiced tomato-ginger gravy',
            price: 42,
            isVeg: true,
            image: IMG.curry1,
            tag: 'Thursday Special',
          },
      baseLunch[1],
      baseLunch[2],
      baseLunch[3],
    ],
    dinner: baseDinner,
  };

  const friMenu: DailyMenuBySlot = {
    lunch: [
      {
        id: 'fr-l-1',
        name: lunchMain.isVeg ? 'Paneer Butter Masala' : 'Homestyle Chicken Curry',
        description: lunchMain.isVeg
          ? 'Soft malai paneer cubes in velvety tomato-cashew gravy'
          : 'Slow-cooked Maharashtrian rassa chicken with freshly ground spices',
        price: lunchMain.isVeg ? 48 : 65,
        isVeg: lunchMain.isVeg,
        image: lunchMain.isVeg ? IMG.paneer : IMG.curry1,
        tag: 'Friday Feast',
      },
      baseLunch[1],
      baseLunch[2],
      baseLunch[3],
    ],
    dinner: baseDinner,
  };

  const satMenu: DailyMenuBySlot = {
    lunch: [
      {
        id: 'sat-l-1',
        name: 'Chole Bhature / Puri Bhaji',
        description: 'Weekend special spiced chickpeas with fluffy golden puris',
        price: 52,
        isVeg: true,
        image: IMG.thali1,
        tag: 'Weekend Special',
      },
      baseLunch[1],
      baseLunch[2],
      baseLunch[3],
    ],
    dinner: baseDinner,
  };

  const sunMenu: DailyMenuBySlot = {
    lunch: [
      {
        ...baseLunch[0],
        id: 'sun-l-1',
        tag: 'Sunday Special',
      },
      baseLunch[1],
      baseLunch[2],
      {
        id: 'sun-l-4',
        name: 'Pulao & Gulab Jamun',
        description: 'Fragrant veg pulao with warm cardamom gulab jamun',
        price: 38,
        isVeg: true,
        image: IMG.sweets,
      },
    ],
    dinner: baseDinner,
  };

  return {
    mon: monMenu,
    tue: tueMenu,
    wed: wedMenu,
    thu: thuMenu,
    fri: friMenu,
    sat: satMenu,
    sun: sunMenu,
  };
}

// Seeded around Kalamboli / Kamothe / Panvel / Kharghar (Navi Mumbai)
// Kalamboli center ~ 19.0355, 73.1025
const RAW_SEEDED_MESSES: Array<Omit<Mess, 'weeklySchedule'>> = [
  {
    id: 'annapurna-home-kitchen',
    name: 'Annapurna Home Kitchen',
    tagline: 'Pure Maharashtrian & North Indian homestyle thalis',
    area: 'Kalamboli, Sector 1E',
    address: 'Plot 42, Near D-Mart Road, Sector 1E, Kalamboli, Navi Mumbai',
    coordinates: { lat: 19.0382, lng: 73.1048 },
    whatsappNumber: '919820411220',
    rating: 4.8,
    reviewCount: 214,
    pricePerMeal: 95,
    monthlyPlanPrice: 2700,
    diet: 'veg',
    categories: ['Home Kitchen', 'Tiffin'],
    isOpenNow: true,
    hasLunch: true,
    hasDinner: true,
    lunchTiming: '12:00 PM – 3:00 PM',
    dinnerTiming: '7:30 PM – 10:15 PM',
    mealPlan: 'Daily / Monthly',
    updatedAgo: 'updated 8 min ago',
    photos: [IMG.thali1, IMG.paneer, IMG.dal],
    menus: createWeeklyMenus(
      {
        name: 'Matar Paneer & Bhakri',
        desc: 'Fresh cottage cheese & green peas in mild onion-tomato masala',
        price: 40,
        isVeg: true,
        img: IMG.paneer,
      },
      {
        name: 'Baingan Bhartha & Pithla',
        desc: 'Smoky roasted brinjal mash paired with traditional besan pithla',
        price: 38,
        isVeg: true,
        img: IMG.thali3,
      },
      {
        name: 'Aloo Gobi Adraki',
        desc: 'Cauliflower & potato florets sautéed with julienned ginger',
        price: 32,
      }
    ),
  },
  {
    id: 'aai-khanaval',
    name: 'Aai Khanaval & Tiffin',
    tagline: 'Authentic Konkani & Varhadi ghar-ka-khana since 2016',
    area: 'Kamothe, Sector 7',
    address: 'Shop 9, Sai Krupa CHS, Sector 7, Kamothe, Navi Mumbai',
    coordinates: { lat: 19.0218, lng: 73.0912 },
    whatsappNumber: '919819223344',
    rating: 4.7,
    reviewCount: 168,
    pricePerMeal: 110,
    monthlyPlanPrice: 3100,
    diet: 'both',
    categories: ['Home Kitchen', 'Tiffin'],
    isOpenNow: true,
    hasLunch: true,
    hasDinner: true,
    lunchTiming: '12:15 PM – 3:15 PM',
    dinnerTiming: '7:45 PM – 10:30 PM',
    mealPlan: 'Daily / Monthly',
    updatedAgo: 'updated 14 min ago',
    photos: [IMG.fish, IMG.thali2, IMG.curry1],
    menus: createWeeklyMenus(
      {
        name: 'Malvani Chicken Rassa',
        desc: 'Tender chicken simmered in roasted coconut & Malvani spice gravy',
        price: 60,
        isVeg: false,
        img: IMG.curry1,
      },
      {
        name: 'Surmai Tawa Fry Plate',
        desc: 'Semolina-crusted kingfish slice with kokum solkadhi',
        price: 75,
        isVeg: false,
        img: IMG.fish,
      },
      {
        name: 'Bharli Vangi',
        desc: 'Stuffed baby brinjals in peanut-sesame-godamasala gravy',
        price: 35,
      }
    ),
  },
  {
    id: 'vidyarthi-bhojanalaya',
    name: 'Vidyarthi Bhojanalaya',
    tagline: 'Wholesome, budget-friendly unlimited student mess',
    area: 'Kalamboli, Steel Market Rd',
    address: '1st Floor, Gurudatta Arcade, Near MGM College, Kalamboli',
    coordinates: { lat: 19.0429, lng: 73.1112 },
    whatsappNumber: '919769881122',
    rating: 4.5,
    reviewCount: 312,
    pricePerMeal: 75,
    monthlyPlanPrice: 2150,
    diet: 'veg',
    categories: ['Student Mess'],
    isOpenNow: true,
    hasLunch: true,
    hasDinner: true,
    lunchTiming: '11:45 AM – 2:45 PM',
    dinnerTiming: '7:15 PM – 10:00 PM',
    mealPlan: 'Daily / Monthly',
    updatedAgo: 'updated 22 min ago',
    photos: [IMG.thali2, IMG.roti, IMG.dal],
    menus: createWeeklyMenus(
      {
        name: 'Chole Masala & Boondi Raita',
        desc: 'Pindi-style spiced chickpeas with chilled cumin boondi raita',
        price: 32,
        isVeg: true,
        img: IMG.thali2,
      },
      {
        name: 'Veg Kolhapuri',
        desc: 'Mixed seasonal veggies in bold roasted red-chilli & sesame gravy',
        price: 35,
        isVeg: true,
        img: IMG.thali1,
      },
      {
        name: 'Palak Paneer',
        desc: 'Silky spinach puree with soft paneer cubes and garlic tadka',
        price: 38,
      }
    ),
  },
  {
    id: 'saffron-dabba-co',
    name: 'Saffron Dabba Co.',
    tagline: 'Low-oil, nutrition-balanced office & home tiffins',
    area: 'Kharghar, Sector 12',
    address: 'B-14, Jalvayu Vihar Marg, Sector 12, Kharghar',
    coordinates: { lat: 19.0485, lng: 73.0684 },
    whatsappNumber: '919820776655',
    rating: 4.9,
    reviewCount: 145,
    pricePerMeal: 125,
    monthlyPlanPrice: 3400,
    diet: 'veg',
    categories: ['Tiffin', 'Home Kitchen'],
    isOpenNow: true,
    hasLunch: true,
    hasDinner: false,
    lunchTiming: '12:00 PM – 3:00 PM',
    dinnerTiming: 'Lunch Tiffin Only',
    mealPlan: 'Monthly Tiffin',
    updatedAgo: 'updated 5 min ago',
    photos: [IMG.thali3, IMG.paneer, IMG.sweets],
    menus: createWeeklyMenus(
      {
        name: 'Quinoa Khichdi & Kadhi',
        desc: 'Light protein-rich khichdi paired with sweet-tangy Gujarati kadhi',
        price: 55,
        isVeg: true,
        img: IMG.thali3,
      },
      {
        name: 'Methi Malai Matar',
        desc: 'Fenugreek leaves & sweet peas in delicate cashew cream',
        price: 48,
        isVeg: true,
        img: IMG.paneer,
      },
      {
        name: 'Moong Dal Palak',
        desc: 'Split green moong simmered with fresh baby spinach',
        price: 35,
      }
    ),
  },
  {
    id: 'panvel-spice-mess',
    name: 'Panvel Spice & Curry',
    tagline: 'Hearty non-veg & veg thalis near Panvel station',
    area: 'New Panvel, Sector 5',
    address: 'Near Orion Mall Lane, Sector 5, New Panvel',
    coordinates: { lat: 18.9945, lng: 73.1195 },
    whatsappNumber: '919833554411',
    rating: 4.6,
    reviewCount: 190,
    pricePerMeal: 115,
    monthlyPlanPrice: 3200,
    diet: 'both',
    categories: ['Student Mess', 'Home Kitchen'],
    isOpenNow: true,
    hasLunch: true,
    hasDinner: true,
    lunchTiming: '12:00 PM – 3:30 PM',
    dinnerTiming: '7:30 PM – 11:00 PM',
    mealPlan: 'Daily / Monthly',
    updatedAgo: 'updated 18 min ago',
    photos: [IMG.biryani, IMG.curry1, IMG.thali1],
    menus: createWeeklyMenus(
      {
        name: 'Homestyle Egg Curry',
        desc: 'Two boiled eggs simmered in caramelized onion-coconut masala',
        price: 48,
        isVeg: false,
        img: IMG.curry1,
      },
      {
        name: 'Dum Chicken Biryani (Half)',
        desc: 'Long-grain basmati layered with marinated chicken & mint',
        price: 70,
        isVeg: false,
        img: IMG.biryani,
      },
      {
        name: 'Paneer Bhurji',
        desc: 'Scrambled fresh paneer sautéed with onions, tomatoes & capsicum',
        price: 42,
      }
    ),
  },
  {
    id: 'mauli-poli-bhaji',
    name: 'Mauli Poli Bhaji Kendra',
    tagline: 'Freshly made puran poli, sabzi & everyday Maharashtrian meals',
    area: 'Kamothe, Sector 19',
    address: 'Shop 4, Ashtavinayak Residency, Sector 19, Kamothe',
    coordinates: { lat: 19.0155, lng: 73.0815 },
    whatsappNumber: '919821339900',
    rating: 4.7,
    reviewCount: 129,
    pricePerMeal: 85,
    monthlyPlanPrice: 2400,
    diet: 'veg',
    categories: ['Home Kitchen', 'Tiffin'],
    isOpenNow: true,
    hasLunch: true,
    hasDinner: true,
    lunchTiming: '11:30 AM – 2:30 PM',
    dinnerTiming: '7:00 PM – 9:45 PM',
    mealPlan: 'Daily / Monthly',
    updatedAgo: 'updated 31 min ago',
    photos: [IMG.roti, IMG.thali1, IMG.sweets],
    menus: createWeeklyMenus(
      {
        name: 'Batata Bhaji & Varan Bhaat',
        desc: 'Turmeric-tempered potato sabzi with comfort varan rice & ghee',
        price: 34,
        isVeg: true,
        img: IMG.thali1,
      },
      {
        name: 'Gavar Chi Bhaji & Zunka',
        desc: 'Cluster beans stir-fry with roasted peanut crush & spiced zunka',
        price: 32,
        isVeg: true,
        img: IMG.thali3,
      },
      {
        name: 'Puran Poli (2 pcs)',
        desc: 'Sweet jaggery-chana dal stuffed flatbread with warm milk',
        price: 45,
      }
    ),
  },
  {
    id: 'campus-plates-kharghar',
    name: 'Campus Plates Mess',
    tagline: 'Clean, hygienic student dining with Sunday feast specials',
    area: 'Kharghar, Sector 7',
    address: 'Near Bharati Vidyapeeth Gate, Sector 7, Kharghar',
    coordinates: { lat: 19.0312, lng: 73.0598 },
    whatsappNumber: '919920114477',
    rating: 4.4,
    reviewCount: 256,
    pricePerMeal: 80,
    monthlyPlanPrice: 2300,
    diet: 'both',
    categories: ['Student Mess'],
    isOpenNow: false,
    hasLunch: true,
    hasDinner: true,
    lunchTiming: '12:00 PM – 2:30 PM',
    dinnerTiming: '7:30 PM – 10:00 PM',
    mealPlan: 'Daily / Monthly',
    updatedAgo: 'updated 45 min ago',
    photos: [IMG.curry1, IMG.thali2, IMG.roti],
    menus: createWeeklyMenus(
      {
        name: 'Kadai Paneer',
        desc: 'Cottage cheese tossed with bell peppers & crushed coriander seeds',
        price: 42,
        isVeg: true,
        img: IMG.paneer,
      },
      {
        name: 'Butter Chicken Bowl',
        desc: 'Char-grilled chicken tikka in creamy tomato makhani sauce',
        price: 62,
        isVeg: false,
        img: IMG.curry1,
      },
      {
        name: 'Bhindi Do Pyaza',
        desc: 'Crispy okra sautéed with caramelized onions & amchur',
        price: 30,
      }
    ),
  },
  {
    id: 'swad-gharguti-kalamboli',
    name: 'Swad Gharguti Khanaval',
    tagline: 'Small-batch family kitchen cooking 40 fresh tiffins daily',
    area: 'Kalamboli, Sector 11',
    address: 'Flat 102, Trimurti Heights, Sector 11, Kalamboli',
    coordinates: { lat: 19.0318, lng: 73.1128 },
    whatsappNumber: '919867442288',
    rating: 4.9,
    reviewCount: 98,
    pricePerMeal: 100,
    monthlyPlanPrice: 2850,
    diet: 'veg',
    categories: ['Home Kitchen', 'Tiffin'],
    isOpenNow: true,
    hasLunch: true,
    hasDinner: true,
    lunchTiming: '12:15 PM – 2:45 PM',
    dinnerTiming: '7:30 PM – 9:45 PM',
    mealPlan: 'Daily / Monthly',
    updatedAgo: 'updated 10 min ago',
    photos: [IMG.paneer, IMG.thali3, IMG.dal],
    menus: createWeeklyMenus(
      {
        name: 'Kaju Masala & Jeera Rice',
        desc: 'Roasted cashews in rich onion-tomato gravy with fragrant jeera rice',
        price: 46,
        isVeg: true,
        img: IMG.paneer,
      },
      {
        name: 'Shev Bhaji & Bajra Bhakri',
        desc: 'Khandeshi spicy black-masala gravy topped with crisp besan shev',
        price: 38,
        isVeg: true,
        img: IMG.thali3,
      },
      {
        name: 'Tondli Batata',
        desc: 'Ivy gourd & diced potatoes tempered with mustard & curry leaves',
        price: 30,
      }
    ),
  },
  {
    id: 'coastal-spice-panvel',
    name: 'Coastal Spice Mess',
    tagline: 'Fresh coastal fish thalis & homestyle veg combos',
    area: 'Panvel, Takka Colony',
    address: 'Plot 18, Takka Colony, Near ST Stand, Panvel',
    coordinates: { lat: 18.9882, lng: 73.1121 },
    whatsappNumber: '919820998811',
    rating: 4.5,
    reviewCount: 174,
    pricePerMeal: 120,
    monthlyPlanPrice: 3300,
    diet: 'non-veg',
    categories: ['Home Kitchen'],
    isOpenNow: true,
    hasLunch: true,
    hasDinner: true,
    lunchTiming: '12:00 PM – 3:30 PM',
    dinnerTiming: '7:30 PM – 10:30 PM',
    mealPlan: 'Daily Only',
    updatedAgo: 'updated 26 min ago',
    photos: [IMG.fish, IMG.biryani, IMG.curry1],
    menus: createWeeklyMenus(
      {
        name: 'Bangda Curry & Rice',
        desc: 'Tangy coconut-kokum mackerel curry with steamed ukda rice',
        price: 68,
        isVeg: false,
        img: IMG.fish,
      },
      {
        name: 'Mutton Sukka Plate',
        desc: 'Dry-roasted spiced mutton with fresh grated coconut & coriander',
        price: 85,
        isVeg: false,
        img: IMG.curry1,
      },
      {
        name: 'Masala Prawns',
        desc: 'Coastal-spiced prawns tossed with onions & curry leaves',
        price: 78,
      }
    ),
  },
];

export const SEEDED_MESSES: Mess[] = RAW_SEEDED_MESSES.map((m, idx) => ({
  ...m,
  weeklySchedule: createWeeklySchedule(
    idx === 3 ? 'sun' : idx === 6 ? 'wed' : undefined,
    !m.hasDinner
  ),
}));

export function getNormalizedOwnerCredential(messName: string): {
  email: string;
  password: string;
} {
  const firstWord = messName
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, '')
    .split(/\s+/)[0] || 'owner';
  const email = `${firstWord}@gmail.com`;
  return { email, password: email };
}
