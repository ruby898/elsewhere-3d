import React, { useEffect, useMemo, useState } from 'react';
import {
  X,
  ExternalLink,
  Smartphone,
  ArrowRight,
  Sparkles,
  Search,
  Mail,
  ChevronLeft,
  ChevronRight,
  Copy,
  Check,
  BookOpen,
  Cpu,
  Feather,
  LayoutGrid,
  User,
  Calendar,
  Clock,
  Coffee,
  Wrench,
  Map as MapIcon,
  Archive,
  Flame,
  Stamp,
  Lock,
  Users,
} from 'lucide-react';
import {
  COLLECTIBLE_MARKS,
  HOUSE_ARTIFACTS,
  PRODUCTS,
  SERIES_LIST,
  SUB_SERIES_ORDER,
  type Locale,
  type ProductStatus,
  type SeriesId,
  type WorldArticle,
} from '../../../data/worldData';
import { ABOUT_PROFILE } from '../../../data/aboutProfile';
import { SITE_CONFIG } from '../../../config/site';

type LucideIconComponent = React.ComponentType<{ className?: string; style?: React.CSSProperties }>;

const SERIES_ICON_MAP: Record<SeriesId, LucideIconComponent> = {
  product: Smartphone,
  ai: Cpu,
  'self-media': Feather,
};

// Harmonized Flexoki same-luminance domain colors (consistent with global.css)
const SERIES_TONE_MAP: Record<SeriesId, string> = {
  product: '#205ea6',
  ai: '#24837b',
  'self-media': '#d14d41',
};

const HOUSE_ARTIFACT_ICONS: Record<string, LucideIconComponent> = {
  'bamboo-slips': User,
  'warm-wine': Coffee,
  'craft-box': Wrench,
  'ink-scroll': MapIcon,
  'book-chest': Archive,
  'oil-lamp': Flame,
  'vermilion-seal': Stamp,
};

function ModalTitleBadge({
  icon: Icon,
  color,
  size = 'md',
}: {
  icon: LucideIconComponent;
  color: string;
  size?: 'sm' | 'md';
}) {
  const boxCls = size === 'sm' ? 'size-7 rounded-lg' : 'size-8 rounded-xl';
  const iconCls = size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4';
  return (
    <span
      className={`grid shrink-0 place-items-center border ${boxCls}`}
      style={{
        backgroundColor: `${color}14`,
        borderColor: `${color}28`,
        color,
      }}
      aria-hidden="true"
    >
      <Icon className={iconCls} />
    </span>
  );
}

export function HouseReadingCard({ locale, artifactId, cardRef, onSelect }: {
  locale: Locale;
  artifactId: string;
  cardRef?: React.RefObject<HTMLElement | null>;
  onSelect: (id: string | null) => void;
}) {
  const index = HOUSE_ARTIFACTS.findIndex(artifact => artifact.id === artifactId);
  const artifact = HOUSE_ARTIFACTS[index];
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    setRevealed(false);
  }, [artifactId]);

  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onSelect(null);
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [onSelect]);

  if (!artifact) return null;

  const step = (offset: number) => {
    const next = (index + offset + HOUSE_ARTIFACTS.length) % HOUSE_ARTIFACTS.length;
    onSelect(HOUSE_ARTIFACTS[next].id);
  };
  const pagerBtn =
    'grid size-6 cursor-pointer place-items-center rounded-full text-[var(--ink-secondary)] transition hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)]';
  const showOnLeft = artifact.id === 'craft-box' || artifact.id === 'ink-scroll' || artifact.id === 'book-chest';

  return (
    <section
      ref={cardRef}
      className={`house-reading-card${showOnLeft ? ' house-reading-card-left' : ''} rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-card)]/96 text-[var(--ink-primary)] shadow-[0_18px_44px_-22px_rgba(0,0,0,0.28)] backdrop-blur-md`}
      aria-labelledby="house-artifact-title"
      lang={locale}
    >
      <div className="flex items-center justify-between gap-3">
        <h2
          id="house-artifact-title"
          aria-live="polite"
          className="inline-flex items-center gap-2 font-serif-cn text-[16px] font-semibold leading-snug text-[var(--ink-primary)]"
        >
          <ModalTitleBadge
            icon={HOUSE_ARTIFACT_ICONS[artifact.id] ?? Sparkles}
            color="#24837b"
            size="sm"
          />
          <span>{artifact.name[locale]}</span>
        </h2>
        <button
          type="button"
          onClick={() => onSelect(null)}
          className="grid size-7 shrink-0 cursor-pointer place-items-center rounded-full text-[var(--ink-secondary)] transition hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)]"
          aria-label={locale === 'zh' ? '关闭器物详情' : 'Close artifact details'}
        >
          <X aria-hidden="true" className="size-4" />
        </button>
      </div>

      <p className="mt-3.5 text-[13.5px] leading-[1.85] text-[var(--ink-body)]">
        {artifact.content[locale]}
      </p>

      {artifact.reveal && (
        <div className="mt-3">
          <button
            type="button"
            onClick={() => setRevealed(prev => !prev)}
            className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[var(--accent-action-border)] bg-[var(--accent-action-soft)] px-3 py-1 text-[11.5px] font-medium text-[var(--accent-action)] transition hover:brightness-95"
          >
            <span>{revealed ? artifact.reveal.hideLabel[locale] : artifact.reveal.showLabel[locale]}</span>
          </button>
          {revealed && (
            <p className="mt-2.5 rounded-xl border border-[var(--border-soft)] bg-[var(--bg-paper)] px-3 py-2.5 text-[12.5px] leading-[1.75] text-[var(--ink-primary)]">
              {artifact.reveal.answer[locale]}
            </p>
          )}
        </div>
      )}

      <div className="mt-4 flex items-center justify-between gap-2 border-t border-[var(--border-soft)] pt-3.5">
        <div className="inline-flex items-center gap-1 rounded-full border border-[var(--border-soft)] bg-[var(--bg-paper)] p-0.5">
          <button
            type="button"
            className={pagerBtn}
            onClick={() => step(-1)}
            aria-label={locale === 'zh' ? '上一件器物' : 'Previous artifact'}
          >
            <ChevronLeft aria-hidden="true" className="size-3.5" />
          </button>
          <span className="px-1 font-mono text-[11px] tabular-nums text-[var(--ink-secondary)]">
            {index + 1} / {HOUSE_ARTIFACTS.length}
          </span>
          <button
            type="button"
            className={pagerBtn}
            onClick={() => step(1)}
            aria-label={locale === 'zh' ? '下一件器物' : 'Next artifact'}
          >
            <ChevronRight aria-hidden="true" className="size-3.5" />
          </button>
        </div>

        <a
          href="/about/"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 rounded-full bg-[var(--ink-primary)] px-3 py-1.5 text-[11.5px] font-medium text-[var(--bg-paper)] transition hover:opacity-90"
        >
          <span>{locale === 'zh' ? '关于屋主' : 'About the Host'}</span>
          <ArrowRight aria-hidden="true" className="size-3" />
        </a>
      </div>
    </section>
  );
}

