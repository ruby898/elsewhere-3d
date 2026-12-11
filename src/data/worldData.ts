import { SITE_CONFIG, type BilingualText } from '../config/site';

export type { BilingualText, Locale } from '../config/site';
export type ThemeMode = 'day' | 'night';
export type SeriesId = 'product' | 'ai' | 'self-media';
export type ZoneId =
  | 'entrance'
  | 'hub'
  | 'my-house'
  | 'fields'
  | 'workshop'
  | 'study'
  | 'bamboo'
  | 'pier'
  | 'future-path';

export interface SeriesConfig {
  id: SeriesId;
  zoneId: ZoneId;
  title: BilingualText;
  locationLabel: BilingualText;
  subtitle: BilingualText;
  accentColor: string;
}

export interface WorldArticle {
  slug: string;
  series: SeriesId;
  subSeries?: string;
  title: string;
  summary: string;
  date: string;
  readTime: string;
  tags: string[];
}

export const SUB_SERIES_ORDER: Record<SeriesId, readonly string[]> = {
  product: ['作品展示'],
  ai: ['站点定制'],
  'self-media': ['写作与部署'],
};

export type ProductType = 'miniprogram' | 'app' | 'web';
export type ProductStatus = 'launched' | 'incubating' | 'archived';

export interface ProductItem {
  id: string;
  code: string;
  name: BilingualText;
  tagline: BilingualText;
  type: ProductType;
  status: ProductStatus;
  plotIndex: number;
  techStack: string[];
  highlights: BilingualText[];
  timeline: { version: string; note: BilingualText }[];
  relatedArticleSlug?: string;
  screenshots?: string[];
  accentColor: string;
}

export interface HouseArtifact {
  id: string;
  icon: string;
  name: BilingualText;
  content: BilingualText;
  reveal?: {
    showLabel: BilingualText;
    hideLabel: BilingualText;
    answer: BilingualText;
  };
}

export interface NeighborNote { id: string; zh: string; en: string }

export interface CollectibleMark {
  id: string;
  title: BilingualText;
  hint: BilingualText;
  story: BilingualText;
  position: [number, number, number];
}

export interface ZoneWaypoint {
  id: ZoneId;
  name: BilingualText;
  shortTag: BilingualText;
  position: [number, number, number];
  mapPos: { x: number; y: number };
}

export const ZONE_WAYPOINTS: ZoneWaypoint[] = [
  { id: 'entrance', name: { zh: '桃源外境', en: 'Outer Grove' }, shortTag: { zh: '外境', en: 'Grove' }, position: [5.05, 0, 40.8], mapPos: { x: 50, y: 88 } },
  { id: 'hub', name: { zh: '村口大树', en: 'Ancient Tree Hub' }, shortTag: { zh: '大树', en: 'Hub' }, position: [0, 0, 3], mapPos: { x: 50, y: 50 } },
  { id: 'my-house', name: { zh: '创作者小屋', en: 'Creator Cottage' }, shortTag: { zh: '屋子', en: 'House' }, position: [-2, 0, -14], mapPos: { x: 46, y: 12 } },
  { id: 'fields', name: { zh: '良田', en: 'Fields' }, shortTag: { zh: '良田', en: 'Fields' }, position: [-15, 0, -2], mapPos: { x: 18, y: 44 } },
  { id: 'workshop', name: { zh: '田边工坊', en: 'Field Workshop' }, shortTag: { zh: '工坊', en: 'Craft' }, position: [-10.2, 0, 4.2], mapPos: { x: 25, y: 54 } },
  { id: 'study', name: { zh: '溪边书屋', en: 'Lakeside Study' }, shortTag: { zh: '书屋', en: 'Study' }, position: [19, 0, -9], mapPos: { x: 78, y: 28 } },
  { id: 'bamboo', name: { zh: '竹林茶亭', en: 'Bamboo Pavilion' }, shortTag: { zh: '竹亭', en: 'Bamboo' }, position: [20, 0, 8], mapPos: { x: 80, y: 64 } },
  { id: 'pier', name: { zh: '问津渡口', en: 'Ferry Pier' }, shortTag: { zh: '渡口', en: 'Pier' }, position: [-8, 0, 11], mapPos: { x: 32, y: 70 } },
  { id: 'future-path', name: { zh: '林深幽径', en: 'Deepwood Trail' }, shortTag: { zh: '幽径', en: 'Trail' }, position: [26, 0, -1], mapPos: { x: 88, y: 46 } },
];

export const SERIES_LIST: SeriesConfig[] = SITE_CONFIG.villageLandmarks;

