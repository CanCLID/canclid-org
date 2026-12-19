// DOM scroll-chapter navigation, ARIA state sync & voice sample hairline player.
import { DATA } from '../../data/river';
import { clamp } from './constants';
import { bindChapterLinks, takeSheetChoice } from './chapter-links';

export interface ScrollNavElements {
  stage: HTMLElement;
  spacer: HTMLElement | null;
  hero: HTMLElement;
  allSection: HTMLElement | null;
  allLink: HTMLAnchorElement | null;
  playBox: HTMLElement | null;
  panels: HTMLElement[];
  marks: HTMLElement[];
  progressFill: HTMLElement | null;
  still: boolean;
}

export function createScrollNavigation(els: ScrollNavElements) {
  const { stage, spacer, hero, allSection, allLink, playBox, panels, marks, progressFill, still } = els;
  const CH = DATA.chapters;
  let progress = 0;
  let previousSpan = 0;
  // On a phone a panel is a sheet across the foot of the screen (global.css, the block for narrow windows).
  // It shows its title and two lines of its text, so that the map keeps most of the screen; pressing it (or
  // its 「展開」) opens it over the map with everything in it. All chapters share the reader's choice for
  // this page visit: scrolling, changing chapters and resizing never forget it; only 「收埋」 closes it.
  const phone = window.matchMedia('(max-width: 820px)');
  let sheetsExpanded = takeSheetChoice();
  const pin = stage.querySelector<HTMLElement>('.pin')!;
  const header = document.querySelector<HTMLElement>('.hd')!;
  const isPinnedMode = () => !document.documentElement.classList.contains('nogl');
  const sheetIsTall = (panel: HTMLElement) => panel.offsetHeight > pin.clientHeight - header.offsetHeight;

  function fitSheets() {
    if (!phone.matches || !isPinnedMode()) return;
    const viewport = pin.clientHeight;
    const available = viewport - header.offsetHeight;
    const heights = panels.map(panel => panel.getBoundingClientRect().height);
    // Even at large text sizes, give each article enough document travel to reach its last link.
    const minSpan = Math.max(0, ...heights.map((h, i) => (h - available + 2) / (CH[i].to - CH[i].from)));
    stage.style.setProperty('--sheet-viewport', `${viewport}px`);
    stage.style.setProperty('--min-sheet-span', `${Math.ceil(minSpan)}px`);
    panels.forEach((panel, i) => panel.style.setProperty('--sheet-height', `${heights[i]}px`));
  }
  const sheetResize = new ResizeObserver(fitSheets);
  for (const el of [pin, header, ...panels]) sheetResize.observe(el);
  function setSheet(panel: HTMLElement, open: boolean) {
    if (panel.classList.contains('open') === open) return;
    panel.classList.toggle('open', open);
    panel.querySelector('.sheet-tog')?.setAttribute('aria-expanded', String(open));
  }
  function chooseSheetExpansion(panel: HTMLElement, open: boolean) {
    const index = panels.indexOf(panel);
    const oldSpan = scrollSpan();
    sheetsExpanded = open;
    for (const sheet of panels) setSheet(sheet, open);
    fitSheets();
    const span = scrollSpan();
    previousSpan = span;
    // An oversized article opens at its heading even when tapped halfway through a chapter.
    const readFromTop = open && sheetIsTall(panel);
    if (readFromTop || span !== oldSpan) {
      const y = readFromTop ? Math.ceil(CH[index].from * span) : progress * span;
      window.scrollTo({ top: window.scrollY + stage.getBoundingClientRect().top + y, behavior: 'instant' });
    }
  }
  for (const panel of panels) {
    panel.querySelector('.sheet-tog')?.addEventListener('click', (e) => {
      if (!phone.matches || !isPinnedMode()) return;
      e.stopPropagation();
      chooseSheetExpansion(panel, !sheetsExpanded);
    });
    // shut, the whole sheet is the button: anywhere on it opens it
    panel.addEventListener('click', (e) => {
      if (!phone.matches || !isPinnedMode() || panel.classList.contains('open')) return;
      if ((e.target as Element).closest('a, button, input, audio')) return;
      chooseSheetExpansion(panel, true);
    });
  }

  // ---- The index at the end of the scroll (卷尾項目索引) ----
  // Where it fits one screen (class `idx-pin`) it stands still beside the whole map while the page scrolls
  // on for a stretch, the dwell. Scrolling through the dwell stamps the four seals one after another, and
  // the chapter being stamped, or the one the pointer or the keyboard is on, is the stretch of the map
  // whose names stay lit (`getStretch()`, read by the scene every frame). Where it does not fit, or on a
  // phone, it is an ordinary list that scrolls over the map, all four seals stamped.
  const allIn = allSection?.querySelector<HTMLElement>('.all-in') ?? null;
  const stops = allSection ? [...allSection.querySelectorAll<HTMLElement>('.stop')] : [];
  const STAMP_EVERY = 0.18; // share of the dwell between one seal and the next
  const WHOLE_FROM = 0.74; // past this the whole map is named again
  const LINK_TO = 0.78; // where 「項目」 in the header lands: every seal stamped, the whole map named
  let dwellPx = 0;
  let over = 0; // px scrolled past the end of the chapters
  let pointedStop = -1;
  let scrollStop = -1;
  let finale = false;
  let mapPinned = false;
  let atContact = false;
  let syncLink: ReturnType<typeof bindChapterLinks> | undefined;

  function fitIndex() {
    if (!allSection || !allIn) return;
    // Keep the English index as a plain list in short windows, even when its compact rows fit.
    const englishHasHeight = document.documentElement.lang !== 'en' || window.innerHeight >= 740;
    let pinIt = isPinnedMode() && window.matchMedia('(min-width: 821px)').matches && englishHasHeight;
    allSection.classList.toggle('idx-pin', pinIt);
    if (pinIt) {
      // offsetTop is not moved by the entrance transforms, a client rect would be
      const last = allIn.lastElementChild as HTMLElement | null;
      const bottom = last ? last.offsetTop + last.offsetHeight : 0;
      if (bottom > window.innerHeight - 14) {
        pinIt = false;
        allSection.classList.remove('idx-pin');
      }
    }
    dwellPx = pinIt ? Math.max(0, allSection.offsetHeight - window.innerHeight) : 0;
  }
  stops.forEach((el, i) => {
    const on = () => {
      pointedStop = i;
    };
    const off = () => {
      if (pointedStop === i) pointedStop = -1;
    };
    el.addEventListener('pointerenter', on);
    el.addEventListener('pointerleave', off);
    el.addEventListener('focusin', on);
    el.addEventListener('focusout', off);
  });

  function scrollSpan() {
    if (spacer && spacer.offsetHeight > 0) return spacer.offsetHeight;
    return stage.getBoundingClientRect().height - window.innerHeight;
  }

  function readScroll() {
    let r = stage.getBoundingClientRect();
    const span = scrollSpan();
    // A resize changes the 920vh journey even if scrollY has not moved. Keep the
    // current chapter in view, including when an expanded phone sheet reflows.
    if (previousSpan && previousSpan !== span && progress > 0 && progress < 1) {
      window.scrollTo({ top: window.scrollY + r.top + Math.ceil(progress * span), behavior: 'instant' });
      r = stage.getBoundingClientRect();
    }
    previousSpan = span;
    progress = span > 0 ? clamp(-r.top / span) : 0;
    over = -r.top - span;
    // On desktop the bottom of the stage is also the sticky map's release
    // boundary. Progress alone stays at 1 all the way through the footer.
    mapPinned = !phone.matches && r.bottom >= window.innerHeight - 1;
    atContact = r.bottom <= window.innerHeight - Math.min(320, window.innerHeight * 0.4);
    return progress;
  }

  const canRoam = () => progress >= 0.996 && mapPinned;

  function setMarkCurrent(el: HTMLElement, isCurrent: boolean) {
    el.classList.toggle('on', isCurrent);
    if (el.hasAttribute('aria-current') === isCurrent) return;
    if (isCurrent) {
      el.setAttribute('aria-current', 'true');
    } else {
      el.removeAttribute('aria-current');
    }
  }

  function turnPages() {
    const pinned = isPinnedMode();
    if (!pinned) {
      // In non-WebGL flow mode, keep all content visible and focusable in natural document order.
      hero.classList.remove('off');
      hero.inert = false;
      for (const p of panels) {
        p.classList.remove('on', 'pos-top-left', 'pos-top-right', 'rows-c');
        setSheet(p, false);
        p.inert = false;
      }
      if (allSection) {
        allSection.classList.remove('on', 'idx-pin', 'inking');
        allSection.inert = false;
        for (const el of stops) el.classList.add('inked');
      }
      finale = false;
      dwellPx = 0;
      if (playBox) {
        playBox.classList.remove('on');
        playBox.inert = true;
      }
      return;
    }

    const hideHero = progress > CH[0].from - 0.03;
    hero.classList.toggle('off', hideHero);
    hero.toggleAttribute('inert', hideHero);

    const inFinale = progress >= 0.996;
    finale = inFinale;
    if (allSection) {
      // On phones the list scrolls into view naturally during the pullback.
      const showIndex = phone.matches ? progress >= CH[CH.length - 1].to : inFinale;
      allSection.classList.toggle('on', showIndex);
      allSection.toggleAttribute('inert', !showIndex);
      // Under reduced motion, and where the index is an ordinary list, every seal is stamped from the start.
      const stamping = dwellPx > 0 && !still;
      const q = stamping && inFinale ? clamp(over / dwellPx) : 0;
      const inked = stamping ? Math.min(stops.length, 1 + Math.floor(q / STAMP_EVERY)) : stops.length;
      allSection.classList.toggle('inking', stamping);
      stops.forEach((el, i) => el.classList.toggle('inked', i < inked));
      scrollStop = stamping && inFinale && q < WHOLE_FROM ? inked - 1 : -1;
    }
    if (playBox) {
      const showPlay = canRoam();
      playBox.classList.toggle('on', showPlay);
      playBox.toggleAttribute('inert', !showPlay);
    }
    if (allLink) setMarkCurrent(allLink, inFinale && mapPinned);

    let active = -1;
    CH.forEach((c, i) => {
      const inRange = progress >= c.from && progress < c.to;
      if (inRange) active = i;
      const panel = panels[i];
      if (!panel) return;
      // A redundant classList.add still wakes the panel's typing/audio observers.
      panel.classList.toggle('pos-top-left', i === 1 || i === 2);
      panel.classList.toggle('pos-top-right', i === 3);
      // rows-c: the works are set one to a line like a table of contents (`.rows-c` in global.css). The three
      // docked panels always, and the first one too where the window is a phone's.
      panel.classList.toggle('rows-c', i > 0 || phone.matches);
      // rest: inside a chapter, a stretch where the camera travels from one view to the next and the panel
      // steps aside (CHAPTERS in data/river.ts). The chapter is still the current one in the header.
      const shown = inRange && !(c.rest && progress >= c.rest[0] && progress < c.rest[1]);
      panel.classList.toggle('on', shown);
      panel.toggleAttribute('inert', !shown);
      setSheet(panel, phone.matches && sheetsExpanded);
    });

    marks.forEach((m) => {
      const idx = Number(m.dataset.idx);
      if (idx === -1) {
        const isOverview = progress < CH[0].from - 0.03;
        setMarkCurrent(m, isOverview);
        m.classList.toggle('done', !isOverview);
      } else {
        const isCurrent = idx === active;
        setMarkCurrent(m, isCurrent);
        m.classList.toggle('done', idx < active || (active === -1 && progress > CH[idx].to));
      }
    });

    if (progressFill) {
      progressFill.style.setProperty('--prog', progress.toFixed(4));
    }
    syncLink?.(!hideHero ? 'top' : active >= 0 ? panels[active].id : inFinale ? (atContact ? 'contact' : 'all') : undefined);
  }

  function destination(id: string) {
    if (id === 'top') return { top: 0, heading: 'main-heading' };
    const rect = stage.getBoundingClientRect();
    const start = window.scrollY + rect.top;
    if (id === 'contact') return { top: window.scrollY + rect.bottom - header.offsetHeight, heading: 'contact-heading' };
    const span = scrollSpan();
    if (id === 'all' && allSection) {
      const endOfScroll = start + span + 4;
      const top =
        dwellPx > 0
          ? endOfScroll + dwellPx * LINK_TO
          : Math.max(endOfScroll, window.scrollY + allSection.getBoundingClientRect().top - 124);
      return { top, heading: 'all-heading' };
    }
    const i = panels.findIndex(p => p.id === id);
    if (i < 0) return;
    const tall = phone.matches && sheetsExpanded && sheetIsTall(panels[i]);
    const top = start + span * CH[i].from + (tall ? 1 : 0.025 * span);
    return { top, heading: id + '-h' };
  }

  function startLinks(leaveMap: () => void) {
    // Size the other edition's sheet with its final compact project rows.
    // The taller unstyled version can change the span of the entire story.
    if (sheetsExpanded && phone.matches) {
      turnPages();
      fitSheets();
    }
    fitIndex();
    syncLink = bindChapterLinks(destination, () => sheetsExpanded, leaveMap, still);
  }

  fitIndex();
  window.addEventListener('resize', fitIndex);
  document.fonts?.ready.then(fitIndex); // the page face is wider than the fallback it swaps in for

  return {
    startLinks,
    canRoam,
    readScroll,
    turnPages,
    getProgress: () => progress,
    /** The chapter whose stretch of the map the index is pointing at, or -1 for the whole map. */
    getStretch: () => (finale ? (pointedStop >= 0 ? pointedStop : scrollStop) : -1),
  };
}