export type ActiveOverlay =
  | null
  | { kind: 'series'; seriesId: SeriesId | 'all' }
  | { kind: 'fields'; productId?: string; status?: ProductStatus }
  | { kind: 'direct'; tab?: DirectTab; scrollToContact?: boolean }
  | { kind: 'collectibles' };

interface OverlaysProps {
  overlay: ActiveOverlay;
  locale: Locale;
  articles: WorldArticle[];
  collectedIds: string[];
  onClose: () => void;
  onOpenOverlay: (next: ActiveOverlay) => void;
}

type DirectTab = 'products' | 'posts' | 'about';

const STATUS_LABELS = {
  launched: { zh: '已上线', en: 'Launched', color: '#059669' },
  incubating: { zh: '孵化中', en: 'Incubating', color: '#d97706' },
  archived: { zh: '已停更', en: 'Archived', color: '#6f6f68' },
} as const;

function WeChatLogo({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M8.691 2.188C3.891 2.188 0 5.476 0 9.53c0 2.212 1.17 4.203 3.002 5.55a.59.59 0 0 1 .213.665l-.39 1.48c-.019.07-.048.141-.048.213c0 .163.13.295.29.295a.33.33 0 0 0 .167-.054l1.903-1.114a.86.86 0 0 1 .717-.098a10.2 10.2 0 0 0 2.837.403c.276 0 .543-.027.811-.05c-.857-2.578.157-4.972 1.932-6.446c1.703-1.415 3.882-1.98 5.853-1.838c-.576-3.583-4.196-6.348-8.596-6.348M5.785 5.991c.642 0 1.162.529 1.162 1.18a1.17 1.17 0 0 1-1.162 1.178A1.17 1.17 0 0 1 4.623 7.17c0-.651.52-1.18 1.162-1.18zm5.813 0c.642 0 1.162.529 1.162 1.18a1.17 1.17 0 0 1-1.162 1.178a1.17 1.17 0 0 1-1.162-1.178c0-.651.52-1.18 1.162-1.18m5.34 2.867c-1.797-.052-3.746.512-5.28 1.786c-1.72 1.428-2.687 3.72-1.78 6.22c.942 2.453 3.666 4.229 6.884 4.229c.826 0 1.622-.12 2.361-.336a.72.72 0 0 1 .598.082l1.584.926a.3.3 0 0 0 .14.047c.134 0 .24-.111.24-.247c0-.06-.023-.12-.038-.177l-.327-1.233a.6.6 0 0 1-.023-.156a.49.49 0 0 1 .201-.398C23.024 18.48 24 16.82 24 14.98c0-3.21-2.931-5.837-6.656-6.088V8.89c-.135-.01-.27-.027-.407-.03zm-2.53 3.274c.535 0 .969.44.969.982a.976.976 0 0 1-.969.983a.976.976 0 0 1-.969-.983c0-.542.434-.982.97-.982zm4.844 0c.535 0 .969.44.969.982a.976.976 0 0 1-.969.983a.976.976 0 0 1-.969-.983c0-.542.434-.982.969-.982" />
    </svg>
  );
}

function XiaohongshuLogo({ className = 'h-7 w-7' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M22.405 9.879c.002.016.01.02.07.019h.725a.797.797 0 0 0 .78-.972a.794.794 0 0 0-.884-.618a.795.795 0 0 0-.692.794c0 .101-.002.666.001.777m-11.509 4.808c-.203.001-1.353.004-1.685.003a2.5 2.5 0 0 1-.766-.126a.025.025 0 0 0-.03.014L7.7 16.127a.025.025 0 0 0 .01.032c.111.06.336.124.495.124c.66.01 1.32.002 1.981 0q.017 0 .023-.015l.712-1.545a.025.025 0 0 0-.024-.036zM.477 9.91c-.071 0-.076.002-.076.01l-.01.08c-.027.397-.038.495-.234 3.06c-.012.24-.034.389-.135.607c-.026.057-.033.042.003.112c.046.092.681 1.523.787 1.74c.008.015.011.02.017.02c.008 0 .033-.026.047-.044q.219-.282.371-.606c.306-.635.44-1.325.486-1.706c.014-.11.021-.22.03-.33l.204-2.616l.022-.293c.003-.029 0-.033-.03-.034zm7.203 3.757a1.4 1.4 0 0 1-.135-.607c-.004-.084-.031-.39-.235-3.06a.4.4 0 0 0-.01-.082c-.004-.011-.052-.008-.076-.008h-1.48c-.03.001-.034.005-.03.034l.021.293q.114 1.473.233 2.946c.05.4.186 1.085.487 1.706c.103.215.223.419.37.606c.015.018.037.051.048.049c.02-.003.742-1.642.804-1.765c.036-.07.03-.055.003-.112m3.861-.913h-.872a.126.126 0 0 1-.116-.178l1.178-2.625a.025.025 0 0 0-.023-.035l-1.318-.003a.148.148 0 0 1-.135-.21l.876-1.954a.025.025 0 0 0-.023-.035h-1.56q-.017 0-.024.015l-.926 2.068c-.085.169-.314.634-.399.938a.5.5 0 0 0-.02.191a.46.46 0 0 0 .23.378a1 1 0 0 0 .46.119h.59c.041 0-.688 1.482-.834 1.972a.5.5 0 0 0-.023.172a.47.47 0 0 0 .23.398c.15.092.342.12.475.12l1.66-.001q.017 0 .023-.015l.575-1.28a.025.025 0 0 0-.024-.035m-6.93-4.937H3.1a.032.032 0 0 0-.034.033c0 1.048-.01 2.795-.01 6.829c0 .288-.269.262-.28.262h-.74c-.04.001-.044.004-.04.047c.001.037.465 1.064.555 1.263c.01.02.03.033.051.033c.157.003.767.009.938-.014c.153-.02.3-.06.438-.132c.3-.156.49-.419.595-.765c.052-.172.075-.353.075-.533q.003-3.495-.007-6.991a.03.03 0 0 0-.032-.032zm11.784 6.896q-.002-.02-.024-.022h-1.465c-.048-.001-.049-.002-.05-.049v-4.66c0-.072-.005-.07.07-.07h.863c.08 0 .075.004.075-.074V8.393c0-.082.006-.076-.08-.076h-3.5c-.064 0-.075-.006-.075.073v1.445c0 .083-.006.077.08.077h.854c.075 0 .07-.004.07.07v4.624c0 .095.008.084-.085.084c-.37 0-1.11-.002-1.304 0c-.048.001-.06.03-.06.03l-.697 1.519s-.014.025-.008.036s.013.008.058.008q2.622.003 5.243.002c.03-.001.034-.006.035-.033zm4.177-3.43q0 .021-.02.024c-.346.006-.692.004-1.037.004q-.021-.003-.022-.024q-.006-.651-.01-1.303c0-.072-.006-.071.07-.07l.733-.003c.041 0 .081.002.12.015c.093.025.16.107.165.204c.006.431.002 1.153.001 1.153m2.67.244a1.95 1.95 0 0 0-.883-.222h-.18c-.04-.001-.04-.003-.042-.04V10.21q.001-.198-.025-.394a1.8 1.8 0 0 0-.153-.53a1.53 1.53 0 0 0-.677-.71a2.2 2.2 0 0 0-1-.258c-.153-.003-.567 0-.72 0c-.07 0-.068.004-.068-.065V7.76c0-.031-.01-.041-.046-.039H17.93s-.016 0-.023.007q-.008.008-.008.023v.546c-.008.036-.057.015-.082.022h-.95c-.022.002-.028.008-.03.032v1.481c0 .09-.004.082.082.082h.913c.082 0 .072.128.072.128v1.148s.003.117-.06.117h-1.482c-.068 0-.06.082-.06.082v1.445s-.01.068.064.068h1.457c.082 0 .076-.006.076.079v3.225c0 .088-.007.081.082.081h1.43c.09 0 .082.007.082-.08v-3.27c0-.029.006-.035.033-.035l2.323-.003a.7.7 0 0 1 .28.061a.46.46 0 0 1 .274.407c.008.395.003.79.003 1.185c0 .259-.107.367-.33.367h-1.218c-.023.002-.029.008-.028.033q.276.655.57 1.303a.05.05 0 0 0 .04.026c.17.005.34.002.51.003c.15-.002.517.004.666-.01a2 2 0 0 0 .408-.075c.59-.18.975-.698.976-1.313v-1.981q.001-.191-.034-.38c0 .078-.029-.641-.724-.998" />
    </svg>
  );
}