export const PRODUCTS: ProductItem[] = [
  {
    id: 'demo-01', code: '01', type: 'web', status: 'launched', plotIndex: 0,
    name: { zh: '山间天气卡', en: 'Mountain Weather Card' },
    tagline: { zh: '一张安静、清晰的本地天气信息卡。', en: 'A calm, focused local weather card.' },
    techStack: ['Astro', 'TypeScript', 'SVG'],
    highlights: [
      { zh: '响应式信息布局，适配手机与桌面', en: 'Responsive information layout for mobile and desktop' },
      { zh: '轻量静态输出，无客户端数据依赖', en: 'Lightweight static output without client-side data dependencies' },
    ],
    timeline: [{ version: 'v1.0', note: { zh: '完成首个公开演示版本', en: 'Published the first public demo' } }],
    relatedArticleSlug: 'demo-add-works',
    screenshots: ['/images/products/demo-01/01-home.svg', '/images/products/demo-01/02-detail.svg'],
    accentColor: '#24837b',
  },
  {
    id: 'demo-02', code: '02', type: 'app', status: 'incubating', plotIndex: 1,
    name: { zh: '林间专注钟', en: 'Forest Focus Timer' },
    tagline: { zh: '用自然节奏组织专注与休息。', en: 'A nature-inspired rhythm for focus and rest.' },
    techStack: ['React', 'Local Storage', 'PWA'],
    highlights: [
      { zh: '离线可用并保留本地专注记录', en: 'Works offline and keeps focus history locally' },
      { zh: '克制的动效与无干扰界面', en: 'Restrained motion and a distraction-free interface' },
    ],
    timeline: [{ version: 'v0.8', note: { zh: '正在打磨离线体验', en: 'Refining the offline experience' } }],
    relatedArticleSlug: 'demo-customize-world',
    screenshots: ['/images/products/demo-02/01-timer.svg', '/images/products/demo-02/02-stats.svg'],
    accentColor: '#205ea6',
  },
  {
    id: 'demo-03', code: '03', type: 'web', status: 'launched', plotIndex: 2,
    name: { zh: '竹简阅读器', en: 'Bamboo Notes Reader' },
    tagline: { zh: '将 Markdown 笔记整理成舒适的静态阅读站。', en: 'A comfortable static reading site for Markdown notes.' },
    techStack: ['Astro Content', 'Markdown', 'Static Hosting'],
    highlights: [
      { zh: '内容集合校验与自动路由', en: 'Validated content collections and automatic routes' },
      { zh: 'SEO、RSS 与站点地图开箱即用', en: 'SEO, RSS, and sitemap included' },
    ],
    timeline: [{ version: 'v1.0', note: { zh: '开放静态部署模板', en: 'Released the static deployment template' } }],
    relatedArticleSlug: 'demo-markdown-deploy',
    screenshots: ['/images/products/demo-03/01-library.svg', '/images/products/demo-03/02-article.svg'],
    accentColor: '#d14d41',
  },
];

export const HOUSE_ARTIFACTS: HouseArtifact[] = [
  {
    id: 'bamboo-slips',
    icon: '📜',
    name: { zh: '案头竹简', en: 'Desk Bamboo Slips' },
    content: SITE_CONFIG.bio,
  },
  {
    id: 'warm-wine',
    icon: '🍶',
    name: { zh: '温酒陶壶', en: 'Warm Wine Pot' },
    content: {
      zh: '写代码最魔幻的瞬间：昨天怎么改都报错，今天什么也没动它自己跑通了——为了怕它反悔，现在连一行注释都不敢多删。',
      en: 'Most magical moment in coding: broken all day yesterday, works today with zero changes—now I am afraid to even delete a comment.',
    },
  },
  {
    id: 'craft-box',
    icon: '📐',
    name: { zh: '墨斗与尺', en: 'Ink Line & Ruler' },
    content: {
      zh: '先定规则和界面，重复工作交给 AI，上线前一定亲自把关键流程走一遍——工具跑得再快，细节还是人眼靠谱。',
      en: 'Set rules and UI first, let AI accelerate the build, then verify every key flow yourself—fast tools still need a human eye.',
    },
  },
  {
    id: 'ink-scroll',
    icon: '🗺️',
    name: { zh: '水墨行迹图', en: 'Ink Journey Scroll' },
    content: {
      zh: '墙上挂着三个示例作品：山间天气卡、林间专注钟、竹简阅读器——换成你自己的项目，就能长出一片真正的良田。',
      en: 'Three demo works pinned to the wall—Weather Card, Focus Timer, and Notes Reader. Swap them out to grow your own showcase.',
    },
  },
  {
    id: 'book-chest',
    icon: '🪵',
    name: { zh: '旧书箧', en: 'Old Book Chest' },
    content: {
      zh: '箱底夹着一道小考题：渔人划船去桃花源，静水船速每小时 6 里、水速 2 里。逆水进洞 6 里，回程顺水原路返回 6 里，往返一共划了多久？',
      en: 'A quick riddle tucked inside: A fisherman rows at 6 li/h in still water against a 2 li/h current—6 li upstream to the cave and 6 li back downstream. Total rowing time?',
    },
    reveal: {
      showLabel: { zh: '看答案', en: 'Show Answer' },
      hideLabel: { zh: '收起答案', en: 'Hide Answer' },
      answer: {
        zh: '不是 2 小时，是 2 小时 15 分钟！逆水速度 4 里/时划 1.5 小时，顺水速度 8 里/时划 0.75 小时，水速可不会直接抵消哦。',
        en: 'Not 2 hours—it is 2 hours 15 minutes! 6÷4 = 1.5h upstream plus 6÷8 = 0.75h downstream. The current never cancels out.',
      },
    },
  },
  {
    id: 'oil-lamp',
    icon: '🕯️',
    name: { zh: '窗边油灯', en: 'Windowsill Oil Lamp' },
    content: {
      zh: SITE_CONFIG.nowItems.map((item) => item.zh).join('；'),
      en: SITE_CONFIG.nowItems.map((item) => item.en).join('; '),
    },
  },
  {
    id: 'vermilion-seal',
    icon: '🟥',
    name: { zh: '朱红私印', en: 'Vermilion Seal' },
    content: {
      zh: '陶渊明写《桃花源记》，收尾一句是「后遂无问津者」。不如把村子搬进浏览器——既然翻到了窗台这枚印章，算你逛得很仔细。',
      en: 'Tao Yuanming ended Peach Blossom Spring saying “none ever sought the ford again.” Moving the village into a browser fixes that—finding this seal means you look closely.',
    },
  },
];

