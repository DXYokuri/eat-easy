import { menuItems, bottomNavigation, plateSlides } from './menu-data.js';
import { App } from './components.js';
import { createFilmCarousel } from './film-carousel.js';

const root = document.querySelector('#app');
root.innerHTML = App({ menuItems, bottomNavigation, plates: plateSlides });
const pageScroll = root.querySelector('#page-scroll');
history.scrollRestoration = 'manual';

const carouselStage = root.querySelector('.carousel-stage');
const plateElements = [...root.querySelectorAll('.plate-slide')];
const currentNumber = root.querySelector('#carousel-current');
const menuPage = root.querySelector('#menu-page');
const homePage = root.querySelector('#home-page');
const detailPage = root.querySelector('#recipe-detail');
let activePlate = 0;

plateSlides.forEach(({ image }) => {
  const preload = new Image();
  preload.src = image;
});

function renderCarousel() {
  plateElements.forEach((plate, index) => {
    let offset = (index - activePlate + plateElements.length) % plateElements.length;
    if (offset === plateElements.length - 1) offset = -1;
    const isActive = offset === 0;
    plate.style.setProperty('--plate-left', offset === 0 ? '50%' : offset < 0 ? 'calc(50% - 64vw)' : 'calc(50% + 64vw)');
    plate.style.setProperty('--plate-scale', isActive ? '1' : '.68');
    plate.style.setProperty('--plate-opacity', isActive ? '1' : '.84');
    plate.style.setProperty('--visible-opacity', isActive ? '1' : '.84');
    plate.style.setProperty('--visible-scale', isActive ? '1' : '.68');
    plate.style.setProperty('--detail-exit-y', '0px');
    plate.style.setProperty('--plate-z', isActive ? '4' : '2');
    plate.classList.toggle('is-active', isActive);
    plate.setAttribute('aria-hidden', String(!isActive));
    plate.querySelector('.postcard')?.setAttribute('data-expanded', 'false');
  });
  currentNumber.textContent = String(activePlate + 1);
}

function moveCarousel(direction) {
  if (detailState !== 'HOME' || activePage !== 'home') return;
  activePlate = (activePlate + direction + plateElements.length) % plateElements.length;
  renderCarousel();
}

root.querySelector('#carousel-prev').addEventListener('click', () => moveCarousel(-1));
root.querySelector('#carousel-next').addEventListener('click', () => moveCarousel(1));
function goToPage(id) {
  if (detailState !== 'HOME' || activePage === 'detail') return;
  const enteringMenu = id === '#menu-page';
  const home = root.querySelector('#home-page');
  const menu = menuPage;
  const incoming = enteringMenu ? menu : home;
  const outgoing = enteringMenu ? home : menu;
  if (pageScroll.dataset.transitioning === 'true') return;
  if ((enteringMenu && activePage === 'menu') || (!enteringMenu && activePage === 'home')) return;
  pageScroll.dataset.transitioning = 'true';
  incoming.style.zIndex = '2';
  outgoing.style.zIndex = '1';
  incoming.style.transform = `translate3d(0, ${enteringMenu ? '-100%' : '100%'}, 0)`;
  incoming.style.visibility = 'visible';
  const timing = { duration: 650, easing: 'cubic-bezier(0.76, 0, 0.24, 1)', fill: 'forwards' };
  const outTransform = enteringMenu ? 'translate3d(0, 100%, 0)' : 'translate3d(0, -100%, 0)';
  const inAnimation = incoming.animate([{ transform: `translate3d(0, ${enteringMenu ? '-100%' : '100%'}, 0)` }, { transform: 'translate3d(0, 0%, 0)' }], timing);
  const outAnimation = outgoing.animate([{ transform: 'translate3d(0, 0%, 0)' }, { transform: outTransform }], timing);
  const finish = () => requestAnimationFrame(() => {
    // Commit both resting transforms before removing the synchronized WAAPI layers.
    incoming.style.transform = 'translate3d(0, 0%, 0)';
    outgoing.style.transform = outTransform;
    outgoing.style.visibility = 'hidden';
    outAnimation.cancel();
    inAnimation.cancel();
    activePage = enteringMenu ? 'menu' : 'home';
    delete pageScroll.dataset.transitioning;
  });
  Promise.all([outAnimation.finished, inAnimation.finished]).then(finish).catch(finish);
}
let activePage = 'home';
root.querySelector('#scroll-next').addEventListener('click', () => goToPage('#menu-page'));
root.querySelector('#scroll-home').addEventListener('click', () => goToPage('#home-page'));
const detailImage = root.querySelector('#detail-image');
const detailPhoto = root.querySelector('.detail-photo');
const receipt = root.querySelector('.detail-receipt');
const receiptTrack = root.querySelector('.detail-receipt-track');
const detailBack = root.querySelector('#close-recipe');
const detailMenu = root.querySelector('#detail-menu');
let detailProgress = 0;
let detailState = 'HOME';
let detailFrame = 0;
let detailWatchdog = 0;
let detailRequest = 0;
const clamp01 = (value) => Math.max(0, Math.min(1, value));
const easeDetail = (value) => value * value * (3 - 2 * value);
const receiptStepTitles = {
  'egg-roasted-salad': ['Wash & dry', 'Cook the egg', 'Plate & finish'],
  'garden-vegetable-salad': ['Rinse the greens', 'Slice the produce', 'Layer & finish'],
  'egg-greens-salad': ['Cook the asparagus', 'Prepare the egg', 'Plate & finish'],
};
const detailPhotos = plateSlides.map(({ image }) => {
  const img = new Image();
  const record = { ready: false, failed: false, promise: null };
  img.src = image;
  record.promise = (img.decode ? img.decode() : new Promise((resolve, reject) => {
    img.onload = resolve;
    img.onerror = reject;
  })).then(() => { record.ready = true; return true; }).catch(() => { record.failed = true; return false; });
  return record;
});