function GitHubLogo({ className = 'h-[17px] w-[17px]' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
    </svg>
  );
}

function CopyCodeButton({
  value,
  label,
  copiedLabel,
}: {
  value: string;
  label: string;
  copiedLabel: string;
}) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={() => {
        navigator.clipboard?.writeText(value).catch(() => {});
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1800);
      }}
      className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full border border-[var(--border-soft)] bg-[var(--bg-paper)] px-3 py-1.5 text-xs font-medium text-[var(--ink-primary)] transition hover:border-[var(--accent-action-border)]"
    >
      {copied ? <Check className="h-3.5 w-3.5 text-[var(--status-live)]" /> : <Copy className="h-3.5 w-3.5 opacity-65" />}
      <span>{copied ? copiedLabel : label}</span>
    </button>
  );
}

type QrPopoverKey = 'wechat' | 'oa' | 'group';

function ContactIconStrip({ locale }: { locale: Locale }) {
  const [openKey, setOpenKey] = useState<QrPopoverKey | null>(null);
  const stripRef = React.useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!openKey) return;
    const onDown = (e: MouseEvent) => {
      if (stripRef.current && !stripRef.current.contains(e.target as Node)) {
        setOpenKey(null);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenKey(null);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [openKey]);

  const qrItems: {
    key: QrPopoverKey;
    title: string;
    caption: string;
    mono?: boolean;
    qr: string;
    icon: React.ReactNode;
  }[] = [
    {
      key: 'wechat',
      title: locale === 'zh' ? '微信号' : 'WeChat',
      caption: SITE_CONFIG.contacts.wechat.label,
      mono: true,
      qr: SITE_CONFIG.contacts.wechat.qr,
      icon: <WeChatLogo className="h-[17px] w-[17px]" />,
    },
    {
      key: 'oa',
      title: locale === 'zh' ? '公众号' : 'WeChat Official',
      caption: SITE_CONFIG.contacts.officialAccount.label,
      qr: SITE_CONFIG.contacts.officialAccount.qr,
      icon: <BookOpen className="h-4 w-4" />,
    },
    {
      key: 'group',
      title: locale === 'zh' ? '交流群' : 'WeChat Group',
      caption: SITE_CONFIG.contacts.group.label,
      qr: SITE_CONFIG.contacts.group.qr,
      icon: <Users className="h-4 w-4" />,
    },
  ];

  const baseBtnClass =
    'inline-flex size-[34px] cursor-pointer items-center justify-center rounded-full border border-[var(--border-soft)] bg-[var(--bg-paper)] text-[var(--ink-secondary)] transition hover:-translate-y-0.5';

  return (
    <div
      ref={stripRef}
      className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-card)] px-4 py-3.5"
    >
      <span className="font-serif-cn text-sm font-semibold text-[var(--ink-primary)]">
        {locale === 'zh' ? '联系我' : 'Contact'}
      </span>

      <div className="flex items-center gap-2.5">
        {/* WeChat, Official Account, Group with upward QR popover */}
        {qrItems.map((item) => {
          const isOpen = openKey === item.key;
          return (
            <div key={item.key} className="relative">
              <button
                type="button"
                title={item.title}
                aria-label={item.title}
                aria-expanded={isOpen}
                onClick={() => setOpenKey(isOpen ? null : item.key)}
                className={`${baseBtnClass} ${
                  isOpen
                    ? '-translate-y-0.5 border-[#07c160]/45 bg-[#07c160]/[0.08] text-[#07c160]'
                    : 'hover:border-[#07c160]/38 hover:bg-[#07c160]/[0.07] hover:text-[#07c160]'
                }`}
              >
                {item.icon}
              </button>

              {isOpen && (
                <div className="absolute bottom-full left-0 z-30 mb-2.5 w-40 overflow-hidden rounded-2xl border border-[var(--border-soft)] bg-white p-2.5 text-center shadow-[0_14px_32px_rgba(0,0,0,0.16)] sm:left-1/2 sm:-translate-x-1/2">
                  <img src={item.qr} alt={item.caption} className="mx-auto size-35 object-contain" />
                  <div className="mt-2 font-serif-cn text-xs font-semibold text-[var(--ink-primary)]">
                    {item.title}
                  </div>
                  <div
                    className={`mt-0.5 text-[11px] text-[var(--ink-secondary)] ${
                      item.mono ? 'font-mono' : ''
                    }`}
                  >
                    {item.caption}
                  </div>
                </div>
              )}
            </div>
          );
        })}

        {/* GitHub */}
        <a
          href={SITE_CONFIG.contacts.github.href}
          target="_blank"
          rel="noopener noreferrer"
          title="GitHub"
          aria-label={locale === 'zh' ? '访问 GitHub' : 'Visit GitHub'}
          className={`${baseBtnClass} hover:border-[#181717]/35 hover:bg-[#181717]/[0.06] hover:text-[#181717]`}
        >
          <GitHubLogo className="h-[17px] w-[17px]" />
        </a>

        {/* Xiaohongshu */}
        <a
          href={SITE_CONFIG.contacts.social.href}
          target="_blank"
          rel="noopener noreferrer"
          title={locale === 'zh' ? '小红书主页' : 'Xiaohongshu'}
          aria-label={locale === 'zh' ? '访问小红书主页' : 'Visit Xiaohongshu'}
          className={`${baseBtnClass} hover:border-[#ff2442]/35 hover:bg-[#ff2442]/[0.06] hover:text-[#ff2442]`}
        >
          <XiaohongshuLogo className="h-[21px] w-[21px]" />
        </a>

        {/* Email */}
        <a
          href={SITE_CONFIG.contacts.email.href}
          title={`${locale === 'zh' ? '邮箱' : 'Email'}: ${SITE_CONFIG.contacts.email.label}`}
          aria-label={locale === 'zh' ? '发送邮件' : 'Send Email'}
          className={`${baseBtnClass} hover:border-[#2563eb]/35 hover:bg-[#2563eb]/[0.06] hover:text-[#2563eb]`}
        >
          <Mail className="h-4 w-4" />
        </a>
      </div>
    </div>
  );
}

