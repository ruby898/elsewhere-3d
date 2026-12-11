import type { Locale } from './content';
import { SITE_CONFIG } from '../config/site';

export interface UiCopy {
  brand: string;
  brandSub: string;
  nav: { posts: string; products: string; about: string };
  navLabel: string;
  skipToContent: string;
  backHome: string;
  theme: { toggle: string; light: string; night: string };
  language: { switchTo: string; current: string };
  footer: { line: string; note: string };
  breadcrumb: { home: string; posts: string; products: string; about: string };
  posts: {
    eyebrow: string;
    title: string;
    description: string;
    all: string;
    filterLabel: string;
    count: (count: number) => string;
    readTime: (time: string) => string;
    empty: string;
    openSeries: string;
  };
  post: {
    published: string;
    readTime: (time: string) => string;
    seriesLabel: string;
    tagsLabel: string;
    related: string;
    relatedEmpty: string;
    backToPosts: string;
    switchLanguage: string;
    counterpartMissing: string;
    endNote: string;
  };
  products: {
    eyebrow: string;
    title: string;
    description: string;
    typeFilter: string;
    statusFilter: string;
    all: string;
    types: Record<'miniprogram' | 'app' | 'web', string>;
    statuses: Record<'launched' | 'incubating' | 'archived', string>;
    techStack: string;
    viewEntry: string;
    empty: string;
    count: (count: number) => string;
  };
  product: {
    backToProducts: string;
    overview: string;
    highlights: string;
    timeline: string;
    techStack: string;
    relatedArticle: string;
    relatedArticleEmpty: string;
    plot: (index: number) => string;
    typeLabel: string;
    statusLabel: string;
    codeLabel: string;
    entryNote: string;
  };
  about: {
    eyebrow: string;
    title: string;
    description: string;
    nowLabel: string;
    artifactsLabel: string;
    artifactsIntro: string;
    contactLabel: string;
    contactIntro: string;
    email: string;
    elsewhere: string;
    elsewhereIntro: string;
    explorePosts: string;
    exploreProducts: string;
    sourceLabel: string;
    sourceText: string;
  };
}

