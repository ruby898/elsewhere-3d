export interface CarouselProductData {
  code: string;
  typeLabel: string;
  statusLabel: string;
  statusColor: string;
  name: string;
  tagline: string;
  techStack: string[];
  highlights: string[];
  timeline: { version: string; note: string }[];
  latestVersion: string;
  screenshots: string[];
  accentColor: string;
}

export function escapeHtml(s: string): string {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function buildMockSlideHtml(
  item: CarouselProductData,
  slideIdx: number,
  locale: 'zh' | 'en',
  animClass = 'detail-slide-animate',
): string {
  if (slideIdx === 0) {
    const hlPreview = item.highlights
      .map((hl, i) => {
        const n = String(i + 1).padStart(2, '0');
        return (
          '<div class="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-paper)] px-2.5 py-2 text-[10.5px] leading-snug text-[var(--ink-primary)]">' +
          `<span class="mr-1.5 font-mono text-[9.5px]" style="color:${escapeHtml(item.accentColor)}">${n}</span>` +
          `${escapeHtml(hl)}</div>`
        );
      })
      .join('');

    return (
      `<div class="${animClass} flex h-full flex-col justify-between">` +
      '<div>' +
      '<div class="px-3.5 pb-3 pt-3.5" style="background:linear-gradient(155deg, var(--accent-action-soft), transparent 78%)">' +
      `<div class="flex items-center justify-end text-[10px] text-[var(--ink-secondary)]"><span>${escapeHtml(item.typeLabel)}</span></div>` +
      '<div class="mt-2.5 flex items-center gap-2">' +
      `<span class="h-2.5 w-2.5 rounded-full" style="background:${escapeHtml(item.accentColor)}"></span>` +
      `<div class="font-serif-cn text-[15px] font-semibold text-[var(--ink-primary)]">${escapeHtml(item.name)}</div></div>` +
      `<p class="mt-1.5 text-[11px] leading-relaxed text-[var(--ink-secondary)]">${escapeHtml(item.tagline)}</p></div>` +
      `<div class="space-y-2 px-3.5 pt-2">${hlPreview}</div></div>` +
      '<div class="mx-3.5 mb-3 flex items-center justify-between border-t border-[var(--border-soft)] pt-2.5 text-[10px] text-[var(--ink-secondary)]">' +
      `<span class="font-mono">${escapeHtml(item.latestVersion)}</span>` +
      `<span style="color:${escapeHtml(item.statusColor)}">● ${escapeHtml(item.statusLabel)}</span></div></div>`
    );
  }

  if (slideIdx === 1) {
    const chips = item.techStack
      .map(
        (t) =>
          '<div class="flex items-center justify-between rounded-xl border border-[var(--border-soft)] bg-[var(--bg-paper)] px-2.5 py-2 text-[10.5px]">' +
          `<span class="text-[var(--ink-primary)]">${escapeHtml(t)}</span>` +
          `<span class="h-1.5 w-1.5 rounded-full" style="background:${escapeHtml(item.accentColor)}"></span></div>`,
      )
      .join('');

    return (
      `<div class="${animClass} flex h-full flex-col justify-between p-3.5">` +
      `<div><div class="text-[10px] font-medium tracking-wider" style="color:${escapeHtml(item.accentColor)}">` +
      `${locale === 'zh' ? '架构与能力' : 'ARCHITECTURE'}</div>` +
      `<div class="mt-1 font-serif-cn text-[14px] font-semibold text-[var(--ink-primary)]">${escapeHtml(item.name)}</div>` +
      `<div class="mt-3.5 space-y-2">${chips}</div></div>` +
      `<div class="rounded-xl bg-[var(--accent-action-soft)] p-2.5 text-[10px] leading-relaxed text-[var(--ink-secondary)]">${escapeHtml(item.tagline)}</div></div>`
    );
  }

  const steps = (item.timeline || [])
    .map(
      (t) =>
        '<div class="relative border-l border-[var(--border-soft)] pl-3 pb-3 last:pb-0">' +
        `<span class="absolute -left-[3.5px] top-1 h-1.5 w-1.5 rounded-full" style="background:${escapeHtml(item.accentColor)}"></span>` +
        `<div class="font-mono text-[10px] text-[var(--ink-secondary)]">${escapeHtml(t.version)}</div>` +
        `<div class="mt-0.5 text-[10.5px] leading-snug text-[var(--ink-primary)]">${escapeHtml(t.note)}</div></div>`,
    )
    .join('');

  return (
    `<div class="${animClass} flex h-full flex-col justify-between p-3.5">` +
    `<div><div class="text-[10px] font-medium tracking-wider" style="color:${escapeHtml(item.accentColor)}">` +
    `${locale === 'zh' ? '版本演进' : 'RELEASES'}</div>` +
    `<div class="mt-1 font-serif-cn text-[14px] font-semibold text-[var(--ink-primary)]">${escapeHtml(item.name)}</div>` +
    `<div class="mt-4 pl-1">${steps}</div></div>` +
    '<div class="flex items-center justify-between border-t border-[var(--border-soft)] pt-2.5 text-[10px] text-[var(--ink-secondary)]">' +
    `<span>${escapeHtml(item.typeLabel)}</span><span class="font-mono">${escapeHtml(item.latestVersion)}</span></div></div>`
  );
}

let activeKeyHandler: ((e: KeyboardEvent) => void) | null = null;

export function initProductDetailCarousel(): void {
  const dataEl = document.getElementById('detail-product-data');
  const screenEl = document.getElementById('detail-screen');
  if (!dataEl || !screenEl || screenEl.dataset.bound === '1') return;

  let parsed: { detailProduct: CarouselProductData; locale: 'zh' | 'en' };
  try {
    parsed = JSON.parse(dataEl.textContent || '{}');
  } catch {
    return;
  }

  const item = parsed.detailProduct;
  const curLocale = parsed.locale || 'zh';
  if (!item) return;
  screenEl.dataset.bound = '1';

  const dotsEl = document.getElementById('detail-screen-dots');
  const counterEl = document.getElementById('detail-slide-counter');
  const prevBtn = document.getElementById('detail-prev-slide');
  const nextBtn = document.getElementById('detail-next-slide');
  const wrap = document.getElementById('detail-screen-wrap');
  const lb = document.getElementById('detail-lightbox');
  const lbBody = document.getElementById('detail-lightbox-body');
  const lbClose = document.getElementById('detail-lightbox-close');
  const lbPrev = document.getElementById('detail-lightbox-prev');
  const lbNext = document.getElementById('detail-lightbox-next');
  const lbDots = document.getElementById('detail-lightbox-dots');
  const lbCounter = document.getElementById('detail-lightbox-counter');

  let idx = 0;
  const total = item.screenshots && item.screenshots.length > 0 ? item.screenshots.length : 3;

  const isLbOpen = () => Boolean(lb && !lb.classList.contains('hidden'));

  function renderLb(): void {
    if (!lbBody) return;
    const showNav = total > 1;
    if (lbPrev) lbPrev.hidden = !showNav;
    if (lbNext) lbNext.hidden = !showNav;

    if (item.screenshots && item.screenshots.length > 0) {
      const src = item.screenshots[idx] || item.screenshots[0];
      lbBody.innerHTML =
        `<img src="${escapeHtml(src)}" alt="${escapeHtml(item.name)}" data-dlb-advance ` +
        'class="detail-slide-animate max-h-[72vh] max-w-[74vw] cursor-pointer rounded-2xl object-contain shadow-2xl" />';
    } else {
      const mHtml = buildMockSlideHtml(item, idx, curLocale);
      lbBody.innerHTML =
        '<div data-dlb-advance class="w-[min(290px,39vh,74vw)] cursor-pointer overflow-hidden rounded-[2rem] border border-[var(--border-soft)] bg-[var(--bg-paper)] p-2.5 shadow-2xl">' +
        '<div class="mx-auto mb-2.5 h-1 w-11 rounded-full bg-[var(--ink-primary)]/15"></div>' +
        `<div class="aspect-[9/16] overflow-hidden rounded-[1.4rem] border border-[var(--border-soft)] bg-[var(--bg-card)]">${mHtml}</div></div>`;
    }

    const adv = lbBody.querySelector('[data-dlb-advance]');
    if (adv && total > 1) {
      adv.addEventListener('click', () => step(1));
    }
    if (lbCounter) lbCounter.textContent = `${idx + 1} / ${total}`;
    if (lbDots) {
      lbDots.innerHTML = Array.from({ length: total })
        .map((_, i) => {
          const active = i === idx;
          return (
            `<button type="button" data-dlb-dot="${i}" ` +
            `class="h-1.5 cursor-pointer rounded-full transition-all focus:outline-none ${active ? 'w-5 bg-white' : 'w-1.5 bg-white/35 hover:bg-white/65'}" ` +
            `aria-label="Slide ${i + 1}"></button>`
          );
        })
        .join('');
      lbDots.querySelectorAll<HTMLButtonElement>('[data-dlb-dot]').forEach((b) => {
        b.addEventListener('click', () => {
          idx = Number(b.getAttribute('data-dlb-dot'));
          render();
          renderLb();
        });
      });
    }
  }

  function openLb(): void {
    if (!lb) return;
    renderLb();
    lb.classList.remove('hidden');
    lb.classList.add('flex');
    document.documentElement.style.overflow = 'hidden';
  }

  function closeLb(): void {
    if (!lb) return;
    lb.classList.add('hidden');
    lb.classList.remove('flex');
    document.documentElement.style.overflow = '';
  }

  function render(): void {
    const showArrows = total > 1;
    if (prevBtn) prevBtn.hidden = !showArrows;
    if (nextBtn) nextBtn.hidden = !showArrows;

    if (item.screenshots && item.screenshots.length > 0) {
      const src = item.screenshots[idx] || item.screenshots[0];
      screenEl!.innerHTML =
        '<button type="button" data-open-dlb class="detail-slide-animate block h-full w-full cursor-zoom-in focus:outline-none">' +
        `<img src="${escapeHtml(src)}" alt="${escapeHtml(item.name)}" class="h-full w-full object-contain" /></button>`;
      screenEl!.querySelector('[data-open-dlb]')?.addEventListener('click', openLb);
    } else {
      const mockHtml = buildMockSlideHtml(item, idx, curLocale);
      screenEl!.innerHTML = `<div data-open-dlb-mock class="h-full w-full cursor-zoom-in">${mockHtml}</div>`;
      screenEl!.querySelector('[data-open-dlb-mock]')?.addEventListener('click', openLb);
    }

    if (counterEl) counterEl.textContent = `${idx + 1} / ${total}`;
    if (dotsEl) {
      dotsEl.innerHTML = Array.from({ length: total })
        .map((_, i) => {
          const active = i === idx;
          return (
            `<button type="button" data-dshot="${i}" ` +
            `class="h-1.5 cursor-pointer rounded-full transition-all focus:outline-none ${active ? 'w-5' : 'w-1.5 bg-[var(--ink-secondary)]/30 hover:bg-[var(--ink-secondary)]/55'}" ` +
            `style="${active ? `background:${escapeHtml(item.accentColor)}` : ''}" aria-label="Slide ${i + 1}"></button>`
          );
        })
        .join('');
      dotsEl.querySelectorAll<HTMLButtonElement>('[data-dshot]').forEach((b) => {
        b.addEventListener('click', () => {
          idx = Number(b.getAttribute('data-dshot'));
          render();
        });
      });
    }
  }

  function step(d: number): void {
    if (total <= 1) return;
    idx = (idx + d + total) % total;
    render();
    if (isLbOpen()) renderLb();
  }

  prevBtn?.addEventListener('click', () => step(-1));
  nextBtn?.addEventListener('click', () => step(1));

  if (wrap) {
    let sx = 0;
    wrap.addEventListener('touchstart', (e) => { if (e.touches[0]) sx = e.touches[0].clientX; }, { passive: true });
    wrap.addEventListener('touchend', (e) => {
      if (!e.changedTouches[0]) return;
      const dx = e.changedTouches[0].clientX - sx;
      if (Math.abs(dx) > 36) step(dx < 0 ? 1 : -1);
    }, { passive: true });
  }

  if (lb) {
    lb.addEventListener('click', (e) => { if (e.target === lb) closeLb(); });
    lb.addEventListener('wheel', (e) => e.preventDefault(), { passive: false });
    let lsx = 0;
    lb.addEventListener('touchstart', (e) => { if (e.touches[0]) lsx = e.touches[0].clientX; }, { passive: true });
    lb.addEventListener('touchend', (e) => {
      if (!e.changedTouches[0]) return;
      const dx = e.changedTouches[0].clientX - lsx;
      if (Math.abs(dx) > 36) step(dx < 0 ? 1 : -1);
    }, { passive: true });
  }

  lbClose?.addEventListener('click', closeLb);
  lbPrev?.addEventListener('click', (e) => { e.stopPropagation(); step(-1); });
  lbNext?.addEventListener('click', (e) => { e.stopPropagation(); step(1); });

  const onKey = (e: KeyboardEvent) => {
    if (!isLbOpen()) return;
    if (e.key === 'Escape') closeLb();
    else if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
  };

  if (activeKeyHandler) document.removeEventListener('keydown', activeKeyHandler);
  activeKeyHandler = onKey;
  document.addEventListener('keydown', onKey);

  render();
}