export const NOW_WINE_STATUS: BilingualText = {
  zh: SITE_CONFIG.nowItems.map((item) => item.zh).join('；'),
  en: SITE_CONFIG.nowItems.map((item) => item.en).join('; '),
};

export const DRYING_BOOK_QUOTES: NeighborNote[] = [
  { id: 'q1', zh: '「先把目标与边界说清楚，再让工具替你加速。」', en: '“Set the goal and boundaries first, then let tools accelerate the work.”' },
  { id: 'q2', zh: '「个人网站不必讨好算法，只需要像你自己。」', en: '“A personal site need not please an algorithm; it only needs to feel like you.”' },
  { id: 'q3', zh: '「每一件发布过的作品，都是值得保留的一块良田。」', en: '“Every shipped work is a field worth keeping.”' },
  { id: 'q4', zh: '「写下关键判断，经验才会在时间里复利。」', en: '“Write down key decisions so experience can compound over time.”' },
];

export const KNOCK_DOOR_REPLIES: NeighborNote[] = [
  { id: 'k1', zh: '（咚咚咚）「主人去田里照看作品了，晚些再来饮茶吧。」', en: '(Knock knock) “The host is tending the works in the fields. Come back for tea later.”' },
  { id: 'k2', zh: '（咚咚咚）「听说竹林茶亭旁藏着渔人留下的记号。」', en: '(Knock knock) “A fisherman’s mark is said to hide near the bamboo pavilion.”' },
  { id: 'k3', zh: '（咚咚咚）「院口的小猫最爱晒太阳，轻轻摸摸它吧。」', en: '(Knock knock) “The cat by the yard loves the sun—give it a gentle tap.”' },
];

export const COLLECTIBLE_MARKS: CollectibleMark[] = [
  { id: 'mark-entrance', title: { zh: '洞口落英志', en: 'Cave Steps Mark' }, hint: { zh: '南边山洞石阶东侧的草丛里。', en: 'In the grass east of the southern cave steps.' }, story: { zh: '穿过狭窄山洞，眼前便豁然开朗。欢迎来到这座安静的数字院落。', en: 'Step through the narrow cave and the view opens into this quiet digital retreat.' }, position: [3.4, 0.55, 10.8] },
  { id: 'mark-tree', title: { zh: '古树秋千志', en: 'Ancient Swing Mark' }, hint: { zh: '村口大树背面的草丛里。', en: 'Behind the central ancient tree.' }, story: { zh: '走累了就在树下停一停，清楚的思路常从暂停中长出来。', en: 'Rest beneath the tree; clear ideas often grow from a pause.' }, position: [2.6, 0.55, -2.5] },
  { id: 'mark-fields', title: { zh: '良田禾穗志', en: 'Golden Harvest Mark' }, hint: { zh: '西边梯田与工坊之间。', en: 'Between the western terraces and workshop.' }, story: { zh: '每块梯田都代表一件作品，记录从想法到发布的过程。', en: 'Each terrace represents a work and its path from idea to release.' }, position: [-19.5, 0.55, 4.5] },
  { id: 'mark-bamboo', title: { zh: '竹径茶烟志', en: 'Bamboo Tea Mark' }, hint: { zh: '东边竹林茶亭后方。', en: 'Behind the eastern bamboo pavilion.' }, story: { zh: '把想法写下来并理成体系，时间会让它们长成复利。', en: 'Write ideas down and organize them; time turns them into compounding craft.' }, position: [24.5, 0.55, 11] },
  { id: 'mark-pier', title: { zh: '问津渡口志', en: 'Ferry Pier Mark' }, hint: { zh: '南边渡口栈桥尽头。', en: 'At the end of the southern ferry pier.' }, story: { zh: '小舟停在渡口，院门也一直敞着。欢迎继续探索与交流。', en: 'The boat waits at the pier and the door stays open. Keep exploring and say hello.' }, position: [-10.5, 0.55, 14.5] },
];