function setDetailProgress(value) {
  const p = clamp01(value);
  detailProgress = p;
  const detailVisible = p > 0 || detailState === 'DETAIL';
  detailPage.style.visibility = detailVisible ? 'visible' : 'hidden';
  detailPage.style.zIndex = detailVisible ? '1' : '0';
  detailPage.style.pointerEvents = detailState === 'DETAIL' ? 'auto' : 'none';
  homePage.style.pointerEvents = p < .5 ? 'auto' : 'none';
  pageScroll.classList.toggle('is-detail-transition', p > 0);
  root.querySelector('.persistent-header').style.opacity = String(1 - clamp01(p * 2));
  root.querySelector('.persistent-header').style.pointerEvents = p > 0 ? 'none' : '';
  const reveal = clamp01((p - .02) / .98);
  const maskShift = (1 - reveal) * pageScroll.clientHeight * .75;
  detailPhoto.style.transform = `translate3d(0,${maskShift.toFixed(2)}px,0)`;
  paintDetailImages(maskShift, p);
  root.querySelectorAll('.plate-slide').forEach((slide) => {
    const active = slide.classList.contains('is-active');
    const local = active ? clamp01((p - .42) / .3) : clamp01(p / .35);
    slide.style.setProperty('--visible-opacity', String((active ? 1 : .84) * (1 - local)));
    slide.style.setProperty('--detail-exit-y', `${(active ? -40 : -8) * clamp01(p / .8)}px`);
    slide.style.setProperty('--visible-scale', String((active ? 1 : .68) * (active ? 1 + .035 * clamp01(p / .65) : 1)));
  });
  root.querySelector('.home-footer').style.setProperty('--detail-ui-opacity', String(1 - clamp01(p / .35)));
  root.querySelector('.home-feature-entry').style.setProperty('--detail-ui-opacity', String(1 - clamp01(p / .35)));
  const phase = (start, end) => clamp01((p - start) / (end - start));
  const caption = phase(.55, .88);
  const line1 = phase(.4, .78);
  const line2 = phase(.48, .86);
  detailPage.style.setProperty('--detail-caption-opacity', caption.toFixed(3));
  detailPage.style.setProperty('--detail-caption-offset', `${((1 - caption) * 12).toFixed(1)}px`);
  detailPage.style.setProperty('--detail-title-opacity', line1.toFixed(3));
  detailPage.style.setProperty('--detail-title-offset', `${((1 - line1) * 20).toFixed(1)}px`);
  detailPage.style.setProperty('--detail-title-clip', `${((1 - line1) * 100).toFixed(1)}%`);
  detailPage.style.setProperty('--detail-title-second-opacity', line2.toFixed(3));
  detailPage.style.setProperty('--detail-title-second-offset', `${((1 - line2) * 20).toFixed(1)}px`);
  detailPage.style.setProperty('--detail-title-second-clip', `${((1 - line2) * 100).toFixed(1)}%`);
  detailPage.style.setProperty('--detail-controls-opacity', phase(.72, .96).toFixed(3));
  detailPage.setAttribute('aria-hidden', String(p === 0));
  detailBack.style.pointerEvents = p > .72 ? 'auto' : 'none';
  detailMenu.style.pointerEvents = p > .72 ? 'auto' : 'none';
  root.querySelector('.detail-scroll-hint').style.pointerEvents = p === 1 ? 'auto' : 'none';
}