function getSubBuckets(seriesId: SeriesId, seriesArticles: WorldArticle[]) {
  const counts = new Map<string, number>();
  let hasUncategorized = false;
  for (const a of seriesArticles) {
    const sub = a.subSeries?.trim();
    if (sub) counts.set(sub, (counts.get(sub) ?? 0) + 1);
    else hasUncategorized = true;
  }
  const preferred = SUB_SERIES_ORDER[seriesId] ?? [];
  const names = Array.from(counts.keys()).sort((a, b) => {
    const ia = preferred.indexOf(a);
    const ib = preferred.indexOf(b);
    if (ia !== -1 && ib !== -1) return ia - ib;
    if (ia !== -1) return -1;
    if (ib !== -1) return 1;
    return a.localeCompare(b, 'zh-CN');
  });
  return {
    buckets: names.map((name) => ({ name, count: counts.get(name) ?? 0 })),
    hasUncategorized,
  };
}

function ArticlesBrowser({
  locale,
  articles,
  mode,
  seriesFilter,
  onSelectSeries,
  subFilter: controlledSub,
  onSelectSub,
  searchQuery = '',
  onSearchChange,
  showSearch = false,
}: {
  locale: Locale;
  articles: WorldArticle[];
  mode: 'series' | 'directory';
  seriesFilter: SeriesId | 'all';
  onSelectSeries: (seriesId: SeriesId | 'all') => void;
  subFilter?: string;
  onSelectSub?: (sub: string) => void;
  searchQuery?: string;
  onSearchChange?: (q: string) => void;
  showSearch?: boolean;
}) {
  const [internalSub, setInternalSub] = useState<string>('all');
  const subFilter = controlledSub ?? internalSub;
  const setSubFilter = onSelectSub ?? setInternalSub;

  // Reset sub-category filter whenever the active top-level series changes
  useEffect(() => {
    setSubFilter('all');
  }, [seriesFilter]);

  const seriesScopedArticles = useMemo(() => {
    if (seriesFilter === 'all') return articles;
    return articles.filter((a) => a.series === seriesFilter);
  }, [articles, seriesFilter]);

  const { buckets: subBuckets, hasUncategorized } = useMemo(() => {
    if (seriesFilter === 'all') return { buckets: [], hasUncategorized: false };
    return getSubBuckets(seriesFilter, seriesScopedArticles);
  }, [seriesFilter, seriesScopedArticles]);

  const showAllSubButton = subBuckets.length > 1 || hasUncategorized;
  const effectiveSub =
    !showAllSubButton && subBuckets.length === 1 ? subBuckets[0].name : subFilter;

  const filteredArticles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return seriesScopedArticles.filter((a) => {
      if (seriesFilter !== 'all' && effectiveSub !== 'all' && a.subSeries !== effectiveSub) {
        return false;
      }
      if (!q) return true;
      return (
        a.title.toLowerCase().includes(q) ||
        a.summary.toLowerCase().includes(q) ||
        (a.subSeries ?? '').toLowerCase().includes(q) ||
        a.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [seriesScopedArticles, seriesFilter, effectiveSub, searchQuery]);

  const renderSubTabs = (compact = false) => {
    if (seriesFilter === 'all' || subBuckets.length === 0) return null;
    const tone = SERIES_TONE_MAP[seriesFilter];
    return (
      <div className={`flex flex-wrap items-center gap-2 ${compact ? 'pt-0.5' : ''}`}>
        {showAllSubButton && (
          <button
            type="button"
            onClick={() => setSubFilter('all')}
            style={
              effectiveSub === 'all'
                ? {
                    backgroundColor: `${tone}16`,
                    borderColor: `${tone}55`,
                    color: tone,
                  }
                : undefined
            }
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition ${
              effectiveSub === 'all'
                ? 'font-semibold'
                : 'border-[var(--border-soft)] text-[var(--ink-body)] hover:border-[var(--ink-primary)]/35 hover:text-[var(--ink-primary)]'
            }`}
          >
            <span>全部</span>
            <span className={`font-mono text-[10.5px] ${effectiveSub === 'all' ? 'opacity-80' : 'opacity-50'}`}>
              {seriesScopedArticles.length}
            </span>
          </button>
        )}
        {subBuckets.map((sub) => {
          const active = effectiveSub === sub.name;
          return (
            <button
              key={sub.name}
              type="button"
              onClick={() => setSubFilter(sub.name)}
              style={
                active
                  ? {
                      backgroundColor: `${tone}16`,
                      borderColor: `${tone}55`,
                      color: tone,
                    }
                  : undefined
              }
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition ${
                active
                  ? 'font-semibold'
                  : 'border-[var(--border-soft)] text-[var(--ink-body)] hover:border-[var(--ink-primary)]/35 hover:text-[var(--ink-primary)]'
              }`}
            >
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: tone }}
                aria-hidden="true"
              />
              <span>{sub.name}</span>
              <span className={`font-mono text-[10.5px] ${active ? 'opacity-80' : 'opacity-50'}`}>
                {sub.count}
              </span>
            </button>
          );
        })}
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Top Bar */}
      {mode === 'series' && seriesFilter !== 'all' ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          {renderSubTabs(false)}
          <a
            href="/posts/"
            target="_blank"
            rel="noopener noreferrer"
            className="ml-auto inline-flex shrink-0 items-center gap-1 text-xs font-medium text-[var(--accent-action)] hover:underline"
          >
            <span>查看全部文章 →</span>
          </a>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onSelectSeries('all')}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition ${
                  seriesFilter === 'all'
                    ? 'bg-[var(--ink-primary)] text-[var(--bg-paper)]'
                    : 'border border-[var(--border-soft)] text-[var(--ink-body)] hover:border-[var(--ink-primary)] hover:text-[var(--ink-primary)]'
                }`}
              >
                <BookOpen className="h-3.5 w-3.5" />
                <span>全部 ({articles.length})</span>
              </button>

              {SERIES_LIST.map((s) => {
                const Icon = SERIES_ICON_MAP[s.id];
                const tone = SERIES_TONE_MAP[s.id];
                const active = seriesFilter === s.id;
                const count = articles.filter((a) => a.series === s.id).length;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => onSelectSeries(s.id)}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition ${
                      active
                        ? 'bg-[var(--ink-primary)] text-[var(--bg-paper)]'
                        : 'border border-[var(--border-soft)] text-[var(--ink-body)] hover:border-[var(--ink-primary)] hover:text-[var(--ink-primary)]'
                    }`}
                  >
                    <Icon
                      className="h-3.5 w-3.5 shrink-0"
                      style={!active ? { color: tone } : undefined}
                    />
                    <span>{s.title[locale]}</span>
                    <span className={`font-mono text-[10.5px] ${active ? 'opacity-85' : 'opacity-50'}`}>
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>

            {showSearch && onSearchChange ? (
              <div className="relative sm:w-56">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[var(--ink-secondary)]" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder="搜索标题、小类或标签..."
                  className="w-full rounded-full border border-[var(--border-soft)] bg-[var(--bg-card)]/80 py-1.5 pr-3 pl-8 text-xs outline-none focus:border-[var(--accent-action-border)]"
                />
              </div>
            ) : (
              <a
                href="/posts/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-[var(--accent-action)] hover:underline"
              >
                <span>查看全部文章 →</span>
              </a>
            )}
          </div>

          {seriesFilter !== 'all' && renderSubTabs(true)}
        </div>
      )}

      {/* Article Cards Grid */}
      {filteredArticles.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-[var(--border-soft)] bg-[var(--bg-card)]/70 px-6 py-14 text-center">
          <div className="mb-3 grid size-11 place-items-center rounded-2xl bg-[var(--bg-subtle)] text-[var(--ink-secondary)]">
            <Search className="h-5 w-5" />
          </div>
          <p className="font-serif-cn text-sm font-semibold text-[var(--ink-primary)]">
            没有找到匹配的文章
          </p>
          {searchQuery && onSearchChange && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="mt-3 cursor-pointer rounded-full border border-[var(--border-soft)] px-3.5 py-1 text-xs font-medium text-[var(--ink-secondary)] transition hover:border-[var(--accent-action-border)] hover:text-[var(--ink-primary)]"
            >
              清空搜索词
            </button>
          )}
        </div>
      ) : (
        <div className="grid gap-3.5 sm:grid-cols-2">
          {filteredArticles.map((article, index) => {
            return (
              <a
                key={article.slug}
                href={`/posts/${article.slug}/`}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex flex-col justify-between rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-card)] p-4 text-left transition hover:-translate-y-0.5 hover:border-[var(--accent-action-border)] hover:bg-[var(--accent-action-hover)]"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                    <span className="font-mono tabular-nums text-[var(--ink-faint)]">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <ExternalLink className="h-3.5 w-3.5 shrink-0 text-[var(--ink-secondary)] opacity-40 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[var(--accent-action)] group-hover:opacity-100" />
                  </div>

                  <h3 className="mt-2.5 font-serif-cn text-base font-semibold leading-snug text-[var(--ink-primary)] transition group-hover:text-[var(--accent-action)]">
                    {article.title}
                  </h3>

                  <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[var(--ink-secondary)]">
                    {article.summary}
                  </p>
                </div>

                <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-soft)]/70 pt-3">
                  <div className="flex flex-wrap gap-1.5">
                    {article.tags.slice(0, 3).map((tag) => (
                      <span
                        key={tag}
                        className="rounded-full bg-black/5 px-2 py-0.5 text-[10px] text-[var(--ink-secondary)]"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                  <div className="flex items-center gap-2.5 font-mono text-[10.5px] text-[var(--ink-secondary)]">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3 w-3 opacity-60" />
                      {article.date}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3 w-3 opacity-60" />
                      {article.readTime}
                    </span>
                  </div>
                </div>
              </a>
            );
          })}
        </div>
      )}
    </div>
  );
}

