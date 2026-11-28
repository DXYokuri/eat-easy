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
    plate.style.setProperty('--plate-z', isActive ? '4' : '2');
    plate.classList.toggle('is-active', isActive);
    plate.setAttribute('aria-hidden', String(!isActive));
    plate.querySelector('.postcard')?.setAttribute('data-expanded', 'false');
  });
  currentNumber.textContent = String(activePlate + 1);
}

function moveCarousel(direction) {
  activePlate = (activePlate + direction + plateElements.length) % plateElements.length;
  renderCarousel();
}

root.querySelector('#carousel-prev').addEventListener('click', () => moveCarousel(-1));
root.querySelector('#carousel-next').addEventListener('click', () => moveCarousel(1));
function goToPage(id) {
  if (activePage === 'detail') return;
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
let detailProgress = 0;
let detailFrame = 0;
const clamp01 = (value) => Math.max(0, Math.min(1, value));
const easeDetail = (value) => 1 - Math.pow(1 - value, 3);
const detailPhotos = plateSlides.map(({ image }) => {
  const img = new Image();
  img.src = image;
  return img.decode?.().catch(() => undefined) || Promise.resolve();
});

function setDetailProgress(value) {
  const p = clamp01(value);
  detailProgress = p;
  detailPage.style.visibility = p > 0 || activePage === 'detail' ? 'visible' : 'hidden';
  detailPage.style.zIndex = '11';
  homePage.style.zIndex = '12';
  homePage.style.transform = `translate3d(0,${(-100 * p).toFixed(3)}%,0)`;
  homePage.style.clipPath = p > 0 ? 'polygon(0 0,100% 0,100% 99%,96% 99.2%,92% 98.9%,87% 99.4%,82% 99%,77% 99.3%,72% 99%,67% 99.5%,62% 99%,57% 99.3%,52% 98.9%,47% 99.4%,42% 99%,37% 99.5%,32% 99%,27% 99.3%,22% 98.9%,17% 99.4%,12% 99%,7% 99.3%,0 99%)' : 'none';
  root.querySelector('.persistent-header').style.opacity = String(1 - clamp01(p * 2));
  detailPage.style.setProperty('--detail-progress', p.toFixed(4));
  detailPage.style.setProperty('--detail-image-y', `${((1 - p) * 52).toFixed(1)}px`);
  detailPage.style.setProperty('--detail-image-scale', (1.06 - p * .06).toFixed(4));
  const reveal = (start, end) => clamp01((p - start) / (end - start));
  const caption = reveal(.26, .64);
  const line1 = reveal(.32, .76);
  const line2 = reveal(.42, .86);
  detailPage.style.setProperty('--detail-caption-opacity', caption.toFixed(3));
  detailPage.style.setProperty('--detail-caption-offset', `${((1 - caption) * 12).toFixed(1)}px`);
  detailPage.style.setProperty('--detail-title-opacity', line1.toFixed(3));
  detailPage.style.setProperty('--detail-title-offset', `${((1 - line1) * 20).toFixed(1)}px`);
  detailPage.style.setProperty('--detail-title-clip', `${((1 - line1) * 100).toFixed(1)}%`);
  detailPage.style.setProperty('--detail-title-second-opacity', line2.toFixed(3));
  detailPage.style.setProperty('--detail-title-second-offset', `${((1 - line2) * 20).toFixed(1)}px`);
  detailPage.style.setProperty('--detail-title-second-clip', `${((1 - line2) * 100).toFixed(1)}%`);
  detailPage.setAttribute('aria-hidden', String(p < 1));
}

function prepareRecipe() {
  const plate = plateSlides[activePlate];
  detailImage.src = plate.image;
  detailImage.alt = plate.alt;
  const words = plate.title.split(' ');
  const midpoint = Math.ceil(words.length / 2);
  root.querySelector('#detail-title').innerHTML = `<span>${words.slice(0, midpoint).join(' ')}</span><span>${words.slice(midpoint).join(' ')}</span>`;
  root.querySelector('#method-title').textContent = plate.title;
  root.querySelector('#detail-ingredients').replaceChildren(...plate.ingredients.map((name) => { const li = document.createElement('li'); li.textContent = name; return li; }));
  root.querySelector('#detail-steps').replaceChildren(...plate.steps.map((step) => { const li = document.createElement('li'); li.textContent = step; return li; }));
  detailPage.scrollTop = 0;
}

function animateDetail(target, onDone) {
  cancelAnimationFrame(detailFrame);
  const from = detailProgress;
  const start = performance.now();
  const duration = Math.max(280, 1100 * Math.abs(target - from));
  const tick = (now) => {
    const t = clamp01((now - start) / duration);
    setDetailProgress(from + (target - from) * easeDetail(t));
    if (t < 1) detailFrame = requestAnimationFrame(tick);
    else { activePage = target === 1 ? 'detail' : 'home'; setDetailProgress(target); onDone?.(); }
  };
  detailFrame = requestAnimationFrame(tick);
}

async function openRecipe() {
  if (activePage !== 'home' || detailProgress > 0 || pageScroll.dataset.transitioning === 'true') return;
  prepareRecipe();
  await detailPhotos[activePlate];
  animateDetail(1);
}
function closeRecipe(onDone) { if (activePage === 'detail') animateDetail(0, onDone); }
root.querySelector('#open-recipe').addEventListener('click', openRecipe);
root.querySelector('#close-recipe').addEventListener('click', () => closeRecipe());
root.querySelector('#detail-menu').addEventListener('click', () => closeRecipe(() => goToPage('#menu-page')));
let pageDrag;
pageScroll.addEventListener('pointerdown', (event) => {
  if (event.button !== 0 || event.target.closest('button,a,.menu-window,.carousel-stage,.carousel-controls,.scroll-cue')) return;
  pageDrag = { y: event.clientY };
});
pageScroll.addEventListener('pointermove', (event) => {
  if (!pageDrag || (activePage !== 'home' && activePage !== 'detail')) return;
  const delta = event.clientY - pageDrag.y;
  if (activePage === 'home' && delta < -10) {
    if (detailProgress === 0) prepareRecipe();
    cancelAnimationFrame(detailFrame);
    setDetailProgress(-delta / (pageScroll.clientHeight * .83));
  } else if (activePage === 'detail' && delta > 10 && detailPage.scrollTop === 0) {
    cancelAnimationFrame(detailFrame);
    setDetailProgress(1 - delta / (pageScroll.clientHeight * .83));
  }
});
pageScroll.addEventListener('pointerup', (event) => {
  if (!pageDrag) return;
  const delta = event.clientY - pageDrag.y;
  pageDrag = undefined;
  if (detailProgress > 0 && activePage === 'home') animateDetail(detailProgress > .18 || delta < -55 ? 1 : 0);
  else if (activePage === 'detail' && detailProgress < 1) animateDetail(detailProgress < .82 || delta > 55 ? 0 : 1);
  else if (delta > 55 && activePage === 'menu') goToPage('#home-page');
});
pageScroll.addEventListener('pointercancel', () => {
  pageDrag = undefined;
  if (activePage === 'home' && detailProgress > 0) animateDetail(0);
  if (activePage === 'detail' && detailProgress < 1) animateDetail(1);
});

let pointerOrigin;
carouselStage.addEventListener('pointerdown', (event) => {
  pointerOrigin = { id: event.pointerId, x: event.clientX, y: event.clientY };
  carouselStage.setPointerCapture(event.pointerId);
});
carouselStage.addEventListener('pointermove', (event) => {
  if (!pointerOrigin || event.pointerId !== pointerOrigin.id || activePage !== 'home') return;
  const deltaX = event.clientX - pointerOrigin.x;
  const deltaY = event.clientY - pointerOrigin.y;
  if (deltaY < -10 && Math.abs(deltaY) > Math.abs(deltaX)) {
    if (detailProgress === 0) prepareRecipe();
    cancelAnimationFrame(detailFrame);
    setDetailProgress(-deltaY / (pageScroll.clientHeight * .83));
  }
});
carouselStage.addEventListener('pointerup', (event) => {
  if (!pointerOrigin || event.pointerId !== pointerOrigin.id) return;
  const deltaX = event.clientX - pointerOrigin.x;
  const deltaY = event.clientY - pointerOrigin.y;
  pointerOrigin = undefined;
  if (detailProgress > 0) animateDetail(detailProgress > .18 || deltaY < -55 ? 1 : 0);
  else if (Math.abs(deltaX) > 42 && Math.abs(deltaX) > Math.abs(deltaY) * 1.15) moveCarousel(deltaX < 0 ? 1 : -1);
});
carouselStage.addEventListener('pointercancel', () => {
  pointerOrigin = undefined;
  if (activePage === 'home' && detailProgress > 0) animateDetail(0);
});
renderCarousel();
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