function paintDetailImages(maskShift, progress) {
  const scroll = progress === 1 ? detailPage.scrollTop : 0;
  const y = -maskShift * .72 + (1 - progress) * 52 - Math.min(scroll * .08, 42);
  const scale = 1.06 - progress * .06 + Math.min(scroll / (detailPage.clientHeight * 10), .08);
  const transform = `translate3d(0,${y.toFixed(2)}px,0) scale(${scale.toFixed(4)})`;
  detailImage.style.transform = transform;
}

function updateReceiptHeight() {
  receiptTrack.style.setProperty('--receipt-height', `${receipt.offsetHeight}px`);
}

function updateReceiptScroll() {
  const scroll = detailPage.scrollTop;
  receipt.style.setProperty('--receipt-y', `${-scroll}px`);
  detailPage.style.setProperty('--receipt-copy-opacity', String(1 - clamp01(scroll / (detailPage.clientHeight * .36))));
  detailPage.style.setProperty('--receipt-hint-opacity', String(1 - clamp01(scroll / 110)));
  if (detailState === 'DETAIL') paintDetailImages(0, 1);
}
detailPage.addEventListener('scroll', updateReceiptScroll, { passive: true });
root.querySelector('.detail-scroll-hint').addEventListener('click', (event) => {
  event.preventDefault();
  detailPage.scrollBy({ top: detailPage.clientHeight * .55, behavior: 'smooth' });
});

function prepareRecipe() {
  const plate = plateSlides[activePlate];
  detailImage.src = plate.image;
  detailImage.alt = plate.alt;
  const words = plate.title.split(' ');
  const midpoint = Math.ceil(words.length / 2);
  root.querySelector('#detail-title').innerHTML = `<span>${words.slice(0, midpoint).join(' ')}</span><span>${words.slice(midpoint).join(' ')}</span>`;
  root.querySelector('#method-title').textContent = plate.title;
  root.querySelector('#detail-ingredients').replaceChildren(...plate.ingredients.map((name) => { const li = document.createElement('li'); li.textContent = name; return li; }));
  root.querySelector('#detail-steps').replaceChildren(...plate.steps.map((step, index) => {
    const article = document.createElement('article');
    article.className = 'receipt-step';
    const number = document.createElement('span');
    number.className = 'receipt-step-number';
    number.textContent = String(index + 1).padStart(2, '0');
    const copy = document.createElement('div');
    const title = document.createElement('h3');
    title.textContent = receiptStepTitles[plate.id]?.[index] || `Step ${index + 1}`;
    const body = document.createElement('p');
    body.textContent = step;
    copy.append(title, body);
    article.append(number, copy);
    return article;
  }));
  detailPage.scrollTop = 0;
  updateReceiptHeight();
  updateReceiptScroll();
}

function settleDetail(target, onDone) {
  cancelAnimationFrame(detailFrame);
  window.clearTimeout(detailWatchdog);
  detailFrame = 0;
  detailState = target ? 'DETAIL' : 'HOME';
  activePage = target ? 'detail' : 'home';
  setDetailProgress(target);
  updateReceiptScroll();
  onDone?.();
}

function recoverDetail() {
  settleDetail(detailProgress >= .5 ? 1 : 0);
}

function animateDetail(target, onDone) {
  cancelAnimationFrame(detailFrame);
  window.clearTimeout(detailWatchdog);
  detailState = target ? 'ENTERING' : 'LEAVING';
  const from = detailProgress;
  const start = performance.now();
  const duration = Math.max(220, 1050 * Math.abs(target - from));
  detailWatchdog = window.setTimeout(recoverDetail, duration + 650);
  const tick = (now) => {
    const t = clamp01((now - start) / duration);
    setDetailProgress(from + (target - from) * easeDetail(t));
    if (t < 1) detailFrame = requestAnimationFrame(tick);
    else settleDetail(target, onDone);
  };
  detailFrame = requestAnimationFrame(tick);
}

