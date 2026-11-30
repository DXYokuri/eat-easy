import { menuItems, bottomNavigation, plateSlides } from './menu-data.js';
import { App } from './components.js';
import { createFilmCarousel } from './film-carousel.js';

const root = document.querySelector('#app');
root.innerHTML = App({ menuItems, bottomNavigation, plates: plateSlides });
// Suppress native browser drag ghosts even if an image is added dynamically.
root.addEventListener('dragstart', (event) => {
  if (event.target instanceof HTMLImageElement || event.target.closest?.('.page-scroll')) event.preventDefault();
});
const pageScroll = root.querySelector('#page-scroll');
history.scrollRestoration = 'manual';

const carouselStage = root.querySelector('.carousel-stage');
const plateElements = [...root.querySelectorAll('.plate-slide')];
const currentNumber = root.querySelector('#carousel-current');
const menuPage = root.querySelector('#menu-page');
const homePage = root.querySelector('#home-page');
const detailPage = root.querySelector('#recipe-detail');
const detailMenu = root.querySelector('#detail-menu');
let activePlate = 0;
const deletedPlates = new Set();

plateSlides.forEach(({ image }) => {
  const preload = new Image();
  preload.src = image;
});

function renderCarousel() {
  plateElements.forEach((plate, index) => {
    if (deletedPlates.has(index)) {
      plate.style.visibility = 'hidden';
      plate.style.pointerEvents = 'none';
      plate.setAttribute('aria-hidden', 'true');
      return;
    }
    plate.style.visibility = 'visible';
    plate.style.pointerEvents = '';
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
  const next = nextAvailablePlate(activePlate, direction);
  if (next === null) return;
  activePlate = next;
  renderCarousel();
}

function nextAvailablePlate(from, direction) {
  for (let step = 1; step <= plateElements.length; step += 1) {
    const index = (from + direction * step + plateElements.length * 2) % plateElements.length;
    if (!deletedPlates.has(index)) return index;
  }
  return null;
}

function removeSavedPlate(slide, card, index) {
  if (card.dataset.deleting === 'true') return;
  card.dataset.deleting = 'true';
  delete card.dataset.longPressed;
  card.classList.remove('is-shaking', 'is-delete-mode');
  card.classList.add('is-removing');
  window.setTimeout(() => {
    deletedPlates.add(index);
    delete card.dataset.deleting;
    const next = nextAvailablePlate(index, 1);
    if (next !== null) activePlate = next;
    renderCarousel();
  }, 200);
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
root.querySelector('.persistent-logo').addEventListener('click', (event) => {
  if (activePage !== 'menu') return;
  event.preventDefault();
  event.stopImmediatePropagation();
}, true);
root.querySelector('#scroll-next').addEventListener('click', () => goToPage('#menu-page'));
root.querySelector('#scroll-home').addEventListener('click', () => goToPage('#home-page'));
const detailImage = root.querySelector('#detail-image');
const detailPhoto = root.querySelector('.detail-photo');
const receipt = root.querySelector('.detail-receipt');
const receiptTrack = root.querySelector('.detail-receipt-track');
const tornEdgePoints = [[0,66],[1.8,65.6],[3.6,65.1],[5.8,64.8],[7.8,64.2],[9.8,63.6],[12.1,62.4],[14.3,61.8],[16.4,60.4],[18.5,59.4],[20.7,58.1],[22.8,57.3],[24.7,55.7],[26.9,54.8],[29.1,53.2],[31.5,52.2],[33.9,51.1],[36.1,50.4],[38.4,49.1],[40.7,48.4],[43.1,47.5],[45.5,46.9],[47.9,45.9],[50.2,45.5],[52.6,44.8],[54.9,44.6],[57.2,43.8],[59.6,43.4],[61.8,42.5],[63.8,41.6],[65.7,40.7],[67.5,41.5],[69.4,41.1],[71.1,40.2],[73.1,39.3],[74.9,38.6],[76.7,37.5],[78.5,36.7],[80.4,35.8],[82.5,35.2],[84.5,34.8],[86.7,34.1],[88.9,33.6],[91.2,33.2],[93.4,32.8],[95.5,32.5],[97.7,32.2],[100,32]];
let photoOverscan = 0;
function updatePhotoOverscan() {
  const heroHeight = detailPage.clientHeight || window.innerHeight;
  photoOverscan = heroHeight * .34;
  detailPhoto.style.height = `${heroHeight + photoOverscan}px`;
  detailPhoto.style.setProperty('--photo-overscan', `${photoOverscan}px`);
  detailPhoto.style.setProperty('--photo-base-overhang', `${heroHeight * .12}px`);
  const points = tornEdgePoints.map(([x, y]) => `${x}% ${(heroHeight * y / 100).toFixed(2)}px`);
  points.push(`100% ${(heroHeight + photoOverscan).toFixed(2)}px`, `0 ${(heroHeight + photoOverscan).toFixed(2)}px`);
  detailPhoto.style.clipPath = `polygon(${points.join(',')})`;
}
function moveDetailPhoto(maskShift = 0, scroll = 0) {
  const heroHeight = detailPage.clientHeight || window.innerHeight;
  const photoShift = Math.min(scroll * .32, heroHeight * .34);
  const fastReceiptReturn = detailState === 'LEAVING' && hasPulledReceipt();
  const layerY = fastReceiptReturn
    ? detailExitTravel(detailProgress, heroHeight) - photoShift
    : maskShift - photoShift;
  detailPhoto.style.transform = `translate3d(0,${layerY.toFixed(2)}px,0)`;
}
const detailBack = root.querySelector('#close-recipe');
// Keep the back control outside the page stacking context so the fixed masthead,
// clipped photography, and the home carousel can never sit above its hit area.
root.append(detailBack);
let detailProgress = 0;
let detailState = 'HOME';
let detailFrame = 0;
let detailWatchdog = 0;
let detailRequest = 0;
const clamp01 = (value) => Math.max(0, Math.min(1, value));
const easeDetail = (value) => value * value * (3 - 2 * value);
function detailExitTravel(progress, heroHeight) {
  const exitPhase = clamp01((1 - progress) / .64);
  return heroHeight * 1.5 * (1 - Math.pow(1 - exitPhase, 3));
}
function hasPulledReceipt() {
  const heroHeight = detailPage.clientHeight || window.innerHeight;
  return detailPage.scrollTop > heroHeight * .05263;
}
function setReceiptOffset(scroll, progress = detailProgress) {
  const heroHeight = detailPage.clientHeight || window.innerHeight;
  const receiptTravel = Math.min(scroll, heroHeight * .95);
  const exitDrop = detailState === 'LEAVING' && hasPulledReceipt() ? detailExitTravel(progress, heroHeight) : 0;
  receipt.style.setProperty('--receipt-y', `${-receiptTravel + exitDrop}px`);
}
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
  setReceiptOffset(detailPage.scrollTop, p);
  pageScroll.classList.toggle('is-detail-transition', p > 0);
  root.querySelector('.persistent-header').style.opacity = String(1 - clamp01(p * 2));
  root.querySelector('.persistent-header').style.pointerEvents = p > 0 ? 'none' : '';
  const reveal = clamp01((p - .02) / .98);
  const maskShift = (1 - reveal) * pageScroll.clientHeight * .75;
  moveDetailPhoto(maskShift, detailPage.scrollTop);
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
  detailBack.style.opacity = phase(.72, .96).toFixed(3);
  detailBack.style.pointerEvents = detailState === 'DETAIL' ? 'auto' : 'none';
  detailMenu.style.pointerEvents = p > .72 ? 'auto' : 'none';
  root.querySelector('.detail-scroll-hint').style.pointerEvents = p === 1 ? 'auto' : 'none';
}

function paintDetailImages(maskShift, progress) {
  const scroll = progress === 1 || detailState === 'LEAVING' ? detailPage.scrollTop : 0;
  // Keep the original subtle image-to-mask parallax during the page transition;
  // detail scrolling moves the complete clipped photo layer as one composition.
  const fastReceiptReturn = detailState === 'LEAVING' && hasPulledReceipt();
  const y = fastReceiptReturn ? 0 : -maskShift * .72 + (1 - progress) * 52;
  const scale = fastReceiptReturn ? 1 : 1.06 - progress * .06;
  const transform = `translate3d(0,${y.toFixed(2)}px,0) scale(${scale.toFixed(4)})`;
  detailImage.style.transform = transform;
}

function updateReceiptHeight() {
  receiptTrack.style.setProperty('--receipt-height', `${receipt.offsetHeight}px`);
  // The track must be long enough for the naturally sized ticket to travel
  // from below the viewport until its final lines have passed through view.
  receiptTrack.style.setProperty('--receipt-travel', `${Math.max(120, receipt.offsetHeight + detailPage.clientHeight * .05)}px`);
}

function updateReceiptScroll() {
  const scroll = detailPage.scrollTop;
  const heroHeight = detailPage.clientHeight || window.innerHeight;
  const linkedTravel = Math.min(scroll * .32, heroHeight * .34);
  // Stop the paper near the top of the viewport instead of pulling it
  // completely out of view. The photo continues its slower parallax behind it.
  setReceiptOffset(scroll);
  const copyProgress = clamp01(scroll / (heroHeight * .72));
  detailPage.style.setProperty('--receipt-copy-opacity', String(1 - copyProgress));
  detailPage.style.setProperty('--receipt-copy-y', `${-linkedTravel}px`);
  detailPage.style.setProperty('--receipt-hint-opacity', String(1 - clamp01(scroll / 110)));
  if (detailState === 'DETAIL') {
    moveDetailPhoto(0, scroll);
    paintDetailImages(0, 1);
  }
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
  if (detailState === 'HOME' || detailState === 'LEAVING') return;
  animateDetail(0, () => {
    detailPage.scrollTop = 0;
    updateReceiptScroll();
    onDone?.();
  });
}
root.querySelector('#open-recipe').addEventListener('click', openRecipe);
detailBack.addEventListener('click', (event) => { event.preventDefault(); event.stopPropagation(); closeRecipe(); });
detailMenu.addEventListener('click', () => closeRecipe(() => goToPage('#menu-page')));
let pageDrag;
const dragThreshold = 6;
pageScroll.addEventListener('pointerdown', (event) => {
  if (event.button !== 0 || event.target.closest('button,a,.menu-window,.carousel-controls,.scroll-cue')) return;
  pageDrag = { id: event.pointerId, x: event.clientX, y: event.clientY, startY: event.clientY, startedAt: performance.now(), mode: null, captured: false, startProgress: detailProgress, carousel: !!event.target.closest('.carousel-stage') };
});
pageScroll.addEventListener('pointermove', (event) => {
  if (!pageDrag || event.pointerId !== pageDrag.id || activePage === 'menu') return;
  const dx = event.clientX - pageDrag.x;
  const dy = event.clientY - pageDrag.y;
  if (!pageDrag.mode && Math.max(Math.abs(dx), Math.abs(dy)) >= dragThreshold) {
    if (pageDrag.carousel && Math.abs(dx) > Math.abs(dy) * 1.2 && detailState === 'HOME') pageDrag.mode = 'horizontal';
    else if (Math.abs(dy) > Math.abs(dx) * 1.2 && detailState === 'DETAIL') {
      pageDrag.mode = 'receipt';
      pageDrag.y = event.clientY;
      pageDrag.startScroll = detailPage.scrollTop;
      pageDrag.startProgress = detailProgress;
    }
    else if (Math.abs(dy) > Math.abs(dx) * 1.2 && (detailState !== 'HOME' || dy < 0)) {
      if (detailState === 'HOME' && !detailPhotos[activePlate].ready) return;
      if (detailState === 'HOME') prepareRecipe();
      cancelAnimationFrame(detailFrame);
      window.clearTimeout(detailWatchdog);
      pageDrag.mode = 'vertical';
      pageDrag.y = event.clientY;
      pageDrag.startProgress = detailProgress;
      detailState = dy < 0 ? 'ENTERING' : 'LEAVING';
    } else return;
    if (pageDrag.mode && !pageDrag.captured) {
      try { pageScroll.setPointerCapture(event.pointerId); pageDrag.captured = true; } catch {}
    }
  }
  if (pageDrag.mode === 'vertical') {
    event.preventDefault();
    setDetailProgress(pageDrag.startProgress - (event.clientY - pageDrag.y) / (pageScroll.clientHeight * .82));
  } else if (pageDrag.mode === 'receipt') {
    event.preventDefault();
    const delta = pageDrag.y - event.clientY;
    if (delta < 0 && pageDrag.startScroll <= 2) {
      detailState = 'LEAVING';
      setDetailProgress(Math.max(0, pageDrag.startProgress + delta / (pageScroll.clientHeight * .82)));
    } else {
      detailPage.scrollTop = Math.max(0, pageDrag.startScroll + delta);
      updateReceiptScroll();
    }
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
  else if (drag.mode === 'receipt' && detailState === 'LEAVING') animateDetail(detailProgress <= .82 ? 0 : 1);
  else if (drag.mode === 'receipt') {
    const delta = drag.startY - event.clientY;
    const elapsed = Math.max(1, performance.now() - drag.startedAt);
    const flick = Math.abs(delta) >= 28 && elapsed < 650 && Math.abs(delta) / elapsed > .12;
    if (delta > 0 && flick) detailPage.scrollTo({ top: detailPage.scrollHeight, behavior: 'smooth' });
    else if (delta < 0 && (flick || detailPage.scrollTop < 36)) detailPage.scrollTo({ top: 0, behavior: 'smooth' });
  }
  else if (drag.mode === 'horizontal' && Math.abs(event.clientX - drag.x) > 42) moveCarousel(event.clientX < drag.x ? 1 : -1);
  else if (activePage === 'menu' && event.clientY - drag.y > 55) goToPage('#home-page');
});
const cancelPageDrag = (event) => {
  if (event && pageDrag && event.pointerId !== pageDrag.id) return;
  if (!pageDrag) return;
  const mode = pageDrag.mode;
  pageDrag = undefined;
  if (mode === 'vertical' || mode === 'receipt' && detailState === 'LEAVING') animateDetail(detailProgress >= .5 ? 1 : 0);
  else if (mode === 'receipt') { detailPage.scrollTo({ top: detailPage.scrollTop, behavior: 'smooth' }); updateReceiptScroll(); }
};
pageScroll.addEventListener('pointercancel', cancelPageDrag);
pageScroll.addEventListener('lostpointercapture', cancelPageDrag);
document.addEventListener('visibilitychange', () => {
  if (document.hidden && (detailState === 'ENTERING' || detailState === 'LEAVING')) recoverDetail();
});
window.addEventListener('resize', () => { updatePhotoOverscan(); setDetailProgress(detailProgress); updateReceiptHeight(); updateReceiptScroll(); }, { passive: true });
renderCarousel();
updatePhotoOverscan();
setDetailProgress(0);
root.querySelectorAll('.postcard').forEach((card) => {
  const toggle = card.querySelector('.postcard-toggle');
  const deleteButton = card.querySelector('.postcard-delete');
  const slide = card.closest('.plate-slide');
  const plateIndex = Number(slide.dataset.plateIndex);
  let pressTimer = 0;
  const flip = () => {
    const expanded = card.dataset.expanded === 'true';
    card.dataset.expanded = String(!expanded);
    card.querySelector('.ingredient-drawer').setAttribute('aria-hidden', String(expanded));
    toggle.setAttribute('aria-label', expanded ? 'Show ingredients' : 'Hide ingredients');
    toggle.setAttribute('aria-expanded', String(!expanded));
  };
  card.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 || event.target.closest('.postcard-delete')) return;
    window.clearTimeout(pressTimer);
    delete card.dataset.longPressed;
    pressTimer = window.setTimeout(() => {
      card.dataset.longPressed = 'true';
      card.classList.add('is-shaking', 'is-delete-mode');
    }, 520);
  });
  card.addEventListener('contextmenu', (event) => event.preventDefault());
  ['pointerup', 'pointercancel', 'pointerleave'].forEach((type) => card.addEventListener(type, () => window.clearTimeout(pressTimer)));
  card.addEventListener('click', (event) => {
    if (event.target.closest('.postcard-delete')) return;
    if (card.dataset.longPressed === 'true') {
      delete card.dataset.longPressed;
      event.preventDefault();
      return;
    }
    if (event.target.closest('button') && !event.target.closest('.postcard-toggle')) return;
    flip();
  });
  deleteButton.addEventListener('click', (event) => {
    event.preventDefault();
    event.stopPropagation();
    removeSavedPlate(slide, card, plateIndex);
  });
});
pageScroll.addEventListener('click', (event) => {
  if (event.target.closest('.postcard')) return;
  root.querySelectorAll('.postcard.is-delete-mode').forEach((card) => {
    card.classList.remove('is-shaking', 'is-delete-mode');
    delete card.dataset.longPressed;
  });
});