function ProductsBrowser({
  locale,
  statusFilter,
  highlightedProductId,
  onSelectStatus,
  onOpenMiniProgramArticles,
}: {
  locale: Locale;
  statusFilter: 'all' | 'launched' | 'incubating' | 'archived';
  highlightedProductId?: string;
  onSelectStatus: (st: 'all' | 'launched' | 'incubating' | 'archived') => void;
  onOpenMiniProgramArticles: () => void;
}) {
  const filteredProducts = PRODUCTS.filter((p) => statusFilter === 'all' || p.status === statusFilter);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-2">
          {(['all', 'launched', 'incubating', 'archived'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => onSelectStatus(st)}
              className={`cursor-pointer rounded-full px-3 py-1 text-xs font-medium transition ${
                statusFilter === st
                  ? 'bg-[var(--ink-primary)] text-[var(--bg-paper)]'
                  : 'border border-[var(--border-soft)] text-[var(--ink-body)] hover:border-[var(--ink-primary)] hover:text-[var(--ink-primary)]'
              }`}
            >
              {st === 'all'
                ? locale === 'zh'
                  ? `全部 (${PRODUCTS.length})`
                  : `All (${PRODUCTS.length})`
                : STATUS_LABELS[st][locale]}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={onOpenMiniProgramArticles}
          className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-[var(--accent-action)] hover:underline"
        >
          <span>查看《独立产品》系列文章 →</span>
        </button>
      </div>

      {filteredProducts.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-soft)] bg-[var(--bg-card)]/60 px-6 py-12 text-center">
          <p className="font-serif-cn text-sm font-semibold text-[var(--ink-primary)]">
            {locale === 'zh' ? '该分类下暂无作品' : 'No works in this status yet'}
          </p>
          <button
            type="button"
            onClick={() => onSelectStatus('all')}
            className="mt-3 cursor-pointer rounded-full border border-[var(--border-soft)] px-3.5 py-1 text-xs font-medium text-[var(--ink-secondary)] transition hover:border-[var(--accent-action-border)] hover:text-[var(--ink-primary)]"
          >
            {locale === 'zh' ? '查看全部作品' : 'Show all works'}
          </button>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filteredProducts.map((product) => {
            const st = STATUS_LABELS[product.status];
            const isHighlighted = highlightedProductId === product.id;
            return (
              <a
                key={product.id}
                href={`/products/${product.id}/`}
                target="_blank"
                rel="noopener noreferrer"
                className={`group flex flex-col justify-between rounded-2xl border p-4 text-left transition hover:-translate-y-0.5 hover:border-[var(--accent-action-border)] hover:bg-[var(--accent-action-hover)] ${
                  isHighlighted
                    ? 'border-[var(--accent-action-border)] bg-[var(--accent-action-hover)]'
                    : 'border-[var(--border-soft)] bg-[var(--bg-card)]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] tabular-nums text-[var(--ink-faint)]">
                      {product.code}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span
                        className="rounded-full px-2 py-0.5 text-[10.5px] font-medium"
                        style={{ background: `${st.color}1c`, color: st.color }}
                      >
                        {st[locale]}
                      </span>
                      <ExternalLink className="h-3.5 w-3.5 shrink-0 text-[var(--ink-secondary)] opacity-40 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[var(--accent-action)] group-hover:opacity-100" />
                    </div>
                  </div>

                  <h3 className="mt-2 font-serif-cn text-[15px] font-semibold leading-snug text-[var(--ink-primary)] transition group-hover:text-[var(--accent-action)]">
                    {product.name[locale]}
                  </h3>

                  <p className="mt-1.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
                    {product.tagline[locale]}
                  </p>
                </div>

                <div className="mt-3 flex flex-wrap gap-1.5 border-t border-[var(--border-soft)]/70 pt-2.5">
                  {product.techStack.slice(0, 3).map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full bg-black/5 px-2 py-0.5 text-[10px] text-[var(--ink-secondary)]"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </a>
            );
          })}
        </div>
      )}
    </div>
  );
}

export const Overlays: React.FC<OverlaysProps> = ({
  overlay,
  locale,
  articles,
  collectedIds,
  onClose,
  onOpenOverlay,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'launched' | 'incubating' | 'archived'>('all');
  const [directTab, setDirectTab] = useState<DirectTab>('products');
  const [directSeriesFilter, setDirectSeriesFilter] = useState<SeriesId | 'all'>('all');
  const [directSubFilter, setDirectSubFilter] = useState<string>('all');
  const contactAnchorRef = React.useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (overlay?.kind === 'fields') {
      const product = overlay.productId ? PRODUCTS.find(item => item.id === overlay.productId) : undefined;
      const status = overlay.status ?? product?.status ?? 'all';
      setStatusFilter(status);
    } else if (overlay?.kind === 'direct') {
      setDirectTab(overlay.tab ?? 'products');
      setStatusFilter('all');
      setSearchQuery('');
      setDirectSeriesFilter('all');
      setDirectSubFilter('all');
    }
  }, [overlay]);

  useEffect(() => {
    if (overlay?.kind !== 'direct' || !overlay.scrollToContact || directTab !== 'about') return;
    let raf2 = 0;
    const raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => {
        contactAnchorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
      });
    });
    return () => {
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
    };
  }, [overlay, directTab]);

  if (!overlay) return null;

  const handleSelectStatus = (st: 'all' | 'launched' | 'incubating' | 'archived') => {
    setStatusFilter(st);
  };

  const directTabs: { id: DirectTab; icon: LucideIconComponent; color: string; label: string }[] = [
    { id: 'products', icon: LayoutGrid, color: '#205ea6', label: locale === 'zh' ? '作品图鉴' : 'Works' },
    { id: 'posts', icon: BookOpen, color: '#24837b', label: locale === 'zh' ? '全部文章' : 'All Articles' },
    { id: 'about', icon: User, color: '#24837b', label: locale === 'zh' ? '关于我' : 'About' },
  ];

  const directStandaloneHref = (() => {
    if (directTab === 'products') {
      const params = new URLSearchParams();
      if (statusFilter !== 'all') params.set('status', statusFilter);
      const qs = params.toString();
      return qs ? `/products/?${qs}` : '/products/';
    }
    if (directTab === 'posts') {
      const params = new URLSearchParams();
      if (directSeriesFilter !== 'all') {
        params.set('series', directSeriesFilter);
        if (directSubFilter !== 'all') params.set('sub', directSubFilter);
      }
      if (searchQuery.trim()) params.set('q', searchQuery.trim());
      const qs = params.toString();
      return qs ? `/posts/?${qs}` : '/posts/';
    }
    return overlay.kind === 'direct' && overlay.scrollToContact ? '/about/#contact' : '/about/';
  })();

  const activeSeriesConfig =
    overlay.kind === 'series' && overlay.seriesId !== 'all'
      ? SERIES_LIST.find((s) => s.id === overlay.seriesId)
      : undefined;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/45 p-4 backdrop-blur-sm"
      onClick={onClose}
      onWheel={(event) => event.stopPropagation()}
    >
      <div
        className="glass-panel relative flex h-[min(660px,86vh)] w-full max-w-5xl flex-col overflow-hidden rounded-3xl shadow-2xl"
        onClick={(e) => e.stopPropagation()}
        onContextMenu={(e) => e.stopPropagation()}
        onWheel={(event) => event.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-[var(--border-soft)] px-6 py-4">
          <h2 className="inline-flex items-center gap-2.5 font-serif-cn text-xl font-semibold">
            {overlay.kind === 'series' && (
              overlay.seriesId === 'all' ? (
                <>
                  <ModalTitleBadge icon={BookOpen} color="#24837b" />
                  <span>{locale === 'zh' ? '全部文章' : 'All Articles'}</span>
                </>
              ) : (
                <>
                  <ModalTitleBadge
                    icon={SERIES_ICON_MAP[overlay.seriesId]}
                    color={SERIES_TONE_MAP[overlay.seriesId]}
                  />
                  <span>{activeSeriesConfig?.title[locale]}</span>
                </>
              )
            )}
            {overlay.kind === 'fields' && (
              <>
                <ModalTitleBadge icon={LayoutGrid} color="#205ea6" />
                <span>{locale === 'zh' ? '作品图鉴' : 'Works'}</span>
              </>
            )}
            {overlay.kind === 'direct' && (
              <>
                <ModalTitleBadge icon={BookOpen} color="#24837b" />
                <span>{locale === 'zh' ? '目录' : 'Index'}</span>
              </>
            )}
            {overlay.kind === 'collectibles' && (
              <>
                <ModalTitleBadge icon={Sparkles} color="#d14d41" />
                <span>{locale === 'zh' ? '处处志之' : 'Trail Marks'}</span>
              </>
            )}
          </h2>
          <button
            type="button"
            onClick={() => {
              onClose();
            }}
            className="cursor-pointer rounded-full border border-[var(--border-soft)] p-2 transition hover:bg-black/5"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Directory Modal Tab Bar (pinned below header) */}
        {overlay.kind === 'direct' && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-soft)] px-6 py-3" role="tablist">
            <div className="flex flex-wrap items-center gap-2">
              {directTabs.map((tab) => {
                const active = directTab === tab.id;
                const TabIcon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setDirectTab(tab.id)}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-medium transition ${
                      active
                        ? 'bg-[var(--ink-primary)] text-[var(--bg-paper)] shadow-sm'
                        : 'border border-[var(--border-soft)] text-[var(--ink-secondary)] hover:border-[var(--accent-action-border)] hover:text-[var(--ink-primary)]'
                    }`}
                  >
                    <TabIcon
                      className="h-3.5 w-3.5"
                      style={!active ? { color: tab.color } : undefined}
                      aria-hidden="true"
                    />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>
            <a
              href={directStandaloneHref}
              target="_blank"
              rel="noopener noreferrer"
              title={locale === 'zh' ? '在新标签页打开独立页' : 'Open standalone page'}
              aria-label={locale === 'zh' ? '打开独立页' : 'Open standalone page'}
              className="grid size-8 shrink-0 place-items-center text-[var(--ink-secondary)] transition hover:text-[var(--accent-action)]"
            >
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>
        )}

        {/* Modal Body */}
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-6">
          {/* === 2. SERIES ARTICLES / BOOKSHELF === */}
          {overlay.kind === 'series' && (
            <ArticlesBrowser
              locale={locale}
              articles={articles}
              mode="series"
              seriesFilter={overlay.seriesId}
              onSelectSeries={(nextSeriesId) => onOpenOverlay({ kind: 'series', seriesId: nextSeriesId })}
            />
          )}

          {/* === 3. TERRACED FIELDS / PRODUCT POKEDEX === */}
          {overlay.kind === 'fields' && (
            <ProductsBrowser
              locale={locale}
              statusFilter={statusFilter}
              highlightedProductId={overlay.productId}
              onSelectStatus={handleSelectStatus}
              onOpenMiniProgramArticles={() => onOpenOverlay({ kind: 'series', seriesId: 'product' })}
            />
          )}

          {/* === 4. DIRECTORY MODAL (IN-MODAL TABS) === */}
          {overlay.kind === 'direct' && (
            <>
              {directTab === 'products' && (
                <ProductsBrowser
                  locale={locale}
                  statusFilter={statusFilter}
                  onSelectStatus={handleSelectStatus}
                  onOpenMiniProgramArticles={() => {
                    setDirectSeriesFilter('product');
                    setDirectTab('posts');
                  }}
                />
              )}

              {directTab === 'posts' && (
                <ArticlesBrowser
                  locale={locale}
                  articles={articles}
                  mode="directory"
                  seriesFilter={directSeriesFilter}
                  onSelectSeries={(nextSeries) => {
                    setDirectSeriesFilter(nextSeries);
                    setDirectSubFilter('all');
                  }}
                  subFilter={directSubFilter}
                  onSelectSub={setDirectSubFilter}
                  searchQuery={searchQuery}
                  onSearchChange={setSearchQuery}
                  showSearch
                />
              )}

              {directTab === 'about' && (
                <div className="space-y-4">
                  {/* Profile Hero + 4 Real Anchors */}
                  <div className="grid gap-4 rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-card)] p-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:items-center">
                    <div>
                      <div className="flex items-center gap-3.5">
                        <div className="size-16 shrink-0 overflow-hidden rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-paper)]">
                          <img
                            src={ABOUT_PROFILE.avatar}
                            alt={ABOUT_PROFILE.name}
                            className="h-full w-full object-cover"
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="font-serif-cn text-lg font-semibold text-[var(--ink-primary)]">
                              {ABOUT_PROFILE.name}
                            </h3>
                            <span className="inline-flex items-center gap-1 rounded-full bg-[var(--status-live-soft)] px-2 py-0.5 text-[10px] font-medium text-[var(--status-live)]">
                              <span className="h-1.5 w-1.5 rounded-full bg-[var(--status-live)]" />
                              {ABOUT_PROFILE.status[locale]}
                            </span>
                          </div>
                          <p className="mt-1 text-xs font-medium text-[var(--ink-body)]">
                            {ABOUT_PROFILE.role[locale]}
                          </p>
                        </div>
                      </div>
                      <div className="mt-3 space-y-1 text-xs leading-relaxed text-[var(--ink-body)] sm:text-[13px]">
                        {ABOUT_PROFILE.bioLines[locale].map((line) => (
                          <p key={line}>{line}</p>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      {ABOUT_PROFILE.anchors.map((anchor) => (
                        <div
                          key={anchor.value.zh}
                          className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-paper)] px-3 py-3"
                        >
                          <div className="font-serif-cn text-base font-semibold text-[var(--ink-primary)]">
                            {anchor.value[locale]}
                          </div>
                          <div className="mt-1 text-[11px] leading-snug text-[var(--ink-secondary)]">
                            {anchor.label[locale]}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* 3 Pillars */}
                  <div className="grid gap-3 md:grid-cols-3">
                    {ABOUT_PROFILE.pillars.map((pillar) => (
                      <article
                        key={pillar.code}
                        className="relative overflow-hidden rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-card)] p-4"
                      >
                        <div className="font-mono text-[10.5px] font-semibold" style={{ color: pillar.accentColor }}>
                          {pillar.code}
                        </div>
                        <h4 className="mt-1.5 font-serif-cn text-sm font-semibold text-[var(--ink-primary)]">
                          {pillar.title[locale]}
                        </h4>
                        <p className="mt-1.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
                          {pillar.description[locale]}
                        </p>
                        <div className="mt-3 flex flex-wrap gap-1.5">
                          {pillar.tags[locale].map((tag) => (
                            <span
                              key={tag}
                              className="rounded-full bg-[var(--bg-subtle)] px-2 py-0.5 text-[10px] text-[var(--ink-secondary)]"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      </article>
                    ))}
                  </div>

                  {/* Timeline + Now */}
                  <div className="grid gap-3 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
                    <div className="rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-card)] p-4">
                      <h4 className="font-serif-cn text-sm font-semibold">
                        {locale === 'zh' ? '关键经历' : 'Timeline'}
                      </h4>
                      <ol className="mt-2.5 divide-y divide-[var(--border-soft)]">
                        {ABOUT_PROFILE.timeline.map((item) => (
                          <li key={item.period} className="grid gap-1 py-2.5 first:pt-1 last:pb-0 sm:grid-cols-[5.5rem_minmax(0,1fr)] sm:gap-3">
                            <span className="font-mono text-[11px] text-[var(--ink-secondary)]">{item.period}</span>
                            <div>
                              <div className="text-xs font-semibold text-[var(--ink-primary)]">{item.title[locale]}</div>
                              <p className="mt-0.5 text-[11.5px] leading-relaxed text-[var(--ink-secondary)]">
                                {item.detail[locale]}
                              </p>
                            </div>
                          </li>
                        ))}
                      </ol>
                    </div>

                    <div className="rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-card)] p-4">
                      <div className="flex items-baseline justify-between">
                        <h4 className="font-serif-cn text-sm font-semibold">
                          {locale === 'zh' ? '最近在做' : 'Now'}
                        </h4>
                        <span className="font-mono text-[10.5px] text-[var(--ink-secondary)]">
                          {ABOUT_PROFILE.nowUpdated}
                        </span>
                      </div>
                      <ul className="mt-3 space-y-2">
                        {ABOUT_PROFILE.nowItems.map((item, idx) => (
                          <li key={idx} className="flex items-baseline gap-2 text-xs leading-relaxed text-[var(--ink-primary)]">
                            <span className="font-mono text-[10.5px] text-[var(--accent-action)]">
                              {String(idx + 1).padStart(2, '0')}
                            </span>
                            <span>{item[locale]}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* Minimal Icon-Only Contact Row */}
                  <div ref={contactAnchorRef}>
                    <ContactIconStrip locale={locale} />
                  </div>
                </div>
              )}
            </>
          )}

          {/* === 6. COLLECTIBLE MARKS (处处志之) === */}
          {overlay.kind === 'collectibles' && (
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                {COLLECTIBLE_MARKS.map((mark, index) => {
                  const found = collectedIds.includes(mark.id);
                  return (
                    <div
                      key={mark.id}
                      className={`rounded-2xl border p-4 transition ${
                        found
                          ? 'border-[var(--domain-media)]/45 bg-[var(--domain-media)]/[0.05]'
                          : 'border-[var(--border-soft)] bg-[var(--bg-card)] opacity-85'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <span
                            className="grid size-7 shrink-0 place-items-center rounded-lg border"
                            style={
                              found
                                ? {
                                    backgroundColor: '#d14d4114',
                                    borderColor: '#d14d4130',
                                    color: '#d14d41',
                                  }
                                : {
                                    backgroundColor: 'var(--bg-subtle)',
                                    borderColor: 'var(--border-soft)',
                                    color: 'var(--ink-secondary)',
                                  }
                            }
                            aria-hidden="true"
                          >
                            {found ? <Sparkles className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
                          </span>
                          <span className="font-mono text-[11px] tabular-nums text-[var(--ink-secondary)] opacity-65">
                            {String(index + 1).padStart(2, '0')}
                          </span>
                          <span className="font-serif-cn text-sm font-semibold">
                            {found ? mark.title[locale] : locale === 'zh' ? '未发现记号' : 'Undiscovered Mark'}
                          </span>
                        </div>
                        {found && (
                          <span className="rounded-full bg-[var(--domain-media)]/12 px-2 py-0.5 text-[10px] font-medium text-[var(--domain-media)]">
                            {locale === 'zh' ? '已收集' : 'Found'}
                          </span>
                        )}
                      </div>
                      <p className="mt-2 text-xs leading-relaxed text-[var(--ink-secondary)]">
                        {found ? mark.story[locale] : `${locale === 'zh' ? '线索：' : 'Hint: '}${mark.hint[locale]}`}
                      </p>
                    </div>
                  );
                })}
              </div>

              {collectedIds.length >= COLLECTIBLE_MARKS.length ? (
                <div className="flex flex-col gap-4 rounded-2xl border border-[var(--domain-media)]/35 bg-[var(--bg-card)] p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-start gap-4">
                    <div
                      className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-xl border border-[var(--domain-media)]/40 bg-[var(--domain-media)]/10 font-serif-cn text-[11px] font-bold leading-tight tracking-widest text-[var(--domain-media)]"
                      aria-hidden="true"
                    >
                      <span>已历</span>
                      <span>桃源</span>
                    </div>
                    <div>
                      <div className="font-serif-cn text-sm font-semibold text-[var(--ink-primary)]">
                        {locale === 'zh' ? '桃源故人 · 5/5 集齐彩蛋已解锁' : 'Complete — 5/5 Village Trail Unlocked'}
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
                        {locale === 'zh'
                          ? '谢谢你真的把整座村子走了个遍。加我微信或小红书时备注暗号「武陵寻芳」，我会第一时间认出你。'
                          : 'Thank you for walking every corner of the village. Mention the secret pass "Wuling Trail" when saying hi—I’ll recognize you right away.'}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <CopyCodeButton
                      value={locale === 'zh' ? '武陵寻芳' : 'Wuling Trail'}
                      label={locale === 'zh' ? '复制暗号' : 'Copy Pass'}
                      copiedLabel={locale === 'zh' ? '已复制' : 'Copied'}
                    />
                    <button
                      type="button"
                      onClick={() => onOpenOverlay({ kind: 'direct', tab: 'about', scrollToContact: true })}
                      className="cursor-pointer rounded-full bg-[var(--ink-primary)] px-3.5 py-1.5 text-xs font-medium text-[var(--bg-paper)] transition hover:opacity-90"
                    >
                      {locale === 'zh' ? '去联系我' : 'Contact'}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-between gap-3 rounded-2xl border border-dashed border-[var(--border-soft)] bg-[var(--bg-card)]/70 px-4 py-3 text-xs text-[var(--ink-secondary)]">
                  <span>
                    {locale === 'zh'
                      ? `已收集 ${collectedIds.length} / ${COLLECTIBLE_MARKS.length} 处记号，集齐全部 5 处可解锁「桃源故人」隐藏短笺与见面暗号。`
                      : `${collectedIds.length} / ${COLLECTIBLE_MARKS.length} marks found. Collect all 5 to unlock a hidden note & secret greeting pass.`}
                  </span>
                  <div className="hidden h-1.5 w-24 shrink-0 overflow-hidden rounded-full bg-[var(--bg-subtle)] sm:block">
                    <div
                      className="h-full rounded-full bg-[var(--domain-media)] transition-all"
                      style={{ width: `${(collectedIds.length / COLLECTIBLE_MARKS.length) * 100}%` }}
                    />
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