async function openRecipe() {
  if (activePage === 'menu' || pageScroll.dataset.transitioning === 'true') return;
  if (detailState === 'DETAIL') return;
  if (detailState === 'LEAVING' || detailState === 'ENTERING') { animateDetail(1); return; }
  const request = ++detailRequest;
  const index = activePlate;
  if (!(await detailPhotos[index].promise) || request !== detailRequest || activePlate !== index || detailState !== 'HOME') return;
  prepareRecipe();
  animateDetail(1);
}
function closeRecipe(onDone) {
  ++detailRequest;
  if (detailState === 'HOME') return;
  if (detailPage.scrollTop) { detailPage.scrollTop = 0; updateReceiptScroll(); }
  animateDetail(0, onDone);
}
root.querySelector('#open-recipe').addEventListener('click', openRecipe);
root.querySelector('#close-recipe').addEventListener('click', () => closeRecipe());
root.querySelector('#detail-menu').addEventListener('click', () => closeRecipe(() => goToPage('#menu-page')));
let pageDrag;
pageScroll.addEventListener('pointerdown', (event) => {
  if (event.button !== 0 || event.target.closest('button,a,.menu-window,.carousel-controls,.scroll-cue')) return;
  pageDrag = { id: event.pointerId, x: event.clientX, y: event.clientY, startY: event.clientY, startedAt: performance.now(), mode: null, startProgress: detailProgress, carousel: !!event.target.closest('.carousel-stage') };
});
pageScroll.addEventListener('pointermove', (event) => {
  if (!pageDrag || event.pointerId !== pageDrag.id || activePage === 'menu') return;
  const dx = event.clientX - pageDrag.x;
  const dy = event.clientY - pageDrag.y;
  if (!pageDrag.mode && Math.max(Math.abs(dx), Math.abs(dy)) > 12) {
    if (pageDrag.carousel && Math.abs(dx) > Math.abs(dy) * 1.2 && detailState === 'HOME') pageDrag.mode = 'horizontal';
    else if (Math.abs(dy) > Math.abs(dx) * 1.2 && (detailState !== 'HOME' || dy < 0) && (detailState !== 'DETAIL' || (dy > 0 && detailPage.scrollTop === 0))) {
      if (detailState === 'HOME' && !detailPhotos[activePlate].ready) return;
      if (detailState === 'HOME') prepareRecipe();
      cancelAnimationFrame(detailFrame);
      window.clearTimeout(detailWatchdog);
      pageDrag.mode = 'vertical';
      pageDrag.y = event.clientY;
      pageDrag.startProgress = detailProgress;
      detailState = dy < 0 ? 'ENTERING' : 'LEAVING';
    } else return;
  }
  if (pageDrag.mode === 'vertical') {
    event.preventDefault();
    setDetailProgress(pageDrag.startProgress - (event.clientY - pageDrag.y) / (pageScroll.clientHeight * .82));
  }
});
pageScroll.addEventListener('pointerup', (event) => {
  if (!pageDrag || event.pointerId !== pageDrag.id) return;
  const drag = pageDrag;
  pageDrag = undefined;
  if (drag.mode === 'vertical') {
    const dragY = event.clientY - drag.startY;
    const quickSwipe = performance.now() - drag.startedAt < 420 && Math.abs(dragY) > 38;
    const shouldOpen = dragY < 0
      ? detailProgress >= .18 || quickSwipe
      : detailProgress > .82 && !quickSwipe;
    animateDetail(shouldOpen ? 1 : 0);
  }
  else if (drag.mode === 'horizontal' && Math.abs(event.clientX - drag.x) > 42) moveCarousel(event.clientX < drag.x ? 1 : -1);
  else if (activePage === 'menu' && event.clientY - drag.y > 55) goToPage('#home-page');
});
pageScroll.addEventListener('pointercancel', () => {
  if (!pageDrag) return;
  pageDrag = undefined;
  if (detailState === 'ENTERING' || detailState === 'LEAVING') animateDetail(detailState === 'ENTERING' ? detailProgress >= .18 ? 1 : 0 : detailProgress > .82 ? 1 : 0);
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && (detailState === 'ENTERING' || detailState === 'LEAVING')) recoverDetail();
});
window.addEventListener('resize', () => { setDetailProgress(detailProgress); updateReceiptHeight(); updateReceiptScroll(); }, { passive: true });
renderCarousel();
setDetailProgress(0);
root.querySelectorAll('.postcard').forEach((card) => {
  const toggle = card.querySelector('.postcard-toggle');
  const flip = () => {
    const expanded = card.dataset.expanded === 'true';
    card.dataset.expanded = String(!expanded);
    card.querySelector('.ingredient-drawer').setAttribute('aria-hidden', String(expanded));
    toggle.setAttribute('aria-label', expanded ? 'Show ingredients' : 'Hide ingredients');
    toggle.setAttribute('aria-expanded', String(!expanded));
  };
  toggle.addEventListener('click', (event) => { event.stopPropagation(); flip(); });
});