export function initVoiceSamplePlayer() {
  const audio = document.getElementById('zg-audio') as HTMLAudioElement | null;
  const ui = document.getElementById('zg-ui');
  const btn = document.getElementById('zg-btn') as HTMLButtonElement | null;
  const seek = document.getElementById('zg-seek') as HTMLInputElement | null;
  const timeEl = document.getElementById('zg-time');
  const error = document.getElementById('zg-error');
  const retry = document.getElementById('zg-retry');
  if (!audio || !ui || !btn || !seek || !timeEl || !error || !retry) return;

  const playLabel = btn.dataset.labelPlay;
  const pauseLabel = btn.dataset.labelPause;
  const errorLabel = error.dataset.labelError;
  // Without localized controls, keep the native audio player usable.
  if (!playLabel?.trim() || !pauseLabel?.trim() || !errorLabel?.trim()) return;

  // Upgrade from progressive-enhancement `<audio controls loading="lazy">` to hairline UI:
  // remove `loading="lazy"` before hiding native controls so offscreen/hidden <audio> can still load on demand.
  audio.removeAttribute('loading');
  audio.controls = false;
  audio.hidden = true;
  ui.hidden = false;

  const FALLBACK_DUR = 7.62;
  let raf = 0;
  let scrubbing = false;
  let metaPrimed = false;

  const primeMetadata = () => {
    if (metaPrimed) return;
    metaPrimed = true;
    if (audio.preload === 'none') {
      audio.preload = 'metadata';
      audio.load();
    }
  };

  const panel = ui.closest('.panel');
  if (panel && 'MutationObserver' in window) {
    const mo = new MutationObserver(() => {
      if (panel.classList.contains('on')) primeMetadata();
      // No sound without accessible controls. Resume from this point only
      // when the visitor presses Play again.
      if (!audio.paused && (panel.hasAttribute('inert') || !ui.getClientRects().length)) audio.pause();
    });
    mo.observe(panel, { attributes: true, attributeFilter: ['class', 'inert'] });
  }
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          primeMetadata();
          io.disconnect();
        }
      },
      { rootMargin: '200px 0px' },
    );
    io.observe(ui);
  }

  const fmt = (sec: number) => {
    const s = Math.max(0, Math.round(sec));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  };

  const durOf = () => (Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : FALLBACK_DUR);

  const syncProgress = () => {
    const d = durOf();
    seek.max = d.toFixed(2);
    const cur = scrubbing ? Number(seek.value) : Math.min(d, audio.currentTime || 0);
    if (!scrubbing) seek.value = cur.toFixed(2);
    const pct = d > 0 ? Math.min(100, Math.max(0, (cur / d) * 100)) : 0;
    seek.style.setProperty('--zg-pct', `${pct.toFixed(2)}%`);
    timeEl.textContent = `${fmt(cur)} / ${fmt(d)}`;
  };

  const tick = () => {
    syncProgress();
    if (!audio.paused && !audio.ended) {
      raf = requestAnimationFrame(tick);
    } else {
      raf = 0;
    }
  };

  const setPlayingState = (playing: boolean) => {
    btn.dataset.playing = playing ? 'true' : 'false';
    btn.setAttribute('aria-label', playing ? pauseLabel : playLabel);
    if (playing && !raf) raf = requestAnimationFrame(tick);
    if (!playing && raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
    syncProgress();
  };

  const failed = () => {
    scrubbing = false;
    setPlayingState(false);
    const moveFocus = ui.contains(document.activeElement);
    ui.hidden = true;
    error.textContent = errorLabel;
    retry.hidden = false;
    if (moveFocus) retry.focus({ preventScroll: true });
  };
  const playSample = () => {
    audio.play().catch(reason => {
      // Pausing before play() settles is a normal user action.
      if (reason.name !== 'AbortError') failed();
    });
  };
  audio.addEventListener('error', failed);
  retry.addEventListener('click', () => {
    audio.load();
    playSample();
  });
  audio.addEventListener('playing', () => {
    if (retry.hidden) return;
    ui.hidden = false;
    error.textContent = '';
    if (document.activeElement === retry) btn.focus({ preventScroll: true });
    retry.hidden = true;
  });
  if (audio.error) failed();

  btn.addEventListener('click', () => {
    primeMetadata();
    if (audio.paused || audio.ended) {
      if (audio.ended) audio.currentTime = 0;
      playSample();
    } else {
      audio.pause();
    }
  });

  audio.addEventListener('play', () => setPlayingState(true));
  audio.addEventListener('pause', () => setPlayingState(false));
  audio.addEventListener('ended', () => {
    audio.currentTime = 0;
    setPlayingState(false);
  });
  audio.addEventListener('loadedmetadata', syncProgress);
  audio.addEventListener('timeupdate', syncProgress);

  seek.addEventListener('pointerdown', () => {
    scrubbing = true;
  });
  seek.addEventListener('input', () => {
    primeMetadata();
    syncProgress();
    audio.currentTime = Number(seek.value);
  });
  const endScrub = () => {
    if (!scrubbing) return;
    scrubbing = false;
    audio.currentTime = Number(seek.value);
    syncProgress();
  };
  seek.addEventListener('change', endScrub);
  window.addEventListener('pointerup', endScrub);

  syncProgress();
}
