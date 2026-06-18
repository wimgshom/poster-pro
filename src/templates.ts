export interface TextLayer {
  type: 'text';
  text: string;
  left: number;
  top: number;
  fontSize: number;
  fontFamily: string;
  fill: string;
  fontWeight: string | number;
  charSpacing?: number;
  textAlign?: 'left' | 'center' | 'right';
  opacity?: number;
  fontStyle?: 'normal' | 'italic';
}

export interface ImageLayer {
  type: 'image';
  src: string; // Base64 或 URL
  left: number;
  top: number;
  scaleX?: number;
  scaleY?: number;
  opacity?: number;
  angle?: number;
  originX?: string;
  originY?: string;
}

export interface PosterTemplate {
  id: string;
  name: string;
  description: string;
  canvas: {
    width: number;
    height: number;
    backgroundColor: string;
    gradient?: {
      type: 'linear' | 'radial';
      colorStops: { offset: number; color: string }[];
      coords: { x1: number; y1: number; x2: number; y2: number };
    };
  };
  layers: (TextLayer | ImageLayer)[];
}

export const PRESET_TEMPLATES: PosterTemplate[] = [
  {
    id: 'modern-city-nights',
    name: '都市夜幕 (Modern City Nights)',
    description: '极具科技感与都市氛围的霓虹暗色海报',
    canvas: {
      width: 800,
      height: 1200,
      backgroundColor: '#090b0e',
      gradient: {
        type: 'linear',
        coords: { x1: 0, y1: 0, x2: 0, y2: 1200 },
        colorStops: [
          { offset: 0, color: '#090b0e' },
          { offset: 0.5, color: '#161920' },
          { offset: 1, color: '#0d0e12' }
        ]
      }
    },
    layers: [
      {
        type: 'text',
        text: 'CITY',
        left: 400,
        top: 250,
        fontSize: 320,
        fontFamily: 'Outfit',
        fill: '#ffffff',
        fontWeight: 'bold',
        opacity: 0.03,
        textAlign: 'center'
      },
      {
        type: 'text',
        text: 'MODERN\nCITY NIGHTS',
        left: 400,
        top: 520,
        fontSize: 76,
        fontFamily: 'Outfit',
        fill: '#ffffff',
        fontWeight: 'bold',
        charSpacing: 50,
        textAlign: 'center'
      },
      {
        type: 'text',
        text: 'L I G H T S',
        left: 400,
        top: 710,
        fontSize: 28,
        fontFamily: 'Inter',
        fill: '#38bdf8',
        fontWeight: '500',
        charSpacing: 120,
        textAlign: 'center'
      },
      {
        type: 'text',
        text: 'An Urban Exploration of the Digital Future\nDEC 15, 2026  |  8:00 PM  |  CITY HALL',
        left: 400,
        top: 920,
        fontSize: 18,
        fontFamily: 'Inter',
        fill: '#94a3b8',
        fontWeight: '400',
        charSpacing: 30,
        textAlign: 'center'
      }
    ]
  },
  {
    id: 'minimalist-art-expo',
    name: '极简画册 (Minimalist Art Expo)',
    description: '充满人文艺术气息的大留白优雅设计',
    canvas: {
      width: 800,
      height: 1200,
      backgroundColor: '#f1f5f9',
    },
    layers: [
     {
        type: 'text',
        text: 'ANNUAL EXHIBITION  2026',
        left: 400,
        top: 150,
        fontSize: 16,
        fontFamily: 'Inter',
        fill: '#475569',
        fontWeight: '600',
        charSpacing: 180,
        textAlign: 'center'
      },
      {
        type: 'text',
        text: '空间与感知',
        left: 400,
        top: 800,
        fontSize: 68,
        fontFamily: 'Noto Serif SC',
        fill: '#0f172a',
        fontWeight: '700',
        charSpacing: 100,
        textAlign: 'center'
      },
      {
        type: 'text',
        text: 'PERCEPTION OF SPACE',
        left: 400,
        top: 900,
        fontSize: 16,
        fontFamily: 'Outfit',
        fill: '#64748b',
        fontWeight: '500',
        charSpacing: 200,
        textAlign: 'center'
      },
      {
        type: 'text',
        text: 'NEW YORK CONTEMPORARY ART GALLERY  /  OCTOBER 10 - NOVEMBER 15',
        left: 400,
        top: 1080,
        fontSize: 12,
        fontFamily: 'Inter',
        fill: '#94a3b8',
        fontWeight: '500',
        charSpacing: 50,
        textAlign: 'center'
      }
    ]
  },
  {
    id: 'summer-jam-gradient',
    name: '落日狂欢 (Summer Jam)',
    description: '亮丽温暖的落日橙粉渐变派对海报',
    canvas: {
      width: 800,
      height: 1200,
      backgroundColor: '#f97316',
      gradient: {
        type: 'linear',
        coords: { x1: 0, y1: 0, x2: 800, y2: 1200 },
        colorStops: [
          { offset: 0, color: '#f43f5e' },
          { offset: 0.6, color: '#f97316' },
          { offset: 1, color: '#eab308' }
        ]
      }
    },
    layers: [
      {
        type: 'text',
        text: 'SUMMER',
        left: 400,
        top: 380,
        fontSize: 160,
        fontFamily: 'Outfit',
        fill: '#ffffff',
        fontWeight: 'bold',
        opacity: 0.15,
        textAlign: 'center'
      },
      {
        type: 'text',
        text: 'SUMMER\nJAM 2026',
        left: 400,
        top: 500,
        fontSize: 90,
        fontFamily: 'Outfit',
        fill: '#ffffff',
        fontWeight: 'bold',
        charSpacing: 20,
        textAlign: 'center'
      },
      {
        type: 'text',
        text: '— — — — — —',
        left: 400,
        top: 730,
        fontSize: 20,
        fontFamily: 'Arial',
        fill: '#ffffff',
        fontWeight: 'normal',
        opacity: 0.7,
        textAlign: 'center'
      },
      {
        type: 'text',
        text: 'LIVE MUSIC  •  DJ SETS  •  CRAFT FOOD',
        left: 400,
        top: 800,
        fontSize: 18,
        fontFamily: 'Inter',
        fill: '#ffffff',
        fontWeight: '600',
        charSpacing: 100,
        textAlign: 'center'
      },
      {
        type: 'text',
        text: 'SATURDAY, JULY 18 / BEACHFRONT AMPHITHEATER\nTICKETS AVAILABLE NOW',
        left: 400,
        top: 920,
        fontSize: 14,
        fontFamily: 'Inter',
        fill: '#ffedd5',
        fontWeight: '500',
        charSpacing: 60,
        textAlign: 'center'
      }
    ]
  },
  {
    id: 'summer-wedding',
    name: '盛夏之约 (Summer Party)',
    description: '优雅迷人的浪漫聚会海报版式',
    canvas: {
      width: 800,
      height: 1000,
      backgroundColor: '#1b251d',
    },
    layers: [
      {
        type: 'text',
        text: 'Touche Artistique Mariage',
        left: 400,
        top: 90,
        fontSize: 26,
        fontFamily: 'Georgia',
        fill: '#f0c27b',
        fontWeight: 'normal',
        fontStyle: 'italic',
        textAlign: 'center'
      },
      {
        type: 'text',
        text: "IT'S A",
        left: 400,
        top: 180,
        fontSize: 32,
        fontFamily: 'Outfit',
        fill: '#f0c27b',
        fontWeight: '600',
        charSpacing: 180,
        textAlign: 'center'
      },
      {
        type: 'text',
        text: 'SUMMER',
        left: 400,
        top: 280,
        fontSize: 110,
        fontFamily: 'Georgia',
        fill: '#f0c27b',
        fontWeight: 'bold',
        textAlign: 'center'
      },
      {
        type: 'text',
        text: 'Party',
        left: 400,
        top: 380,
        fontSize: 120,
        fontFamily: 'Georgia',
        fill: '#f5dca6',
        fontWeight: 'normal',
        fontStyle: 'italic',
        textAlign: 'center'
      },
      {
        type: 'text',
        text: '✦',
        left: 400,
        top: 540,
        fontSize: 26,
        fontFamily: 'Arial',
        fill: '#f0c27b',
        fontWeight: 'normal',
        textAlign: 'center'
      },
      {
        type: 'text',
        text: "There's a certain magic only a\nsummer wedding holds",
        left: 400,
        top: 680,
        fontSize: 22,
        fontFamily: 'Inter',
        fill: '#e5d1b5',
        fontWeight: '500',
        charSpacing: 40,
        textAlign: 'center'
      },
      {
        type: 'text',
        text: '01\\06',
        left: 180,
        top: 880,
        fontSize: 20,
        fontFamily: 'Inter',
        fill: '#f0c27b',
        fontWeight: '600',
        charSpacing: 60,
        textAlign: 'center'
      },
      {
        type: 'text',
        text: '→',
        left: 620,
        top: 880,
        fontSize: 24,
        fontFamily: 'Arial',
        fill: '#f0c27b',
        fontWeight: 'bold',
        textAlign: 'center'
      }
    ]
  },
  {
    id: 'lennox-vintage',
    name: '复古集市 (Lennox Vintage)',
    description: '排版精美的高级画廊质感集市海报版式',
    canvas: {
      width: 800,
      height: 1000,
      backgroundColor: '#1c1916',
    },
    layers: [
      {
        type: 'text',
        text: 'Lennox Vintage',
        left: 400,
        top: 90,
        fontSize: 36,
        fontFamily: 'Georgia',
        fill: '#e6c89c',
        fontWeight: 'normal',
        fontStyle: 'italic',
        textAlign: 'center'
      },
      {
        type: 'text',
        text: 'OCT.\n18 & 19\n11AM - 4PM',
        left: 220,
        top: 360,
        fontSize: 48,
        fontFamily: 'Outfit',
        fill: '#e6c89c',
        fontWeight: 'bold',
        textAlign: 'left'
      },
      {
        type: 'text',
        text: 'TWO DAYS.\n350+ PIECES.\nYOURS FOR THE TAKING.',
        left: 580,
        top: 310,
        fontSize: 18,
        fontFamily: 'Inter',
        fill: '#e6c89c',
        fontWeight: 'bold',
        charSpacing: 60,
        textAlign: 'right'
      },
      {
        type: 'text',
        text: '1263\nHOMER\nSTREET',
        left: 580,
        top: 660,
        fontSize: 48,
        fontFamily: 'Outfit',
        fill: '#e6c89c',
        fontWeight: 'bold',
        textAlign: 'right'
      },
      {
        type: 'text',
        text: 'COME SHOP,\nHANG, AND BUILD\nYOUR FOREVER\nROTATION.',
        left: 220,
        top: 760,
        fontSize: 18,
        fontFamily: 'Inter',
        fill: '#e6c89c',
        fontWeight: 'bold',
        charSpacing: 40,
        textAlign: 'left'
      }
    ]
  },
  {
    id: 'parisian-morning',
    name: '巴黎晨光 (Parisian Morning)',
    description: '法式慵懒时尚感杂志海报排版版式',
    canvas: {
      width: 800,
      height: 1000,
      backgroundColor: '#30221c',
    },
    layers: [
      {
        type: 'text',
        text: 'Parisian',
        left: 540,
        top: 240,
        fontSize: 68,
        fontFamily: 'Georgia',
        fill: '#ffffff',
        fontWeight: 'normal',
        fontStyle: 'italic',
        textAlign: 'right'
      },
      {
        type: 'text',
        text: 'MORNING',
        left: 480,
        top: 350,
        fontSize: 90,
        fontFamily: 'Outfit',
        fill: '#ffffff',
        fontWeight: 'bold',
        textAlign: 'right'
      },
      {
        type: 'text',
        text: 'Choco-strawberry croissant delight',
        left: 280,
        top: 520,
        fontSize: 26,
        fontFamily: 'Georgia',
        fill: '#f3dcc4',
        fontWeight: 'normal',
        fontStyle: 'italic',
        textAlign: 'left'
      }
    ]
  },
  {
    id: 'social-haus',
    name: '社交空间 (Social Haus)',
    description: '极简现代美学，衬线斜体与粗无衬线的经典碰撞',
    canvas: {
      width: 800,
      height: 1200,
      backgroundColor: '#f2eeeb',
    },
    layers: [
      {
        type: 'text',
        text: 'EST. 2019\nSANTA MONICA, CA',
        left: 400,
        top: 410,
        fontSize: 18,
        fontFamily: 'Outfit',
        fill: '#1c1c1c',
        fontWeight: '500',
        charSpacing: 80,
        textAlign: 'center'
      },
      {
        type: 'text',
        text: 'social',
        left: 295,
        top: 520,
        fontSize: 88,
        fontFamily: 'Georgia',
        fill: '#000000',
        fontWeight: 'normal',
        fontStyle: 'italic',
        textAlign: 'center'
      },
      {
        type: 'text',
        text: 'haus.',
        left: 505,
        top: 520,
        fontSize: 88,
        fontFamily: 'Outfit',
        fill: '#000000',
        fontWeight: 'bold',
        textAlign: 'center'
      },
      {
        type: 'text',
        text: 'MARKETING & SOCIAL MEDIA MANAGEMENT\nBY ERIN JOYCE',
        left: 400,
        top: 610,
        fontSize: 16,
        fontFamily: 'Outfit',
        fill: '#2c2c2c',
        fontWeight: 'bold',
        charSpacing: 60,
        textAlign: 'center'
      }
    ]
  },
  {
    id: 'swet-essentials',
    name: '动感轻塑 (SWET Essentials)',
    description: '极简阳光黄配以粗犷字体的运动时尚版式',
    canvas: {
      width: 800,
      height: 1200,
      backgroundColor: '#faf9d7',
    },
    layers: [
      {
        type: 'text',
        text: 'Designed to',
        left: 400,
        top: 610,
        fontSize: 52,
        fontFamily: 'Georgia',
        fill: '#000000',
        fontWeight: 'normal',
        fontStyle: 'italic',
        textAlign: 'center'
      },
      {
        type: 'text',
        text: 'moved with you.',
        left: 400,
        top: 680,
        fontSize: 52,
        fontFamily: 'Georgia',
        fill: '#000000',
        fontWeight: 'normal',
        textAlign: 'center'
      },
      {
        type: 'text',
        text: 'SWET™',
        left: 400,
        top: 790,
        fontSize: 104,
        fontFamily: 'Outfit',
        fill: '#000000',
        fontWeight: 'bold',
        charSpacing: -10,
        textAlign: 'center'
      },
      {
        type: 'text',
        text: 'NATURALLY DERIVED POST-WORKOUT ESSENTIALS\nTHAT WORK AS HARD AS YOU DO.',
        left: 400,
        top: 890,
        fontSize: 14,
        fontFamily: 'Outfit',
        fill: '#1c1c1c',
        fontWeight: 'bold',
        charSpacing: 40,
        textAlign: 'center'
      }
    ]
  },
  {
    id: 'sunshine-padel-club',
    name: '阳光运动 (Sunshine Sport Club)',
    description: '美式复古运动风，深海蓝与米白字体的拼贴美学',
    canvas: {
      width: 800,
      height: 1000,
      backgroundColor: '#15264c',
    },
    layers: [
      {
        type: 'text',
        text: '★  SUNSHINE  ★',
        left: 400,
        top: 250,
        fontSize: 28,
        fontFamily: 'Outfit',
        fill: '#f4eede',
        fontWeight: 'bold',
        charSpacing: 120,
        textAlign: 'center'
      },
      {
        type: 'text',
        text: '☀︎☀︎',
        left: 400,
        top: 310,
        fontSize: 48,
        fontFamily: 'Arial',
        fill: '#f4eede',
        fontWeight: 'normal',
        textAlign: 'center'
      },
      {
        type: 'text',
        text: 'Sport Club',
        left: 400,
        top: 450,
        fontSize: 110,
        fontFamily: 'Georgia',
        fill: '#f4eede',
        fontWeight: 'bold',
        fontStyle: 'italic',
        textAlign: 'center'
      },
      {
        type: 'text',
        text: 'NEW JERSEY',
        left: 400,
        top: 590,
        fontSize: 36,
        fontFamily: 'Outfit',
        fill: '#f4eede',
        fontWeight: 'bold',
        charSpacing: 100,
        textAlign: 'center'
      },
      {
        type: 'text',
        text: 'ESTD. 2026',
        left: 400,
        top: 660,
        fontSize: 18,
        fontFamily: 'Outfit',
        fill: '#f4eede',
        fontWeight: 'bold',
        charSpacing: 60,
        textAlign: 'center'
      },
      {
        type: 'text',
        text: 'Elevate your game. Experience the ultimate padel vibe at our state-of-the-art club, crafted for every player',
        left: 400,
        top: 760,
        fontSize: 14,
        fontFamily: 'Outfit',
        fill: '#b0c2de',
        fontWeight: '500',
        charSpacing: 40,
        textAlign: 'center'
      }
    ]
  },
  {
    id: 'bauhaus-art-expo',
    name: '包豪斯艺术 (Bauhaus Art Expo)',
    description: '经典德式包豪斯复古几何极简主义版式',
    canvas: {
      width: 800,
      height: 1200,
      backgroundColor: '#f0ebdd',
    },
    layers: [
      {
        type: 'text',
        text: '1923',
        left: 280,
        top: 220,
        fontSize: 180,
        fontFamily: 'Outfit',
        fill: '#d63031',
        fontWeight: 'bold',
        charSpacing: -10,
        textAlign: 'center'
      },
      {
        type: 'text',
        text: 'BAUHAUS',
        left: 400,
        top: 400,
        fontSize: 110,
        fontFamily: 'Outfit',
        fill: '#2d3436',
        fontWeight: 'bold',
        charSpacing: 30,
        textAlign: 'center'
      },
      {
        type: 'text',
        text: 'AUSSTELLUNG  WEIMAR',
        left: 400,
        top: 510,
        fontSize: 22,
        fontFamily: 'Outfit',
        fill: '#2d3436',
        fontWeight: 'bold',
        charSpacing: 180,
        textAlign: 'center'
      },
      {
        type: 'text',
        text: '●',
        left: 400,
        top: 760,
        fontSize: 280,
        fontFamily: 'Arial',
        fill: '#0984e3',
        fontWeight: 'normal',
        opacity: 0.9,
        textAlign: 'center'
      },
      {
        type: 'text',
        text: 'STAATLICHES BAUHAUS  •  JULI BIS SEPT',
        left: 400,
        top: 980,
        fontSize: 16,
        fontFamily: 'Outfit',
        fill: '#2d3436',
        fontWeight: 'bold',
        charSpacing: 80,
        textAlign: 'center'
      }
    ]
  }
];