const menuWindow = root.querySelector('.menu-window');
const menuTrack = root.querySelector('.menu-track');
const film = createFilmCarousel(root.querySelector('#preview-film'), menuItems, 1);
let selectedIndex = 1;
// Three complete copies create a real wrap zone on either side of the visible
// copy. Re-centering by exactly one set height preserves the viewport pixels.
const originalButtons = [...menuTrack.querySelectorAll('.menu-item')];
const originalMarkup = originalButtons.map((button) => button.outerHTML);
menuTrack.innerHTML = [0, 1, 2].map((copy) => originalMarkup.map((markup, index) =>
  markup.replace('<button ', `<button data-loop-copy="${copy}" `)
    .replace(`data-index="${index}"`, `data-index="${index}"`)
).join('')).join('');
const loopButtons = [...root.querySelectorAll('.menu-item')];
const loopSetSize = () => (loopButtons[0].offsetHeight + (Number.parseFloat(getComputedStyle(menuTrack).rowGap) || 0)) * menuItems.length;
let scrollFrame = 0;
let settleTimer = 0;
let clickTargetButton = null;

function centerOf(button) {
  const menuRect = menuWindow.getBoundingClientRect();
  const buttonRect = button.getBoundingClientRect();
  return buttonRect.top + buttonRect.height / 2 - (menuRect.top + menuRect.height / 2);
}

function updateFromScroll() {
  scrollFrame = 0;
  const setSize = loopSetSize();
  if (!clickTargetButton) {
    if (menuWindow.scrollTop < setSize) menuWindow.scrollTop += setSize;
    else if (menuWindow.scrollTop >= setSize * 2) menuWindow.scrollTop -= setSize;
  }
  let nearest = 0;
  let nearestDistance = Infinity;
  loopButtons.forEach((button, index) => {
    const distance = Math.abs(centerOf(button));
    if (distance < nearestDistance - .01 || (Math.abs(distance - nearestDistance) <= .01 && Math.random() < .5)) {
      nearestDistance = distance;
      nearest = index;
    }
    const normalized = Math.min(distance / (menuWindow.clientHeight * 0.58), 1);
    const opacity = Math.max(0.23, 1 - normalized * 0.76);
    button.style.setProperty('--item-opacity', opacity.toFixed(2));
    button.style.setProperty('--item-scale', (1 - normalized * 0.24).toFixed(2));
  });
  loopButtons.forEach((button, index) => {
    const isSelected = index === nearest;
    button.classList.toggle('is-selected', isSelected);
    button.setAttribute('aria-pressed', String(isSelected));
  });
  const nextSelected = Number(loopButtons[nearest].dataset.index);
  if (nextSelected !== selectedIndex) {
    selectedIndex = nextSelected;
    film.select(nextSelected);
  }
}

function snapToNearest() {
  if (mouseDrag?.moved || clickTargetButton) return;
  updateFromScroll();
  const selected = loopButtons.find((button) => button.classList.contains('is-selected'));
  if (!selected) return;
  const offset = centerOf(selected);
  if (Math.abs(offset) > 1) {
    menuWindow.scrollTo({ top: menuWindow.scrollTop + offset, behavior: 'smooth' });
  }
}

function scheduleSnap() {
  window.clearTimeout(settleTimer);
  settleTimer = window.setTimeout(snapToNearest, 140);
}

function finishClickScroll() {
  if (!clickTargetButton) return;
  const offset = centerOf(clickTargetButton);
  if (Math.abs(offset) > 1) {
    menuWindow.scrollTo({ top: menuWindow.scrollTop + offset, behavior: 'smooth' });
    settleTimer = window.setTimeout(finishClickScroll, 100);
    return;
  }
  clickTargetButton = null;
  menuWindow.classList.remove('is-programmatic-scroll');
  updateFromScroll();
}