const menuWindow = root.querySelector('.menu-window');
const menuTrack = root.querySelector('.menu-track');
const film = createFilmCarousel(root.querySelector('#preview-film'), menuItems, 1);
let selectedIndex = 1;
const featureDetail = root.querySelector('#fridge-detail');
const featureSheet = root.querySelector('.fridge-inventory-sheet');
const featureTransition = root.querySelector('#feature-shared-transition');
const featureTransitionHost = root.querySelector('#feature-shared-host');
const featureTransitionPath = root.querySelector('#feature-shared-path');
let featureTransitionImage = null;
let featureSharedOrigin = null;
const preview = root.querySelector('.visual-preview');
const menuEyebrow = root.querySelector('.eyebrow');
const menuTagline = root.querySelector('.tagline');
const menuReturnCue = root.querySelector('#scroll-home');
const persistentHeader = root.querySelector('.persistent-header');
let featureProgress = 0;
let featureFrame = 0;
let featureState = 'MENU';
let featureOpening = false;
let featureClosing = false;
let featureSlotHidden = false;
let featureFrameGeometry = null;
let featureSheetTravel = 420;
const featureViewport = { width: 393, height: 852 };
const featureClamp = (value) => Math.max(0, Math.min(1, value));
const featureEase = (t) => {
  let lo = 0, hi = 1, u = t;
  for (let i = 0; i < 14; i += 1) {
    u = (lo + hi) / 2;
    const x = 3 * .45 * u * (1 - u) ** 2 + 3 * .25 * u ** 2 * (1 - u) + u ** 3;
    if (x < t) lo = u; else hi = u;
  }
  return 3 * u ** 2 * (1 - u) + u ** 3;
};
function interpolatePath(progress) {
  const values = featureFrameGeometry?.clip.match(/-?(?:\d+\.?\d*|\.\d+)/g)?.map(Number);
  if (!values || values.length !== 12) return featureFrameGeometry?.clip || '';
  // The image keeps its original, mapped rectangle for the entire transition.
  // Morph the crop in that same coordinate space while its parent moves with
  // one uniform scale. This never changes the image's aspect ratio or content.
  const end = featureFrameGeometry.targetClip;
  const points = values.map((value, index) => value + (end[index] - value) * progress);
  return `M${points[0].toFixed(2)} ${points[1].toFixed(2)} Q${points[2].toFixed(2)} ${points[3].toFixed(2)} ${points[4].toFixed(2)} ${points[5].toFixed(2)} L${points[6].toFixed(2)} ${points[7].toFixed(2)} Q${points[8].toFixed(2)} ${points[9].toFixed(2)} ${points[10].toFixed(2)} ${points[11].toFixed(2)} Z`;
}
function mapFilmFrameToTransition(frame) {
  const sourceSvg = frame.element.ownerSVGElement;
  const sourceToScreen = sourceSvg.getScreenCTM();
  const screenToTransition = featureTransition.getScreenCTM()?.inverse();
  if (!sourceToScreen || !screenToTransition) return frame;
  const baseMatrix = screenToTransition.multiply(sourceToScreen);
  const mapPoint = (x, y) => {
    return new DOMPoint(x, y).matrixTransform(baseMatrix);
  };
  const corners = [
    mapPoint(frame.x, frame.y),
    mapPoint(frame.x + frame.width, frame.y),
    mapPoint(frame.x, frame.y + frame.height),
    mapPoint(frame.x + frame.width, frame.y + frame.height),
  ];
  const xs = corners.map((point) => point.x);
  const ys = corners.map((point) => point.y);
  return {
    ...frame,
    x: Math.min(...xs), y: Math.min(...ys),
    width: Math.max(...xs) - Math.min(...xs),
    height: Math.max(...ys) - Math.min(...ys),
    baseMatrix,
  };
}
function paintFeatureProgress(progress) {
  featureProgress = featureClamp(progress);
  const p = featureProgress;
  // One eased progress drives the extraction, the fixed slot's neighboring
  // frames, and the opaque content sheet that stays attached to the image.
  const imageProgress = p;
  const launch = imageProgress;
  const heading = featureClamp((p - .3) / .5);
  menuPage.style.setProperty('--feature-progress', p.toFixed(4));
  menuWindow.style.transform = `translate3d(${-34 * p}%, -50%, 0) scale(${1 - .15 * p})`;
  menuWindow.style.opacity = String(1 - p);
  menuWindow.style.pointerEvents = p > .001 ? 'none' : '';
  preview.style.removeProperty('opacity');
  preview.style.removeProperty('transform');
  film.setExtractionProgress(p);
  menuEyebrow.style.opacity = String(1 - p);
  menuTagline.style.opacity = String(1 - p);
  menuReturnCue.style.opacity = String(1 - p);
  persistentHeader.style.opacity = String(1 - p);
  persistentHeader.style.transform = `translate3d(-50%, ${-140 * p}%, 0)`;
  persistentHeader.style.pointerEvents = p > .001 ? 'none' : '';
  persistentHeader.querySelectorAll('*').forEach((element) => {
    // The feature-open CSS hides header descendants individually, so animate
    // their opacity too; otherwise they pop back when the state class clears.
    element.style.opacity = String(1 - p);
    element.style.pointerEvents = p > .001 ? 'none' : '';
  });
  featureDetail.style.setProperty('--feature-photo-opacity', '0');
  featureDetail.style.setProperty('--feature-header-opacity', heading.toFixed(4));
  featureDetail.style.setProperty('--feature-copy-opacity', heading.toFixed(4));
  featureDetail.style.setProperty('--feature-copy-y', `${(1 - heading) * 13}px`);
  featureDetail.style.setProperty('--feature-sheet-opacity', '1');
  const heroHeight = featureViewport.height * .44;
  const imageBottom = featureFrameGeometry
    ? featureFrameGeometry.clipBottom + (heroHeight - featureFrameGeometry.clipBottom) * imageProgress
    : heroHeight;
  // Keep the sheet tucked below the moving image at the start. As the shared
  // frame expands, the sheet is pulled upward from below the viewport and
  // meets the image edge at the end. The same progress reverses this motion.
  const imageBottomOffset = imageBottom - heroHeight;
  const sheetPull = featureSheetTravel * (1 - imageProgress);
  featureDetail.style.setProperty('--feature-sheet-y', `${imageBottomOffset + sheetPull}px`);
  featureDetail.style.visibility = p > 0 ? 'visible' : 'hidden';
  featureTransition.style.visibility = p > 0 || featureSlotHidden ? 'visible' : 'hidden';
  featureTransition.style.opacity = '1';
  const start = featureFrameGeometry;
  if (start && featureTransitionImage) {
    const scale = 1 + (start.target.scale - 1) * imageProgress;
    const x = start.target.x * imageProgress;
    const y = start.target.y * imageProgress;
    const matrix = start.baseMatrix;
    featureTransitionHost.setAttribute('transform', `translate(${x.toFixed(3)} ${y.toFixed(3)}) scale(${scale.toFixed(5)}) matrix(${matrix.a} ${matrix.b} ${matrix.c} ${matrix.d} ${matrix.e} ${matrix.f})`);
    featureTransitionPath.setAttribute('d', interpolatePath(imageProgress));
  }
  featureDetail.setAttribute('aria-hidden', String(p < .995));
}
function animateFeatureDetail(target, onComplete) {
  cancelAnimationFrame(featureFrame);
  featureFrame = 0;
  featureClosing = !target;
  const from = featureProgress;
  const to = target ? 1 : 0;
  const settle = (open) => {
    featureState = open ? 'DETAIL' : 'MENU';
    menuPage.classList.toggle('is-feature-open', open);
    menuPage.classList.toggle('is-feature-active', open);
    root.classList.toggle('is-feature-open', open);
    featureDetail.setAttribute('aria-hidden', String(!open));
    featureTransition.style.visibility = open ? 'visible' : 'hidden';
  };
  if (Math.abs(from - to) < .001) {
    paintFeatureProgress(to);
    settle(!!target);
    onComplete?.();
    return;
  }
  featureState = target ? 'ENTERING' : 'LEAVING';
  const startTime = performance.now();
  const duration = (target ? 840 : 620) * Math.abs(to - from);
  const tick = (now) => {
    const t = featureClamp((now - startTime) / duration);
    paintFeatureProgress(from + (to - from) * featureEase(t));
    if (t < 1) {
      featureFrame = requestAnimationFrame(tick);
      return;
    }
    featureFrame = 0;
    paintFeatureProgress(to);
    settle(!!target);
    onComplete?.();
  };
  featureFrame = requestAnimationFrame(tick);
}
async function openFridgeDetail() {
  if (featureOpening || selectedIndex !== 1 || featureState !== 'MENU') return;
  featureOpening = true;
  try {
    if (selectedIndex !== 1 || featureState !== 'MENU') return;
    const sourceFrame = film.getSharedFrame();
    if (!sourceFrame?.source || !sourceFrame.element || !Number.isFinite(sourceFrame.width)) return;
    const frame = mapFilmFrameToTransition(sourceFrame);
    const scale = Math.max(featureViewport.width * 1.2 / frame.width, featureViewport.height * .44 / frame.height);
    frame.target = {
      scale,
      x: featureViewport.width / 2 - (frame.x + frame.width / 2) * scale,
      y: featureViewport.height * .22 - (frame.y + frame.height / 2) * scale,
    };
    const finalMatrix = new DOMMatrix().translate(frame.target.x, frame.target.y).scale(scale).multiply(frame.baseMatrix);
    const finalInverse = finalMatrix.inverse();
    const endCorners = [[0, 0], [featureViewport.width, 0], [featureViewport.width, featureViewport.height * .44], [0, featureViewport.height * .44]]
      .map(([x, y]) => new DOMPoint(x, y).matrixTransform(finalInverse));
    frame.targetClip = [endCorners[0].x, endCorners[0].y, endCorners[0].x, endCorners[0].y,
      endCorners[1].x, endCorners[1].y, endCorners[2].x, endCorners[2].y,
      endCorners[3].x, endCorners[3].y, endCorners[3].x, endCorners[3].y];
    const clipNumbers = frame.clip.match(/-?(?:\d+\.?\d*|\.\d+)/g).map(Number);
    frame.clipBottom = Math.max(...clipNumbers.filter((_, index) => index % 2 === 1)
      .map((y) => new DOMPoint(0, y).matrixTransform(frame.baseMatrix).y));
    featureFrameGeometry = frame;
    featureSheetTravel = Math.max(featureSheet.offsetHeight || 0, featureViewport.height * .56);
    featureSlotHidden = true;
    featureSharedOrigin = {
      parent: sourceFrame.parent,
      nextSibling: sourceFrame.nextSibling,
      clipPath: sourceFrame.originalClipPath,
      x: sourceFrame.x,
      y: sourceFrame.y,
      width: sourceFrame.width,
      height: sourceFrame.height,
    };
    featureTransitionImage = frame.element;
    featureTransitionHost.appendChild(featureTransitionImage);
    featureTransitionImage.removeAttribute('clip-path');
    featureTransitionPath.setAttribute('d', frame.clip);
    featureTransitionHost.setAttribute('clip-path', 'url(#feature-shared-clip)');
    const matrix = frame.baseMatrix;
    featureTransitionHost.setAttribute('transform', `matrix(${matrix.a} ${matrix.b} ${matrix.c} ${matrix.d} ${matrix.e} ${matrix.f})`);
    film.setExtractionProgress(0);
    menuPage.classList.add('is-feature-active');
    paintFeatureProgress(0);
    animateFeatureDetail(1);
  } finally {
    featureOpening = false;
  }
}
// Capture the close action at the app boundary so nested page/gesture handlers
// cannot swallow it. Closing deliberately returns to the retained menu scene
// immediately; the menu DOM and its scroll position are never reinitialized.
function finishCloseFeatureDetail() {
  cancelAnimationFrame(featureFrame);
  featureFrame = 0;
  featureProgress = 0;
  featureState = 'MENU';
  removeUsedInventoryRows();
  featureOpening = false;
  featureClosing = false;
  featureSlotHidden = false;
  if (featureTransitionImage && featureSharedOrigin?.parent) {
    featureTransitionImage.setAttribute('clip-path', featureSharedOrigin.clipPath);
    featureTransitionImage.setAttribute('x', featureSharedOrigin.x);
    featureTransitionImage.setAttribute('y', featureSharedOrigin.y);
    featureTransitionImage.setAttribute('width', featureSharedOrigin.width);
    featureTransitionImage.setAttribute('height', featureSharedOrigin.height);
    featureSharedOrigin.parent.insertBefore(
      featureTransitionImage,
      featureSharedOrigin.nextSibling?.parentNode === featureSharedOrigin.parent ? featureSharedOrigin.nextSibling : null,
    );
    featureTransitionImage.style.opacity = '1';
  }
  featureTransitionImage = null;
  featureSharedOrigin = null;
  featureTransitionHost.removeAttribute('transform');
  featureTransitionHost.removeAttribute('clip-path');
  film.setExtractionProgress(0);
  // A stale page-level transition can otherwise leave the home carousel above
  // the menu. Restore the retained menu scene explicitly without remounting it.
  homePage.getAnimations().forEach((animation) => animation.cancel());
  menuPage.getAnimations().forEach((animation) => animation.cancel());
  pageScroll.style.removeProperty('transform');
  delete pageScroll.dataset.transitioning;
  activePage = 'menu';
  homePage.style.zIndex = '1';
  homePage.style.transform = 'translate3d(0,100%,0)';
  homePage.style.visibility = 'hidden';
  menuPage.style.zIndex = '2';
  menuPage.style.transform = 'translate3d(0,0%,0)';
  menuPage.style.visibility = 'visible';
  menuPage.style.pointerEvents = 'auto';
  // Normalize any stale recipe-detail state as well. The feature detail is
  // nested in the menu scene, so leaving the menu's parent scene hidden (or
  // the recipe detail's transition class active) can strand the UI on the
  // home postcard with its header and controls faded out.
  detailFrame && cancelAnimationFrame(detailFrame);
  detailFrame = 0;
  window.clearTimeout(detailWatchdog);
  detailWatchdog = 0;
  detailProgress = 0;
  detailState = 'HOME';
  detailPage.style.visibility = 'hidden';
  detailPage.style.pointerEvents = 'none';
  detailPage.style.zIndex = '0';
  pageScroll.classList.remove('is-detail', 'is-detail-transition');
  root.querySelector('.home-footer').style.setProperty('--detail-ui-opacity', '1');
  root.querySelector('.home-feature-entry').style.setProperty('--detail-ui-opacity', '1');
  menuPage.classList.remove('is-feature-open', 'is-feature-active');
  root.classList.remove('is-feature-open');
  menuPage.style.removeProperty('--feature-progress');
  featureDetail.setAttribute('aria-hidden', 'true');
  ['--feature-photo-opacity', '--feature-header-opacity', '--feature-copy-opacity', '--feature-copy-y', '--feature-sheet-opacity', '--feature-sheet-y'].forEach((name) => featureDetail.style.removeProperty(name));
  featureTransition.style.visibility = 'hidden';
  featureTransition.style.opacity = '0';
  featureDetail.style.removeProperty('visibility');
  menuWindow.style.removeProperty('transform');
  menuWindow.style.removeProperty('opacity');
  menuWindow.style.removeProperty('pointer-events');
  preview.style.removeProperty('opacity');
  preview.style.removeProperty('transform');
  menuEyebrow.style.removeProperty('opacity');
  menuTagline.style.removeProperty('opacity');
  menuReturnCue.style.removeProperty('opacity');
  persistentHeader.style.removeProperty('opacity');
  persistentHeader.style.removeProperty('transform');
  persistentHeader.style.removeProperty('pointer-events');
  persistentHeader.querySelectorAll('*').forEach((element) => {
    element.style.removeProperty('opacity');
    element.style.removeProperty('pointer-events');
  });
  window.clearTimeout(settleTimer);
  window.clearTimeout(selectionClickTimer);
  settleTimer = 0;
  selectionClickTimer = 0;
  clickTargetButton = null;
  pendingSelection = null;
  openAfterSelection = null;
  menuWindow.classList.remove('is-programmatic-scroll');
}
function closeFeatureDetail(event) {
  event?.preventDefault();
  event?.stopPropagation();
  if (featureState === 'LEAVING') return;
  featureOpening = false;
  featureClosing = true;
  // Reuse the same shared-image timeline in reverse. The detail remains above
  // the SVG transition layer until its final frame, then the existing scene
  // cleanup restores the retained feature list.
  animateFeatureDetail(0, finishCloseFeatureDetail);
}
// Handle the feature back action at the app boundary in capture phase. This
// keeps nested gesture/click handlers from consuming the only way back to the
// still-mounted function list.
root.addEventListener('click', (event) => {
  const backButton = event.target instanceof Element
    ? event.target.closest('#fridge-feature-back')
    : null;
  if (!backButton) return;
  event.preventDefault();
  event.stopImmediatePropagation();
  closeFeatureDetail();
}, true);
const inventoryList = root.querySelector('.inventory-list');
function removeUsedInventoryRows() {
  inventoryList.querySelectorAll('.inventory-row.is-used').forEach((row) => row.remove());
  root.querySelector('#fridge-item-count').textContent = String(inventoryList.children.length).padStart(2, '0');
}
function freshnessDays(row) {
  const label = row.querySelector('.inventory-freshness')?.textContent.trim().toUpperCase() || '';
  return label === 'TODAY' ? 0 : Number(label.match(/\d+/)?.[0] ?? Infinity);
}
let inventoryMotionToken = 0;
function arrangeInventory(animatedRows, fromRects) {
  const rows = [...inventoryList.children];
  const unused = rows.filter((item) => !item.classList.contains('is-used'))
    .sort((a, b) => freshnessDays(a) - freshnessDays(b));
  const used = rows.filter((item) => item.classList.contains('is-used'));
  [...unused, ...used].forEach((item) => inventoryList.append(item));
  const targets = [...inventoryList.children];
  const token = ++inventoryMotionToken;
  targets.forEach((item) => {
    const oldIndex = animatedRows.indexOf(item);
    const deltaY = fromRects[oldIndex]?.top - item.getBoundingClientRect().top;
    if (!Number.isFinite(deltaY) || Math.abs(deltaY) < 1) return;
    item.classList.add('is-moving');
    item.style.setProperty('--row-shift', `${deltaY}px`);
  });
  requestAnimationFrame(() => requestAnimationFrame(() => {
    targets.forEach((item) => item.style.setProperty('--row-shift', '0px'));
  }));
  // A timeout fallback guarantees the next USE remains available even when
  // the browser suppresses transitionend (for example, reduced motion).
  window.setTimeout(() => {
    if (token !== inventoryMotionToken) return;
    targets.forEach((item) => {
      item.classList.remove('is-moving');
      item.style.removeProperty('--row-shift');
    });
  }, 560);
}
root.querySelectorAll('.inventory-used').forEach((button) => {
  button.addEventListener('click', () => {
    const row = button.closest('.inventory-row');
    if (row.classList.contains('is-moving')) return;
    const used = row.classList.contains('is-used');
    const rows = [...inventoryList.children];
    const from = rows.map((item) => item.getBoundingClientRect());
    if (used) {
      row.classList.remove('is-used');
      button.setAttribute('aria-pressed', 'false');
      // Reinsert into the unused group; arrangeInventory sorts by expiry.
    } else {
      row.classList.add('is-used');
      button.setAttribute('aria-pressed', 'true');
      inventoryList.append(row);
    }
    arrangeInventory(rows, from);
    const remaining = inventoryList.querySelectorAll('.inventory-row:not(.is-used)').length;
    root.querySelector('#fridge-item-count').textContent = String(remaining).padStart(2, '0');
  });
});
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
let selectionClickTimer = 0;
let pendingSelection = null;
let openAfterSelection = null;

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
  const openTarget = openAfterSelection;
  openAfterSelection = null;
  if (openTarget !== null && openTarget === selectedIndex && openTarget === 1) openFridgeDetail();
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
  mouseDrag = { pointerId: event.pointerId, startY: event.clientY, startScrollTop: menuWindow.scrollTop, moved: false, captured: false };
});
menuWindow.addEventListener('pointermove', (event) => {
  if (!mouseDrag || event.pointerId !== mouseDrag.pointerId) return;
  const delta = event.clientY - mouseDrag.startY;
  if (Math.abs(delta) >= dragThreshold && !mouseDrag.moved) {
    mouseDrag.moved = true;
    try { menuWindow.setPointerCapture(event.pointerId); mouseDrag.captured = true; } catch {}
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
menuWindow.addEventListener('lostpointercapture', finishMouseDrag);

function scrollToFeature(targetIndex, expandWhenSelected = false) {
  window.clearTimeout(settleTimer);
  openAfterSelection = expandWhenSelected ? targetIndex : null;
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
  if (targetLoopIndex === undefined) return;
  // Select the closest repeated copy, including the 01/06 wrap at the seam.
  const itemRect = loopButtons[targetLoopIndex].getBoundingClientRect();
  const windowRect = menuWindow.getBoundingClientRect();
  const targetScrollTop = menuWindow.scrollTop + itemRect.top + itemRect.height / 2 - (windowRect.top + windowRect.height / 2);
  clickTargetButton = loopButtons[targetLoopIndex];
  menuWindow.classList.add('is-programmatic-scroll');
  menuWindow.scrollTo({ top: targetScrollTop, behavior: 'smooth' });
  settleTimer = window.setTimeout(finishClickScroll, 120);
}

loopButtons.forEach((button) => {
  button.addEventListener('click', () => {
    if (didDrag) return;
    const targetIndex = Number(button.dataset.index);
    const isSelected = button.classList.contains('is-selected');
    window.clearTimeout(selectionClickTimer);
    selectionClickTimer = 0;

    if (isSelected && targetIndex === 1) {
      pendingSelection = null;
      openAfterSelection = null;
      openFridgeDetail();
      return;
    }

    if (pendingSelection?.targetIndex === targetIndex) {
      pendingSelection = null;
      scrollToFeature(targetIndex, targetIndex === 1);
      return;
    }

    pendingSelection = { targetIndex };
    selectionClickTimer = window.setTimeout(() => {
      selectionClickTimer = 0;
      const pending = pendingSelection;
      pendingSelection = null;
      if (pending) scrollToFeature(pending.targetIndex);
    }, 260);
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
