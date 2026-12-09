import { menuItems, bottomNavigation, plateSlides, recipeIdeas, recipeCategories } from './menu-data.js';
import { App, PlateSlide } from './components.js';
import { createFilmCarousel } from './film-carousel.js';

const root = document.querySelector('#app');
root.innerHTML = App({ menuItems, bottomNavigation, plates: plateSlides, recommendations: recipeIdeas, recipeCategories });
// Suppress native browser drag ghosts even if an image is added dynamically.
root.addEventListener('dragstart', (event) => {
  if (event.target instanceof HTMLImageElement || event.target.closest?.('.page-scroll')) event.preventDefault();
});
const pageScroll = root.querySelector('#page-scroll');
const phoneViewToggle = root.querySelector('.desktop-phone-toggle');
phoneViewToggle?.addEventListener('click', () => {
  const enabled = root.classList.toggle('is-phone-view');
  phoneViewToggle.setAttribute('aria-pressed', String(enabled));
  phoneViewToggle.textContent = enabled ? 'Exit phone view' : 'Phone view';
});
history.scrollRestoration = 'manual';

const carouselStage = root.querySelector('.carousel-stage');
let plateElements = [...root.querySelectorAll('.plate-slide')];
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
  if (card.dataset.recipeId) syncFavoriteRecipe(card.dataset.recipeId, false, true);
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
  // Feature sheets manage their own exit. A drag inside one must never launch
  // the home/menu page transition while its shared image is still extracted.
  if (activePage === 'menu' && featureState !== 'MENU') return;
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
let detailPhotos = plateSlides.map(({ image }) => {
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

function prepareRecipe(recipeOverride) {
  const plate = recipeOverride || plateSlides[activePlate];
  detailPage.dataset.recipeId = plate.id;
  detailImage.src = plate.detailImage || plate.image;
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
  const duration = Math.max(220, (target ? 1050 : 1350) * Math.abs(target - from));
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
  if (event.button !== 0 || event.target.closest('button,a,.menu-window,.carousel-controls,.scroll-cue,.recipe-gallery,.feature-detail')) return;
  pageDrag = { id: event.pointerId, x: event.clientX, y: event.clientY, startY: event.clientY, startedAt: performance.now(), mode: null, captured: false, startProgress: detailProgress, carousel: !!event.target.closest('.carousel-stage'), blankHome: !event.target.closest('.plate-slide,.home-feature-entry,.home-footer,.home-nav,.greenplate-logo') };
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
    else if (pageDrag.blankHome && activePage === 'home' && detailState === 'HOME' && dy < 0 && Math.abs(dy) > Math.abs(dx) * 1.2) pageDrag.mode = 'home-menu';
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
  if (pageDrag.mode === 'home-menu') {
    event.preventDefault();
  } else if (pageDrag.mode === 'vertical') {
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
  if (drag.mode === 'home-menu') {
    const dragY = event.clientY - drag.startY;
    const quickSwipe = performance.now() - drag.startedAt < 420 && dragY < -38;
    if (dragY < -55 || quickSwipe) goToPage('#menu-page');
  } else if (drag.mode === 'vertical') {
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
  else if (drag.mode === 'horizontal') {
    if (Math.abs(event.clientX - drag.x) > 42) moveCarousel(event.clientX < drag.x ? 1 : -1);
  }
  else if (activePage === 'menu' && featureState === 'MENU' && event.clientY - drag.y > 55) goToPage('#home-page');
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
function bindHomePostcard(card, plateIndex) {
  if (card.dataset.galleryCard === 'true') return;
  const toggle = card.querySelector('.postcard-toggle');
  const deleteButton = card.querySelector('.postcard-delete');
  const slide = card.closest('.plate-slide');
  plateIndex = Number(slide.dataset.plateIndex);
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
}
root.querySelectorAll('.plate-slide .postcard').forEach((card) => bindHomePostcard(card));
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
const featurePanels = [...featureDetail.querySelectorAll('.fridge-inventory-sheet, .feature-panel')];
const featureDetailLabel = root.querySelector('#feature-detail-label');
const calorieSleep = featureDetail.querySelector('.calorie-sleep');
let calorieSleepTimer = 0;
calorieSleep.addEventListener('click', () => calorieSleep.classList.remove('is-asleep'));
const calorieShutter = featureDetail.querySelector('.calorie-shutter');
calorieShutter.addEventListener('click', () => {
  calorieSleep.classList.remove('is-asleep');
  calorieShutter.classList.add('is-capturing');
  window.setTimeout(() => calorieShutter.classList.remove('is-capturing'), 220);
});
const featureScenes = {
  community: { title: '04　/　THE SHARED TABLE', panel: 'community', panelHeight: '62%', minPanelHeight: 420, imageHeight: .38, reveal: [.30,.80], travel: .56 },
  calorie: { title: '01　/　CALORIE RECOGNITION', panel: 'calorie', panelHeight: '43%', minPanelHeight: 300, imageHeight: .57, reveal: [.24,.66], travel: .42 },
  fridge: { title: '02　/　FRIDGE INVENTORY', panel: 'fridge', panelHeight: '56%', minPanelHeight: 420, imageHeight: .44, reveal: [.30,.80], travel: .56 },
  recipe: { title: '03　/　RECIPE IDEAS', panel: 'recipe', panelHeight: '68%', minPanelHeight: 480, imageHeight: .32, reveal: [.22,.68], travel: .64 },
  profile: { title: '05　/　MY PAGE', panel: 'profile', panelHeight: '76%', minPanelHeight: 520, imageHeight: .24, reveal: [.18,.58], travel: .72 },
  settings: { title: '06　/　SETTINGS', panel: 'settings', panelHeight: '78%', minPanelHeight: 510, imageHeight: .18, reveal: [.16,.54], travel: .78 },
};
let activeFeatureId = 'fridge';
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
  // On close, the selected image returns ahead of the carousel frames. The
  // surrounding frames lag slightly behind, so their overlap grows gradually
  // beneath the same live image instead of popping in at the final handoff.
  const closing = featureState === 'LEAVING';
  const imageProgress = closing ? Math.pow(p, 1.18) : p;
  const frameProgress = closing ? Math.pow(p, .84) : p;
  const launch = imageProgress;
  const scene = featureScenes[activeFeatureId] || featureScenes.fridge;
  const heading = featureClamp((p - scene.reveal[0]) / (scene.reveal[1] - scene.reveal[0]));
  menuPage.style.setProperty('--feature-progress', p.toFixed(4));
  menuWindow.style.setProperty('--selected-highlight-opacity', String(1 - featureClamp(p / .32)));
  menuWindow.style.transform = `translate3d(${-34 * p}%, -50%, 0) scale(${1 - .15 * p})`;
  menuWindow.style.opacity = String(1 - p);
  menuWindow.style.pointerEvents = p > .001 ? 'none' : '';
  preview.style.removeProperty('opacity');
  preview.style.removeProperty('transform');
  film.setExtractionProgress(frameProgress);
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
  const heroHeight = featureViewport.height * scene.imageHeight;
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
async function openFeatureDetail() {
  if (featureOpening || !featureScenes[menuItems[selectedIndex]?.id] || featureState !== 'MENU') return;
  featureOpening = true;
  try {
    if (!featureScenes[menuItems[selectedIndex]?.id] || featureState !== 'MENU') return;
    const sourceFrame = film.getSharedFrame();
    if (!sourceFrame?.source || !sourceFrame.element || !Number.isFinite(sourceFrame.width)) return;
    const frame = mapFilmFrameToTransition(sourceFrame);
    activeFeatureId = menuItems[selectedIndex].id;
    window.clearTimeout(calorieSleepTimer);
    calorieSleep.classList.remove('is-asleep');
    const scene = featureScenes[activeFeatureId];
    if (!scene) return;
    featureDetail.dataset.feature = activeFeatureId;
    featurePanels.forEach((panel) => panel.classList.toggle('is-current', panel.dataset.panel === scene.panel));
    featureDetailLabel.textContent = scene.title;
    if (activeFeatureId === 'recipe') {
      resetRecipeGallery();
      requestAnimationFrame(applyRecipeDeck);
    }
    const scenePanel = featurePanels.find((panel) => panel.dataset.panel === scene.panel);
    scenePanel?.style.setProperty('--feature-panel-height', scene.panelHeight);
    scenePanel?.style.setProperty('--feature-panel-min-height', `${scene.minPanelHeight}px`);
    featureSheetTravel = Math.max(scenePanel?.offsetHeight || 0, featureViewport.height * scene.travel);
    const scale = Math.max(featureViewport.width * 1.2 / frame.width, featureViewport.height * scene.imageHeight / frame.height);
    frame.target = {
      scale,
      x: featureViewport.width / 2 - (frame.x + frame.width / 2) * scale,
      y: featureViewport.height * scene.imageHeight / 2 - (frame.y + frame.height / 2) * scale,
    };
    const finalMatrix = new DOMMatrix().translate(frame.target.x, frame.target.y).scale(scale).multiply(frame.baseMatrix);
    const finalInverse = finalMatrix.inverse();
    const endCorners = [[0, 0], [featureViewport.width, 0], [featureViewport.width, featureViewport.height * scene.imageHeight], [0, featureViewport.height * scene.imageHeight]]
      .map(([x, y]) => new DOMPoint(x, y).matrixTransform(finalInverse));
    frame.targetClip = [endCorners[0].x, endCorners[0].y, endCorners[0].x, endCorners[0].y,
      endCorners[1].x, endCorners[1].y, endCorners[2].x, endCorners[2].y,
      endCorners[3].x, endCorners[3].y, endCorners[3].x, endCorners[3].y];
    const clipNumbers = frame.clip.match(/-?(?:\d+\.?\d*|\.\d+)/g).map(Number);
    frame.clipBottom = Math.max(...clipNumbers.filter((_, index) => index % 2 === 1)
      .map((y) => new DOMPoint(0, y).matrixTransform(frame.baseMatrix).y));
    featureFrameGeometry = frame;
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
    animateFeatureDetail(1, () => {
      if (activeFeatureId === 'calorie') calorieSleepTimer = window.setTimeout(() => {
        if (featureState === 'DETAIL' && activeFeatureId === 'calorie') calorieSleep.classList.add('is-asleep');
      }, 160);
    });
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
  if (activeFeatureId === 'fridge') removeUsedInventoryRows();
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
  menuWindow.style.removeProperty('--selected-highlight-opacity');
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
function closeFeatureDetail(event, onDone) {
  event?.preventDefault();
  event?.stopPropagation();
  if (featureState === 'LEAVING') return;
  window.clearTimeout(calorieSleepTimer);
  calorieSleep.classList.remove('is-asleep');
  featureOpening = false;
  featureClosing = true;
  // Reuse the same shared-image timeline in reverse. The detail remains above
  // the SVG transition layer until its final frame, then the existing scene
  // cleanup restores the retained feature list.
  animateFeatureDetail(0, () => {
    finishCloseFeatureDetail();
    onDone?.();
  });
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

// Recipe cards share their identity with the homepage carousel. Favorites are
// stored by recipe id so the gallery and the corresponding homepage postcard
// always show the same state without copying or replacing either image.
const recipePanel = root.querySelector('.recipe-panel');
let favoriteRecipeIds = new Set();
try {
  localStorage.removeItem('eat-easy:favorites:v1');
} catch {}
function syncFavoriteRecipe(recipeId, isFavorite, deletingFromHome = false) {
  let homeIndex = plateSlides.findIndex((plate) => plate.id === recipeId);
  if (isFavorite && homeIndex < 0) {
    const recommendation = recipeIdeas.find((plate) => plate.id === recipeId);
    if (recommendation) {
      homeIndex = plateSlides.push(recommendation) - 1;
      const holder = document.createElement('div');
      holder.innerHTML = PlateSlide({ plate: recommendation, index: homeIndex });
      const slide = holder.firstElementChild;
      carouselStage.append(slide);
      plateElements.push(slide);
      bindHomePostcard(slide.querySelector('.postcard'), homeIndex);
      const image = new Image(); image.src = recommendation.image;
      const record = { ready: false, failed: false, promise: null };
      record.promise = image.decode().then(() => { record.ready = true; return true; }).catch(() => { record.failed = true; return false; });
      detailPhotos.push(record);
      renderCarousel();
    }
  }
  if (isFavorite) favoriteRecipeIds.add(recipeId);
  else favoriteRecipeIds.delete(recipeId);
  if (isFavorite && homeIndex >= 3) deletedPlates.delete(homeIndex);
  root.querySelectorAll('.postcard[data-recipe-id]').forEach((postcard) => {
    if (postcard.dataset.recipeId !== recipeId) return;
    postcard.classList.toggle('is-favorite', isFavorite);
    postcard.dataset.favorite = String(isFavorite);
    const stamp = postcard.querySelector('.postcard-stamp');
    if (stamp) stamp.innerHTML = isFavorite ? 'EAT EASY<br/>IN YOUR<br/>COLLECTION' : 'EAT EASY<br/>FRESH DAILY';
  });
  const galleryCard = [...recipePanel.querySelectorAll('.gallery-card')]
    .find((card) => card.dataset.recipeId === recipeId);
  const saveButton = galleryCard?.querySelector('.recipe-save');
  saveButton?.setAttribute('aria-pressed', String(isFavorite));
  if (saveButton) {
    saveButton.textContent = isFavorite ? '★' : '☆';
    saveButton.setAttribute('aria-label', isFavorite ? 'Remove from home favorites' : 'Save to home favorites');
  }
  const favoritesBar = root.querySelector('#home-favorites');
  const favoriteList = root.querySelector('#home-favorite-list');
  favoriteList?.replaceChildren(...[...favoriteRecipeIds].map((id) => {
    const recipe = recipeIdeas.find((item) => item.id === id) || plateSlides.find((item) => item.id === id);
    if (!recipe) return null;
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'home-favorite-chip';
    chip.dataset.recipeId = id;
    chip.textContent = recipe.title;
    chip.setAttribute('aria-label', `Remove ${recipe.title} from favorites`);
    return chip;
  }).filter(Boolean));
  if (favoritesBar) favoritesBar.hidden = favoriteRecipeIds.size === 0;
  if (!isFavorite && homeIndex >= 3 && !deletingFromHome) {
    deletedPlates.add(homeIndex);
    if (activePlate === homeIndex) activePlate = nextAvailablePlate(homeIndex, 1) ?? 0;
    renderCarousel();
  }
}
// Rehydrate the shared favorite IDs before the user can enter either surface.
// Each added home slide receives the same canonical object from recipeIdeas.
favoriteRecipeIds.forEach((recipeId) => syncFavoriteRecipe(recipeId, true));
recipePanel.addEventListener('click', (event) => {
  const button = event.target instanceof Element ? event.target.closest('button') : null;
  const card = button?.closest('.gallery-card');
  if (!button || !card) return;
  event.preventDefault();
  event.stopPropagation();
  if (button.matches('.recipe-like')) {
    const liked = button.getAttribute('aria-pressed') !== 'true';
    button.setAttribute('aria-pressed', String(liked));
    button.textContent = liked ? '♥' : '♡';
  } else if (button.matches('.recipe-save')) {
    syncFavoriteRecipe(card.dataset.recipeId, !favoriteRecipeIds.has(card.dataset.recipeId));
  } else if (button.matches('.recipe-discard')) {
    if (card.classList.contains('is-removing')) return;
    const cardIndex = activeRecipeCards().indexOf(card);
    card.classList.add('is-removing');
    window.setTimeout(() => {
      if (!card.isConnected) return;
      card.remove();
      if (cardIndex >= 0 && cardIndex < galleryActiveIndex) galleryActiveIndex -= 1;
      else if (cardIndex === galleryActiveIndex) galleryActiveIndex = Math.min(galleryActiveIndex, Math.max(0, activeRecipeCards().length - 1));
      applyRecipeDeck();
    }, 340);
  }
});

const recipeGallery = root.querySelector('.recipe-gallery');
const initialRecipeCards = [...recipeGallery.querySelectorAll('.gallery-card')].map((card) => card.cloneNode(true));
let recipeReturnGesture = null;
recipePanel.addEventListener('pointerdown', (event) => {
  if (event.pointerType !== 'touch' || event.target.closest('button,.recipe-gallery')) return;
  recipeReturnGesture = { id: event.pointerId, x: event.clientX, y: event.clientY, atTop: recipePanel.scrollTop <= 2 };
});
recipePanel.addEventListener('pointerup', (event) => {
  if (!recipeReturnGesture || event.pointerId !== recipeReturnGesture.id) return;
  const gesture = recipeReturnGesture;
  recipeReturnGesture = null;
  const dy = event.clientY - gesture.y;
  const dx = event.clientX - gesture.x;
  if (gesture.atTop && dy > 72 && Math.abs(dx) < dy * .65) {
    event.preventDefault();
    closeFeatureDetail(null, () => goToPage('#home-page'));
  }
});
recipePanel.addEventListener('pointercancel', () => { recipeReturnGesture = null; });
let galleryActiveIndex = 0;
let galleryDrag = null;
let gallerySettling = false;
let gallerySettleTimer = 0;
let gallerySettleToken = 0;
const extractedRecipeCardIds = new Set();
let suppressGalleryClickUntil = 0;
let wheelGalleryDelta = 0;
let wheelGalleryTimer = 0;
let wheelGalleryLocked = false;
let recipeToastTimer = 0;
function resetRecipeGallery() {
  window.clearTimeout(gallerySettleTimer);
  window.clearTimeout(recipeToastTimer);
  window.clearTimeout(wheelGalleryTimer);
  gallerySettleToken += 1;
  gallerySettleTimer = 0;
  recipeToastTimer = 0;
  wheelGalleryTimer = 0;
  wheelGalleryDelta = 0;
  wheelGalleryLocked = false;
  gallerySettling = false;
  galleryDrag = null;
  galleryActiveIndex = 0;
  extractedRecipeCardIds.clear();
  const toast = recipeGallery.querySelector('.recipe-edge-toast');
  toast?.classList.remove('is-visible');
  recipeGallery.querySelectorAll('.gallery-card').forEach((card) => card.remove());
  initialRecipeCards.forEach((card) => recipeGallery.insertBefore(card.cloneNode(true), toast));
  recipeGallery.querySelectorAll('.gallery-card').forEach((card) => {
    const isFavorite = favoriteRecipeIds.has(card.dataset.recipeId);
    const postcard = card.querySelector('.postcard');
    postcard?.classList.toggle('is-favorite', isFavorite);
    if (postcard) {
      postcard.dataset.favorite = String(isFavorite);
      const stamp = postcard.querySelector('.postcard-stamp');
      if (stamp) stamp.innerHTML = isFavorite ? 'EAT EASY<br/>IN YOUR<br/>COLLECTION' : 'EAT EASY<br/>FRESH DAILY';
    }
    const saveButton = card.querySelector('.recipe-save');
    saveButton?.setAttribute('aria-pressed', String(isFavorite));
    if (saveButton) {
      saveButton.textContent = isFavorite ? '★' : '☆';
      saveButton.setAttribute('aria-label', isFavorite ? 'Remove from home favorites' : 'Save to home favorites');
    }
  });
  applyRecipeDeck();
}
function showRecipeEndToast() {
  const toast = recipeGallery.querySelector('.recipe-edge-toast');
  if (!toast) return;
  toast.classList.add('is-visible');
  window.clearTimeout(recipeToastTimer);
  recipeToastTimer = window.setTimeout(() => toast.classList.remove('is-visible'), 1200);
}

function activeRecipeCards() {
  return [...recipeGallery.querySelectorAll('.gallery-card')]
    .filter((card) => !card.classList.contains('is-removing'));
}
function setRecipeCardPosition(card, y, scale, opacity, zIndex) {
  card.style.setProperty('--stack-y', `${y}px`);
  card.style.setProperty('--stack-scale', String(scale));
  card.style.setProperty('--stack-opacity', String(opacity));
  card.style.zIndex = String(zIndex);
}
function applyRecipeDeck({ resetCardId = null } = {}) {
  if (!recipeGallery) return;
  const allCards = [...recipeGallery.querySelectorAll('.gallery-card')];
  const cards = activeRecipeCards();
  galleryActiveIndex = Math.max(0, Math.min(galleryActiveIndex, Math.max(0, cards.length - 1)));
  const activeCard = cards[galleryActiveIndex];
  const peek = Math.max(12, Math.min(18, recipeGallery.clientWidth * .045));
  allCards.forEach((card) => {
    const index = cards.indexOf(card);
    const filtered = index < 0;
    const relative = index - galleryActiveIndex;
    const extracted = extractedRecipeCardIds.has(card.dataset.recipeId);
    // Only the active recipe is rendered as a visible postcard. The permanent
    // paper stack is supplied by the blank CSS decoration layers below it.
    const visible = !filtered && !extracted && card === activeCard;
    card.classList.toggle('is-hidden', !visible);
    card.classList.toggle('is-centered', card === activeCard);
    card.setAttribute('aria-current', String(card === activeCard));
    if (!visible) return;
    if (card === activeCard) setRecipeCardPosition(card, 0, 1.025, 1, 30);
    else {
      const depth = Math.abs(relative);
      const y = Math.sign(relative) * (peek + (depth - 1) * 9);
      setRecipeCardPosition(card, y, 1 - depth * .026, depth === 1 ? .58 : .34, 20 - depth);
    }
  });
  if (resetCardId) {
    const card = allCards.find((item) => item.dataset.recipeId === resetCardId);
    if (card && !card.classList.contains('is-hidden') && card !== activeCard) {
      const targetY = Number.parseFloat(card.style.getPropertyValue('--stack-y')) || 0;
      const targetScale = card.style.getPropertyValue('--stack-scale') || '.97';
      const targetOpacity = card.style.getPropertyValue('--stack-opacity') || '.58';
      card.style.transition = 'none';
      card.style.visibility = 'hidden';
      setRecipeCardPosition(card, targetY, Number.parseFloat(targetScale), 0, 19);
      requestAnimationFrame(() => {
        card.style.removeProperty('transition');
        card.style.visibility = 'visible';
        card.style.setProperty('--stack-opacity', targetOpacity);
      });
    }
  }
}
function settleRecipeTo(index, direction) {
  const cards = activeRecipeCards();
  const nextIndex = Math.max(0, Math.min(cards.length - 1, index));
  const outgoing = cards[galleryActiveIndex];
  const incoming = cards[nextIndex];
  if (!outgoing || !incoming || outgoing === incoming || gallerySettling) {
    if (outgoing && index > galleryActiveIndex && galleryActiveIndex === cards.length - 1) showRecipeEndToast();
    applyRecipeDeck();
    return;
  }
  gallerySettling = true;
  const settleToken = ++gallerySettleToken;
  const travel = Math.max(recipeGallery.clientHeight + 40, 240);
  recipeGallery.classList.add('is-settling');
  extractedRecipeCardIds.delete(incoming.dataset.recipeId);
  incoming.classList.remove('is-hidden');
  incoming.classList.add('is-centered');
  incoming.style.zIndex = '32';
  incoming.style.transition = 'none';
  incoming.style.setProperty('--stack-y', '0px');
  incoming.style.setProperty('--stack-scale', '1.025');
  incoming.style.setProperty('--stack-opacity', '0');
  incoming.style.visibility = 'hidden';
  incoming.getBoundingClientRect();
  requestAnimationFrame(() => {
    if (settleToken !== gallerySettleToken) return;
    incoming.style.removeProperty('transition');
    incoming.style.visibility = 'visible';
    incoming.style.setProperty('--stack-opacity', '1');
  });
  if (direction < 0) {
    // Reverse the extraction path for the previously extracted postcard:
    // begin above the viewport and glide down to the same centered position.
    incoming.style.transition = 'none';
    incoming.style.setProperty('--stack-y', `${-travel}px`);
    incoming.style.setProperty('--stack-opacity', '0');
    incoming.style.visibility = 'visible';
    incoming.getBoundingClientRect();
    outgoing.style.setProperty('--stack-opacity', '0');
    requestAnimationFrame(() => {
      if (settleToken !== gallerySettleToken) return;
      incoming.style.removeProperty('transition');
      incoming.style.setProperty('--stack-y', '0px');
      incoming.style.setProperty('--stack-opacity', '1');
    });
    window.clearTimeout(gallerySettleTimer);
    gallerySettleTimer = window.setTimeout(() => {
      if (settleToken !== gallerySettleToken) return;
      galleryActiveIndex = nextIndex;
      gallerySettling = false;
      recipeGallery.classList.remove('is-settling');
      outgoing.classList.remove('is-centered');
      outgoing.classList.add('is-hidden');
      outgoing.setAttribute('aria-current', 'false');
      outgoing.style.visibility = 'hidden';
      outgoing.style.setProperty('--stack-opacity', '0');
      incoming.classList.add('is-centered');
      incoming.setAttribute('aria-current', 'true');
      if (nextIndex === cards.length - 1) showRecipeEndToast();
    }, 660);
    return;
  }
  outgoing.style.zIndex = '31';
  outgoing.style.setProperty('--stack-y', `${-travel}px`);
  outgoing.style.setProperty('--stack-scale', '.985');
  outgoing.style.setProperty('--stack-opacity', '0');
  window.clearTimeout(gallerySettleTimer);
  gallerySettleTimer = window.setTimeout(() => {
    if (settleToken !== gallerySettleToken) return;
    galleryActiveIndex = nextIndex;
    gallerySettling = false;
    extractedRecipeCardIds.add(outgoing.dataset.recipeId);
    recipeGallery.classList.remove('is-settling');
    outgoing.classList.remove('is-centered');
    outgoing.setAttribute('aria-current', 'false');
    incoming.classList.add('is-centered');
    incoming.setAttribute('aria-current', 'true');
    if (nextIndex === cards.length - 1) showRecipeEndToast();
    // Park only after the card has fully faded. Disable transition while
    // resetting its offscreen coordinates so it cannot visibly fall back.
    outgoing.style.transition = 'none';
    outgoing.style.setProperty('--stack-y', `${Math.max(12, Math.min(18, recipeGallery.clientWidth * .045))}px`);
    outgoing.style.setProperty('--stack-scale', '.974');
    outgoing.style.visibility = 'hidden';
    outgoing.style.setProperty('--stack-opacity', '0');
    outgoing.classList.add('is-hidden');
    requestAnimationFrame(() => outgoing.style.removeProperty('transition'));
  }, 660);
}
function finishRecipeDrag(event) {
  if (!galleryDrag || event.pointerId !== galleryDrag.id) return;
  const gesture = galleryDrag;
  galleryDrag = null;
  recipeGallery.classList.remove('is-dragging');
  const delta = event.clientY - gesture.startY;
  const elapsed = performance.now() - gesture.startAt;
  const moved = Math.abs(delta) > 4;
  if (moved) suppressGalleryClickUntil = performance.now() + 320;
  const distanceTrigger = Math.abs(delta) >= 27;
  const flickTrigger = Math.abs(delta) >= 15 && elapsed <= 250;
  if (!distanceTrigger && !flickTrigger) {
    applyRecipeDeck();
    return;
  }
  const direction = delta < 0 ? 1 : -1;
  settleRecipeTo(galleryActiveIndex + direction, direction);
}
recipeGallery.addEventListener('pointerdown', (event) => {
  if (gallerySettling || event.target.closest('button') || (event.pointerType === 'mouse' && event.button !== 0)) return;
  const cards = activeRecipeCards();
  galleryDrag = { id: event.pointerId, startY: event.clientY, startAt: performance.now(), cards, startIndex: galleryActiveIndex, moved: false };
  recipeGallery.classList.add('is-dragging');
  try { recipeGallery.setPointerCapture(event.pointerId); } catch {}
});
recipeGallery.addEventListener('pointermove', (event) => {
  if (!galleryDrag || event.pointerId !== galleryDrag.id || gallerySettling) return;
  const delta = event.clientY - galleryDrag.startY;
  if (Math.abs(delta) < 1) return;
  if (Math.abs(delta) > 4) galleryDrag.moved = true;
  const direction = delta < 0 ? 1 : -1;
  const cards = galleryDrag.cards;
  const active = cards[galleryDrag.startIndex];
  const incomingIndex = galleryDrag.startIndex + direction;
  const incoming = cards[incomingIndex];
  const peek = Math.max(12, Math.min(18, recipeGallery.clientWidth * .045));
  const threshold = 27;
  // Let the incoming card keep traveling after release so the gesture never
  // snaps it back before it enters the center.
  const progress = Math.min(.62, Math.abs(delta) / (threshold * 1.6));
  if (!active) return;
  active.style.zIndex = '31';
  setRecipeCardPosition(active, delta, 1.025 - progress * .018, 1, 31);
});
recipeGallery.addEventListener('pointerup', finishRecipeDrag);
recipeGallery.addEventListener('pointercancel', finishRecipeDrag);
recipeGallery.addEventListener('lostpointercapture', finishRecipeDrag);
recipeGallery.addEventListener('click', (event) => {
  if (performance.now() < suppressGalleryClickUntil || event.target.closest('button')) return;
  const card = event.target.closest('.gallery-card');
  if (!card || card.classList.contains('is-removing') || card.classList.contains('is-hidden')) return;
  const targetIndex = activeRecipeCards().indexOf(card);
  if (targetIndex < 0 || targetIndex === galleryActiveIndex) return;
  settleRecipeTo(targetIndex, targetIndex > galleryActiveIndex ? 1 : -1);
});
recipeGallery.addEventListener('wheel', (event) => {
  event.preventDefault();
  if (gallerySettling) return;
  if (wheelGalleryLocked) return;
  wheelGalleryDelta += event.deltaY;
  window.clearTimeout(wheelGalleryTimer);
  if (Math.abs(wheelGalleryDelta) >= 24) {
    const direction = wheelGalleryDelta > 0 ? 1 : -1;
    wheelGalleryDelta = 0;
    wheelGalleryLocked = true;
    settleRecipeTo(galleryActiveIndex + direction, direction);
    wheelGalleryTimer = window.setTimeout(() => { wheelGalleryLocked = false; wheelGalleryTimer = 0; wheelGalleryDelta = 0; }, 420);
  } else {
    wheelGalleryTimer = window.setTimeout(() => { wheelGalleryTimer = 0; wheelGalleryDelta = 0; }, 160);
  }
}, { passive: false });
applyRecipeDeck();
root.querySelector('.capture-button').addEventListener('click', (event) => {
  const button = event.currentTarget;
  const saved = button.getAttribute('aria-pressed') !== 'true';
  button.setAttribute('aria-pressed', String(saved));
  button.textContent = saved ? 'SAVED TO TODAY’S LOG' : 'SAVE FOOD LOG';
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
  if (openTarget !== null && openTarget === selectedIndex && featureScenes[menuItems[openTarget].id]) openFeatureDetail();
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

    if (isSelected && featureScenes[menuItems[targetIndex]?.id]) {
      pendingSelection = null;
      openAfterSelection = null;
      openFeatureDetail();
      return;
    }

    if (pendingSelection?.targetIndex === targetIndex) {
      pendingSelection = null;
      scrollToFeature(targetIndex, !!featureScenes[menuItems[targetIndex]?.id]);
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

// Community uses the existing shared feature transition and canonical recipes.
const communityPanel = root.querySelector('.community-panel');
const communityFeed = communityPanel.querySelector('.community-feed');
const communityComposer = communityPanel.querySelector('dialog');
const communityRecipeConfirm = communityPanel.querySelector('.community-recipe-confirm');
let pendingCommunityRecipe = null;
communityRecipeConfirm.querySelector('.community-recipe-no').addEventListener('click', () => communityRecipeConfirm.close());
communityRecipeConfirm.addEventListener('close', () => { pendingCommunityRecipe = null; });
communityRecipeConfirm.querySelector('.community-recipe-yes').addEventListener('click', () => {
  const recipe = pendingCommunityRecipe;
  communityRecipeConfirm.close();
  if (!recipe || featureState !== 'DETAIL') return;
  closeFeatureDetail(null, () => {
    goToPage('#home-page');
    const waitForHome = () => { if (pageScroll.dataset.transitioning === 'true') { requestAnimationFrame(waitForHome); return; } prepareRecipe(recipe); animateDetail(1); };
    requestAnimationFrame(waitForHome);
  });
});
const communityRecipes = new Map([...plateSlides, ...recipeIdeas].map(recipe => [recipe.id, recipe]));
let communityFilter = 'all';
const communityPosts = recipeIdeas.slice(0, 3).map((recipe, index) => ({ id: `table-${index}`, author: ['Mina', 'Oliver', 'June'][index], initials: ['M','O','J'][index], story: ['A quiet lunch, a handful of greens, and a little time for myself.', 'Made this with what was already in the fridge. The simplest meals often stay with us.', 'Sunday light at the table. Sharing something warm with the people I love.'][index], image: recipe.image, recipeId: recipe.id, following: index === 0, mine: false, likes: [24,18,32][index], liked: false, saved: false, comments: [] }));
const communityEscape = value => String(value).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
function renderCommunity() {
  const posts = communityPosts.filter(post => communityFilter === 'all' || (communityFilter === 'mine' ? post.mine : post.following));
  communityFeed.innerHTML = posts.map(post => {
    const recipe = communityRecipes.get(post.recipeId);
    const saved = recipe ? favoriteRecipeIds.has(recipe.id) : post.saved;
    return `<article class="community-post" data-post="${post.id}"><header><span class="community-avatar">${post.initials}</span><div><b>${post.author}</b><small>AT THE SHARED TABLE</small></div></header><img class="community-photo" src="${communityEscape(post.image)}" alt="Dish shared by ${post.author}" draggable="false"><p>${communityEscape(post.story)}</p><div class="community-actions"><button data-action="like" aria-label="Like post" aria-pressed="${post.liked}">${post.liked ? '♥' : '♡'} <small>${post.likes}</small></button><button data-action="comment" aria-label="Show comments">↗ <small>${post.comments.length} comments</small></button><button data-action="save" aria-label="${recipe ? 'Save recipe to home' : 'Save post'}" aria-pressed="${saved}">${saved ? '★' : '☆'}</button></div>${recipe ? `<button class="community-recipe" data-action="recipe"><img src="${recipe.image}" alt=""><span><small>MAKE THIS RECIPE</small><b>${recipe.title}</b><em>View the recipe →</em></span></button>` : ''}<section class="community-comments" hidden>${post.comments.map(comment => `<p>${communityEscape(comment)}</p>`).join('')}<form><input aria-label="Your comment" maxlength="240" required placeholder="Leave a little note…"><button type="submit">Send</button></form></section></article>`;
  }).join('') || '<p class="community-empty">Your table is waiting.<br>Share the first story from your kitchen.</p>';
}
communityPanel.querySelectorAll('[data-feed]').forEach(button => button.addEventListener('click', () => {
  communityFilter = button.dataset.feed;
  communityPanel.querySelectorAll('[data-feed]').forEach(tab => tab.setAttribute('aria-pressed', String(tab === button)));
  renderCommunity(); communityPanel.scrollTop = 0;
}));
const communityRecipeInput = communityComposer.querySelector('[name="recipe"]');
const communityRecipeTrigger = communityComposer.querySelector('.community-recipe-trigger');
const communityRecipeValue = communityComposer.querySelector('#community-recipe-value');
const communityRecipeOptions = communityComposer.querySelector('.community-recipe-options');
const communityRecipeSearch = communityComposer.querySelector('.community-recipe-search');
const communityRecipeResults = communityComposer.querySelector('.community-recipe-results');
const communityRecipeUnused = communityComposer.querySelector('.community-recipe-unused');
const communityRecipeRail = communityComposer.querySelector('.community-recipe-scroll-rail');
const communityRecipeKnob = communityComposer.querySelector('.community-recipe-scroll-knob');
function syncCommunityRecipeRail() {
  if (communityRecipeRail.hidden) return;
  communityRecipeRail.style.height = `${communityRecipeOptions.clientHeight}px`;
  const maximum = Math.max(0, communityRecipeOptions.scrollHeight - communityRecipeOptions.clientHeight);
  const travel = Math.max(0, communityRecipeRail.clientHeight - communityRecipeKnob.offsetHeight - 8);
  const progress = maximum ? communityRecipeOptions.scrollTop / maximum : 0;
  communityRecipeKnob.style.top = `${4 + progress * travel}px`;
  communityRecipeKnob.setAttribute('aria-valuenow', String(Math.round(progress * 100)));
  communityRecipeKnob.setAttribute('aria-disabled', String(maximum === 0));
}
function renderCommunityRecipeOptions(query = '') {
  const term = query.trim().toLocaleLowerCase();
  communityRecipeResults.replaceChildren();
  const matches = [...communityRecipes.values()].filter(recipe =>
    recipe.title.toLocaleLowerCase().includes(term));
  for (const recipe of matches) {
    const option = document.createElement('button');
    option.type = 'button';
    option.className = 'community-recipe-option';
    option.setAttribute('role', 'option');
    option.setAttribute('aria-selected', String(communityRecipeInput.value === recipe.id));
    option.textContent = recipe.title;
    option.addEventListener('click', () => {
      communityRecipeInput.value = recipe.id;
      communityRecipeValue.textContent = recipe.title;
      setCommunityRecipeOptionsOpen(false);
      communityRecipeTrigger.focus();
    });
    communityRecipeResults.append(option);
  }
  if (!matches.length) {
    const empty = document.createElement('p');
    empty.className = 'community-recipe-no-results';
    empty.textContent = 'No matching recipes';
    communityRecipeResults.append(empty);
  }
  communityRecipeOptions.scrollTop = 0;
  requestAnimationFrame(syncCommunityRecipeRail);
}
function setCommunityRecipeOptionsOpen(open) {
  communityRecipeOptions.hidden = !open;
  communityRecipeRail.hidden = !open;
  communityRecipeTrigger.setAttribute('aria-expanded', String(open));
  if (open) {
    communityRecipeSearch.value = '';
    renderCommunityRecipeOptions();
    communityRecipeSearch.focus();
  }
}
let communityRailDrag = null;
communityRecipeOptions.addEventListener('scroll', syncCommunityRecipeRail, { passive:true });
communityRecipeRail.addEventListener('click', event => event.stopPropagation());
communityRecipeKnob.addEventListener('pointerdown', event => {
  if (event.button !== 0 || communityRecipeKnob.getAttribute('aria-disabled') === 'true') return;
  event.preventDefault();
  event.stopPropagation();
  communityRailDrag = { id:event.pointerId, startY:event.clientY, scrollTop:communityRecipeOptions.scrollTop };
  communityRecipeKnob.classList.add('is-dragging');
  communityRecipeKnob.setPointerCapture(event.pointerId);
});
communityRecipeKnob.addEventListener('pointermove', event => {
  if (!communityRailDrag || communityRailDrag.id !== event.pointerId) return;
  const maximum = Math.max(0, communityRecipeOptions.scrollHeight - communityRecipeOptions.clientHeight);
  const travel = Math.max(1, communityRecipeRail.clientHeight - communityRecipeKnob.offsetHeight - 8);
  communityRecipeOptions.scrollTop = communityRailDrag.scrollTop + (event.clientY - communityRailDrag.startY) * maximum / travel;
  event.preventDefault();
});
function finishCommunityRailDrag(event) {
  if (!communityRailDrag || communityRailDrag.id !== event.pointerId) return;
  communityRailDrag = null;
  communityRecipeKnob.classList.remove('is-dragging');
  if (communityRecipeKnob.hasPointerCapture(event.pointerId)) communityRecipeKnob.releasePointerCapture(event.pointerId);
}
communityRecipeKnob.addEventListener('pointerup', finishCommunityRailDrag);
communityRecipeKnob.addEventListener('pointercancel', finishCommunityRailDrag);
communityRecipeKnob.addEventListener('lostpointercapture', finishCommunityRailDrag);
communityRecipeKnob.addEventListener('keydown', event => {
  const keys = { ArrowDown:45, ArrowUp:-45, PageDown:150, PageUp:-150 };
  if (event.key in keys) communityRecipeOptions.scrollTop += keys[event.key];
  else if (event.key === 'Home') communityRecipeOptions.scrollTop = 0;
  else if (event.key === 'End') communityRecipeOptions.scrollTop = communityRecipeOptions.scrollHeight;
  else return;
  event.preventDefault();
});
communityRecipeTrigger.addEventListener('click', () =>
  setCommunityRecipeOptionsOpen(communityRecipeOptions.hidden));
communityRecipeSearch.addEventListener('input', () => renderCommunityRecipeOptions(communityRecipeSearch.value));
communityRecipeSearch.addEventListener('keydown', event => {
  if (event.key === 'Escape') {
    event.stopPropagation();
    setCommunityRecipeOptionsOpen(false);
    communityRecipeTrigger.focus();
  } else if (event.key === 'Enter') {
    event.preventDefault();
    communityRecipeResults.querySelector('.community-recipe-option')?.click();
  }
});
communityRecipeUnused.addEventListener('click', () => {
  const unused = communityRecipeUnused.getAttribute('aria-pressed') !== 'true';
  communityRecipeUnused.setAttribute('aria-pressed', String(unused));
  communityRecipeTrigger.disabled = unused;
  if (unused) {
    communityRecipeInput.value = '';
    communityRecipeValue.textContent = 'Choose a recipe';
    setCommunityRecipeOptionsOpen(false);
  }
});
communityComposer.addEventListener('click', event => {
  if (!communityRecipeOptions.hidden && !event.target.closest('.community-recipe-picker'))
    setCommunityRecipeOptionsOpen(false);
});
communityComposer.addEventListener('close', () => setCommunityRecipeOptionsOpen(false));
featureDetail.querySelector('.community-publish').addEventListener('click', () => communityComposer.showModal());
communityPanel.querySelector('.community-cancel').addEventListener('click', () => communityComposer.close());
communityComposer.querySelector('form').addEventListener('submit', event => {
  event.preventDefault(); const form = event.currentTarget; const file = form.elements.photo.files[0];
  if (!file || !file.type.startsWith('image/')) return;
  communityPosts.unshift({ id: `table-${Date.now()}`, author:'You', initials:'Y', story:form.elements.story.value.trim(), image:URL.createObjectURL(file), recipeId:form.elements.recipe.value, mine:true, following:false, likes:0, liked:false, saved:false, comments:[] });
  communityComposer.close(); form.reset();
  communityRecipeUnused.setAttribute('aria-pressed', 'false');
  communityRecipeTrigger.disabled = false;
  communityRecipeValue.textContent = 'Choose a recipe';
  communityPanel.querySelector('[data-feed="mine"]').click();
});
communityFeed.addEventListener('click', event => {
  const button = event.target.closest('[data-action]'); if (!button) return;
  const article = button.closest('[data-post]'); const post = communityPosts.find(item => item.id === article.dataset.post);
  const recipe = communityRecipes.get(post.recipeId);
  if (button.dataset.action === 'like') { post.liked = !post.liked; post.likes += post.liked ? 1 : -1; renderCommunity(); }
  if (button.dataset.action === 'save') { if (recipe) syncFavoriteRecipe(recipe.id, !favoriteRecipeIds.has(recipe.id)); else post.saved = !post.saved; renderCommunity(); }
  if (button.dataset.action === 'comment') { const section = article.querySelector('.community-comments'); section.hidden = !section.hidden; if (!section.hidden) section.querySelector('input').focus(); }
  if (button.dataset.action === 'recipe' && recipe && featureState === 'DETAIL') {
    pendingCommunityRecipe = recipe;
    communityRecipeConfirm.showModal();
  }
});
communityFeed.addEventListener('submit', event => {
  event.preventDefault(); const article = event.target.closest('[data-post]'); const post = communityPosts.find(item => item.id === article.dataset.post); const input = event.target.querySelector('input');
  if (input.value.trim()) { post.comments.push(input.value.trim()); renderCommunity(); const section = communityFeed.querySelector(`[data-post="${post.id}"] .community-comments`); section.hidden = false; }
});
// Let desktop visitors grab the community sheet to browse posts. Native touch
// scrolling and wheel scrolling remain handled by the panel's overflow.
let communityDrag = null;
let communitySuppressClickUntil = 0;
communityPanel.addEventListener('pointerdown', event => {
  if (featureState !== 'DETAIL' || !communityPanel.classList.contains('is-current') ||
      event.pointerType !== 'mouse' || event.button !== 0 ||
      event.target.closest('button,a,input,textarea,select,label,dialog')) return;
  communityDrag = { id: event.pointerId, y: event.clientY, scrollTop: communityPanel.scrollTop, moved: false };
  event.preventDefault();
});
communityPanel.addEventListener('pointermove', event => {
  if (!communityDrag || event.pointerId !== communityDrag.id) return;
  const distance = event.clientY - communityDrag.y;
  if (!communityDrag.moved && Math.abs(distance) < 4) return;
  if (!communityDrag.moved) {
    communityDrag.moved = true;
    communityPanel.classList.add('is-dragging');
    communityPanel.setPointerCapture(event.pointerId);
  }
  communityPanel.scrollTop = communityDrag.scrollTop - distance;
  event.preventDefault();
});
function finishCommunityDrag(event) {
  if (!communityDrag || event.pointerId !== communityDrag.id) return;
  if (communityDrag.moved) communitySuppressClickUntil = performance.now() + 250;
  communityDrag = null;
  communityPanel.classList.remove('is-dragging');
  if (communityPanel.hasPointerCapture(event.pointerId)) communityPanel.releasePointerCapture(event.pointerId);
}
communityPanel.addEventListener('pointerup', finishCommunityDrag);
communityPanel.addEventListener('pointercancel', finishCommunityDrag);
communityPanel.addEventListener('lostpointercapture', finishCommunityDrag);
communityPanel.addEventListener('click', event => {
  if (performance.now() < communitySuppressClickUntil) {
    event.preventDefault();
    event.stopImmediatePropagation();
  }
}, true);
// Synchronize stars whenever the shared feature opens; no private recipe favorites.
new MutationObserver(() => { if (communityPanel.classList.contains('is-current')) renderCommunity(); }).observe(communityPanel, { attributes:true, attributeFilter:['class'] });
renderCommunity();