menuWindow.addEventListener('scroll', () => {
  if (!scrollFrame) scrollFrame = requestAnimationFrame(updateFromScroll);
  if (clickTargetButton) {
    window.clearTimeout(settleTimer);
    settleTimer = window.setTimeout(finishClickScroll, 120);
  } else {
    scheduleSnap();
  }
}, { passive: true });
menuWindow.addEventListener('scrollend', () => {
  if (clickTargetButton) finishClickScroll();
  else snapToNearest();
});

let mouseDrag;
let didDrag = false;
menuWindow.addEventListener('pointerdown', (event) => {
  if (event.pointerType !== 'mouse' || event.button !== 0) return;
  mouseDrag = { pointerId: event.pointerId, startY: event.clientY, startScrollTop: menuWindow.scrollTop, moved: false };
});
menuWindow.addEventListener('pointermove', (event) => {
  if (!mouseDrag || event.pointerId !== mouseDrag.pointerId) return;
  const delta = event.clientY - mouseDrag.startY;
  if (Math.abs(delta) > 4 && !mouseDrag.moved) {
    mouseDrag.moved = true;
    menuWindow.setPointerCapture(event.pointerId);
  }
  if (!mouseDrag.moved) return;
  event.preventDefault();
  menuWindow.classList.add('is-dragging');
  menuWindow.scrollTop = mouseDrag.startScrollTop - delta;
});
const finishMouseDrag = (event) => {
  if (!mouseDrag || event.pointerId !== mouseDrag.pointerId) return;
  didDrag = mouseDrag.moved;
  mouseDrag = undefined;
  menuWindow.classList.remove('is-dragging');
  if (didDrag) scheduleSnap();
  if (didDrag) window.setTimeout(() => { didDrag = false; }, 0);
};
menuWindow.addEventListener('pointerup', finishMouseDrag);
menuWindow.addEventListener('pointercancel', finishMouseDrag);

loopButtons.forEach((button) => {
  button.addEventListener('click', () => {
    if (didDrag) return;
    window.clearTimeout(settleTimer);
    const targetIndex = Number(button.dataset.index);
    const currentLoopIndex = loopButtons.reduce((closest, item, index) => {
      if (closest < 0 || Math.abs(centerOf(item)) < Math.abs(centerOf(loopButtons[closest]))) return index;
      return closest;
    }, -1);
    const matchingIndexes = loopButtons
      .map((item, index) => Number(item.dataset.index) === targetIndex ? index : -1)
      .filter((index) => index >= 0);
    const targetLoopIndex = matchingIndexes.reduce((closest, index) => {
      const distance = Math.abs(index - currentLoopIndex);
      const closestDistance = Math.abs(closest - currentLoopIndex);
      return distance < closestDistance ? index : closest;
    }, matchingIndexes[0]);
    // Select the closest repeated copy, including the 01/06 wrap at the seam.
    const itemRect = loopButtons[targetLoopIndex].getBoundingClientRect();
    const windowRect = menuWindow.getBoundingClientRect();
    const targetScrollTop = menuWindow.scrollTop + itemRect.top + itemRect.height / 2 - (windowRect.top + windowRect.height / 2);
    clickTargetButton = loopButtons[targetLoopIndex];
    menuWindow.classList.add('is-programmatic-scroll');
    menuWindow.scrollTo({ top: targetScrollTop, behavior: 'smooth' });
    settleTimer = window.setTimeout(finishClickScroll, 120);
  });
});

menuWindow.addEventListener('keydown', (event) => {
  if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
  event.preventDefault();
  const current = loopButtons.findIndex((button) => button.classList.contains('is-selected'));
  const next = loopButtons[(current + (event.key === 'ArrowDown' ? 1 : -1) + loopButtons.length) % loopButtons.length];
  next.scrollIntoView({ block: 'center', behavior: 'smooth' });
});

function positionInitialSelection() {
  const rowHeight = loopButtons[0].offsetHeight;
  const gap = Number.parseFloat(getComputedStyle(menuTrack).rowGap) || 0;
  menuWindow.scrollTop = (rowHeight + gap) * (menuItems.length + selectedIndex);
  updateFromScroll();
}

if (document.fonts?.ready) document.fonts.ready.then(positionInitialSelection);
else window.addEventListener('load', positionInitialSelection, { once: true });
window.addEventListener('resize', positionInitialSelection, { passive: true });
