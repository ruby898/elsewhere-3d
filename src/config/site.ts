export type Locale = 'zh' | 'en';

export interface BilingualText {
  zh: string;
  en: string;
}

export interface ProfileAnchor {
  value: BilingualText;
  label: BilingualText;
}

export interface ProfilePillar {
  code: string;
  accentColor: string;
  title: BilingualText;
  description: BilingualText;
  tags: { zh: string[]; en: string[] };
}

export interface ProfileTimelineItem {
  period: string;
  title: BilingualText;
  detail: BilingualText;
}

export interface VillageLandmark {
  id: 'product' | 'ai' | 'self-media';
  zoneId: 'workshop' | 'study' | 'bamboo';
  title: BilingualText;
  locationLabel: BilingualText;
  subtitle: BilingualText;
  accentColor: string;
}

export const SITE_CONFIG = {
  url: 'https://example.com',
  brand: 'Elsewhere',
  author: 'Your Name',
  title: 'Elsewhere — 3D Peach Blossom Spring',
  description: {
    zh: '一座按《桃花源记》意境构筑的可漫步 3D 个人网站，收录作品、实践笔记与创作档案。',
    en: 'A walkable 3D personal site inspired by The Peach Blossom Spring, featuring works, field notes, and a creator archive.',
  },
  avatar: '/images/avatar-demo.svg',
  role: {
    zh: '独立创作者 · 产品开发者',
    en: 'Independent Creator · Product Builder',
  },
  availability: {
    zh: '开放合作与交流',
    en: 'Open to collaborate',
  },
  accountName: {
    zh: 'Elsewhere 创作笔记',
    en: 'Elsewhere Field Notes',
  },
  bio: {
    zh: '你好，我是 Your Name。我在这里展示独立作品，记录产品、AI 工作流与持续创作中的实践。',
    en: 'Hi, I am Your Name. This is where I share independent work and practical notes on products, AI workflows, and sustainable creation.',
  },
  bioLines: {
    zh: [
      '你好，我是 Your Name，很高兴你来到这里。',
      '我喜欢把想法做成清晰、可靠、真正可用的产品。',
      '这座 3D 桃花源收藏着我的作品、方法与持续更新的实践笔记。',
    ],
    en: [
      'Hi, I am Your Name—glad you stopped by.',
      'I enjoy turning ideas into clear, reliable products that people can actually use.',
      'This 3D village collects my work, methods, and evolving field notes.',
    ],
  },
  anchors: [
    {
      value: { zh: '3+', en: '3+' },
      label: { zh: '公开展示的独立作品', en: 'Independent works showcased' },
    },
    {
      value: { zh: '3 类', en: '3' },
      label: { zh: '产品、AI 与内容主题', en: 'Product, AI, and content themes' },
    },
    {
      value: { zh: '持续', en: 'Ongoing' },
      label: { zh: '开放记录与迭代', en: 'Open learning and iteration' },
    },
    {
      value: { zh: '0→1', en: '0→1' },
      label: { zh: '从想法到可用作品', en: 'From idea to working product' },
    },
  ] satisfies ProfileAnchor[],
  pillars: [
    {
      code: '01',
      accentColor: 'var(--domain-product)',
      title: { zh: '独立产品', en: 'Independent Products' },
      description: {
        zh: '把真实需求收敛成轻量、清晰、可持续维护的数字产品。',
        en: 'Turning real needs into focused, maintainable digital products.',
      },
      tags: { zh: ['产品设计', 'Web / App', '持续迭代'], en: ['Product Design', 'Web / App', 'Iteration'] },
    },
    {
      code: '02',
      accentColor: 'var(--domain-ai)',
      title: { zh: 'AI 工作流', en: 'AI Workflows' },
      description: {
        zh: '把重复工作沉淀为可靠的规则、工具与可复用流程。',
        en: 'Converting repeated work into reliable rules, tools, and reusable workflows.',
      },
      tags: { zh: ['自动化', '知识系统', '工程实践'], en: ['Automation', 'Knowledge Systems', 'Engineering'] },
    },
    {
      code: '03',
      accentColor: 'var(--domain-media)',
      title: { zh: '开放创作', en: 'Open Creation' },
      description: {
        zh: '用结构化写作分享真实过程、关键判断与可复用经验。',
        en: 'Sharing real processes, decisions, and reusable lessons through structured writing.',
      },
      tags: { zh: ['实践文章', '创作系统', '开放交流'], en: ['Field Notes', 'Creator Systems', 'Exchange'] },
    },
  ] satisfies ProfilePillar[],
  timeline: [
    {
      period: '现在',
      title: { zh: '独立创作者', en: 'Independent Creator' },
      detail: { zh: '持续发布作品、实践文章与开放模板。', en: 'Publishing products, field notes, and open templates.' },
    },
    {
      period: '近期',
      title: { zh: '产品与 AI 实践', en: 'Product & AI Practice' },
      detail: { zh: '探索更可靠的人机协作与个人工作流。', en: 'Exploring dependable human–AI collaboration and personal workflows.' },
    },
    {
      period: '起点',
      title: { zh: '从一个想法开始', en: 'Starting with an Idea' },
      detail: { zh: '让学习留下可体验、可复用的作品。', en: 'Turning learning into tangible, reusable work.' },
    },
  ] satisfies ProfileTimelineItem[],
  nowUpdated: '2026.12',
  nowItems: [
    { zh: '完善这座 3D 桃花源与内容结构', en: 'Refining this 3D village and its content structure' },
    { zh: '制作新的独立产品原型', en: 'Prototyping a new independent product' },
    { zh: '整理可复用的 AI 工作流', en: 'Documenting reusable AI workflows' },
    { zh: '持续发布实践笔记', en: 'Publishing practical field notes' },
  ] satisfies BilingualText[],
  contacts: {
    email: { label: 'hello@example.com', href: 'mailto:hello@example.com' },
    github: { label: 'your-handle', href: 'https://github.com/your-handle' },
    social: { label: '@your-handle', href: 'https://example.com/social' },
    wechat: { label: 'your-wechat', qr: '/images/qr-demo.svg' },
    officialAccount: { label: 'Elsewhere Notes', qr: '/images/qr-demo.svg' },
    group: { label: 'Elsewhere Community', qr: '/images/qr-demo.svg' },
  },
  villageLandmarks: [
    {
      id: 'product',
      zoneId: 'workshop',
      title: { zh: '独立产品', en: 'Indie Products' },
      locationLabel: { zh: '西 · 田边工坊', en: 'West · Field Workshop' },
      subtitle: { zh: '从想法、设计到交付的产品实践。', en: 'Product practice from idea and design to delivery.' },
      accentColor: '#205ea6',
    },
    {
      id: 'ai',
      zoneId: 'study',
      title: { zh: 'AI 实战笔记', en: 'AI Field Notes' },
      locationLabel: { zh: '东 · 溪边书屋', en: 'East · Lakeside Study' },
      subtitle: { zh: '可靠、透明、可复用的 AI 工作流。', en: 'Dependable, transparent, reusable AI workflows.' },
      accentColor: '#24837b',
    },
    {
      id: 'self-media',
      zoneId: 'bamboo',
      title: { zh: '创作知识库', en: 'Creator Knowledge Base' },
      locationLabel: { zh: '东 · 竹林茶亭', en: 'East · Bamboo Pavilion' },
      subtitle: { zh: 'Markdown 写作、内容系统与长期发布。', en: 'Markdown writing, content systems, and durable publishing.' },
      accentColor: '#d14d41',
    },
  ] satisfies VillageLandmark[],
};

export type SiteConfig = typeof SITE_CONFIG;