export const UI: Record<Locale, UiCopy> = {
  zh: {
    brand: SITE_CONFIG.brand,
    brandSub: '桃花源',
    nav: { posts: '全部文章', products: '作品图鉴', about: '关于我' },
    navLabel: '主导航',
    skipToContent: '跳到正文',
    backHome: '回到首页',
    theme: { toggle: '切换阅读明暗', light: '宣纸白昼', night: '夜读灯下' },
    language: { switchTo: 'EN', current: '中文' },
    footer: {
      line: '缘溪行，忘路之远近。',
      note: '手作于别处 · Elsewhere',
    },
    breadcrumb: { home: '首页', posts: '全部文章', products: '作品图鉴', about: '关于我' },
    posts: {
      eyebrow: '',
      title: '全部文章',
      description: SITE_CONFIG.description.zh,
      all: '全部',
      filterLabel: '文章分类',
      count: (count) => `共 ${count} 篇`,
      readTime: (time) => `阅读约 ${time}`,
      empty: '这个系列还没有文章，新的笔记正在路上。',
      openSeries: '进入系列',
    },
    post: {
      published: '写于',
      readTime: (time) => `阅读约 ${time}`,
      seriesLabel: '所属系列',
      tagsLabel: '标签',
      related: '同系列其他文章',
      relatedEmpty: '这个系列暂时只有这一篇，下一篇正在路上。',
      backToPosts: '返回全部文章',
      switchLanguage: 'EN',
      counterpartMissing: 'English version is on the way.',
      endNote: '读到这里，不妨去别处再逛逛。',
    },
    products: {
      eyebrow: '',
      title: '作品图鉴',
      description:
        '这里收录了我亲手做过的一系列小工具与产品——大多是从日常真实痛点长出来的念头，小而克制、不靠复杂堆砌取胜。它们有的已经在稳步运行，有的还在反复打磨，也有几件停在了某个阶段，但每一件都记着当时最认真的一次尝试。',
      typeFilter: '产品形态',
      statusFilter: '产品状态',
      all: '全部',
      types: { miniprogram: '小程序', app: 'App', web: '网站' },
      statuses: { launched: '已上线', incubating: '孵化中', archived: '已停更' },
      techStack: '技术栈',
      viewEntry: '查看详情',
      empty: '暂时没有符合条件的作品。',
      count: (count) => `已收录 ${count} 个作品`,
    },
    product: {
      backToProducts: '返回作品图鉴',
      overview: '作品简介',
      highlights: '亮点',
      timeline: '版本演进',
      techStack: '技术栈',
      relatedArticle: '阅读背后的实战文章',
      relatedArticleEmpty: '这个作品的复盘文章还在写。',
      plot: (index) => `第 ${index + 1} 号作品`,
      typeLabel: '类型',
      statusLabel: '状态',
      codeLabel: '编号',
      entryNote: '每一件亲手做出来的作品，都留着当时最真实的思考与手感。',
    },
    about: {
      eyebrow: '',
      title: '关于我',
      description: SITE_CONFIG.bio.zh,
      nowLabel: '近况',
      artifactsLabel: '关于这里与我',
      artifactsIntro: '',
      contactLabel: '联系我',
      contactIntro: '若想聊聊产品、AI 基建或写作，随时来信。',
      email: SITE_CONFIG.contacts.email.label,
      elsewhere: '继续逛逛',
      elsewhereIntro: '顺手翻几篇近期的长文，或者看看这些年做过的小作品。',
      explorePosts: '浏览全部文章',
      exploreProducts: '浏览作品图鉴',
      sourceLabel: '出处印记',
      sourceText: '「林尽水源，便得一山，山有小口，仿佛若有光。」—— 东晋 · 陶渊明《桃花源记》',
    },
  },
  en: {
    brand: SITE_CONFIG.brand,
    brandSub: 'Peach Blossom Spring',
    nav: { posts: 'Articles', products: 'Works', about: 'About' },
    navLabel: 'Primary navigation',
    skipToContent: 'Skip to content',
    backHome: 'Back home',
    theme: { toggle: 'Toggle reading theme', light: 'Rice-paper daylight', night: 'Lamplight night' },
    language: { switchTo: '中文', current: 'EN' },
    footer: {
      line: 'Following the stream, forgetting how far I have come.',
      note: 'Hand-built elsewhere · Elsewhere',
    },
    breadcrumb: { home: 'Home', posts: 'Articles', products: 'Works', about: 'About' },
    posts: {
      eyebrow: '',
      title: 'All Articles',
      description: SITE_CONFIG.description.en,
      all: 'All',
      filterLabel: 'Filter by series',
      count: (count) => `${count} articles`,
      readTime: (time) => `${time} read`,
      empty: 'No articles in this series yet. New notes are on the way.',
      openSeries: 'Open series',
    },
    post: {
      published: 'Written',
      readTime: (time) => `${time} read`,
      seriesLabel: 'Series',
      tagsLabel: 'Tags',
      related: 'More from this series',
      relatedEmpty: 'This series has one article for now; the next one is on the way.',
      backToPosts: 'Back to all articles',
      switchLanguage: '中文',
      counterpartMissing: '中文版正在路上。',
      endNote: 'Thanks for reading—feel free to keep wandering.',
    },
    products: {
      eyebrow: '',
      title: 'Works',
      description:
        'A collection of small, focused tools and products I have built by hand—each born from a real everyday itch rather than feature bloat. Some are live and quietly in use, some are still taking shape, and a few rest at an earlier chapter, each marking an honest attempt worth keeping.',
      typeFilter: 'Type',
      statusFilter: 'Status',
      all: 'All',
      types: { miniprogram: 'Mini-Program', app: 'App', web: 'Web' },
      statuses: { launched: 'Launched', incubating: 'Incubating', archived: 'Archived' },
      techStack: 'Tech stack',
      viewEntry: 'View details',
      empty: 'Nothing matches these filters yet.',
      count: (count) => `${count} works`,
    },
    product: {
      backToProducts: 'Back to works',
      overview: 'Overview',
      highlights: 'Highlights',
      timeline: 'Version evolution',
      techStack: 'Tech stack',
      relatedArticle: 'Read the story behind this app',
      relatedArticleEmpty: 'The retrospective for this work is still being written.',
      plot: (index) => `Work #${index + 1}`,
      typeLabel: 'Type',
      statusLabel: 'Status',
      codeLabel: 'No.',
      entryNote: 'Every shipped product carries honest lessons worth keeping.',
    },
    about: {
      eyebrow: '',
      title: 'About',
      description: SITE_CONFIG.bio.en,
      nowLabel: 'Now',
      artifactsLabel: 'Notes About Me',
      artifactsIntro: '',
      contactLabel: 'Contact',
      contactIntro: 'If you would like to talk products, AI workflows, or writing, feel free to send a note.',
      email: SITE_CONFIG.contacts.email.label,
      elsewhere: 'Keep exploring',
      elsewhereIntro: 'Browse recent long-form writing or take a look at the tools I have built.',
      explorePosts: 'Browse all articles',
      exploreProducts: 'Browse works',
      sourceLabel: 'Origin Stamp',
      sourceText:
        '“The stream ended at the source, and there was a mountain. A small opening in it seemed to glow.” — Tao Yuanming, The Peach Blossom Spring',
    },
  },
};
