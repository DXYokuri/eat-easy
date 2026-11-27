import { menuItems, bottomNavigation, plateSlides } from './menu-data.js';
import { App } from './components.js';

const root = document.querySelector('#app');
root.innerHTML = App({ menuItems, bottomNavigation, plates: plateSlides });
const pageScroll = root.querySelector('#page-scroll');
history.scrollRestoration = 'manual';

const carouselStage = root.querySelector('.carousel-stage');
const plateElements = [...root.querySelectorAll('.plate-slide')];
const currentNumber = root.querySelector('#carousel-current');
const menuPage = root.querySelector('#menu-page');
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
let pageDrag;
pageScroll.addEventListener('pointerdown', (event) => {
  if (event.button !== 0 || event.target.closest('button,a,.menu-window,.carousel-stage,.carousel-controls,.scroll-cue')) return;
  pageDrag = { y: event.clientY };
});
pageScroll.addEventListener('pointerup', (event) => {
  if (!pageDrag) return;
  const delta = event.clientY - pageDrag.y;
  pageDrag = undefined;
  if (Math.abs(delta) > 55) goToPage(delta < 0 ? '#menu-page' : '#home-page');
});
pageScroll.addEventListener('pointercancel', () => { pageDrag = undefined; });

let pointerOrigin;
carouselStage.addEventListener('pointerdown', (event) => {
  pointerOrigin = { id: event.pointerId, x: event.clientX, y: event.clientY };
});
carouselStage.addEventListener('pointerup', (event) => {
  if (!pointerOrigin || event.pointerId !== pointerOrigin.id) return;
  const deltaX = event.clientX - pointerOrigin.x;
  const deltaY = event.clientY - pointerOrigin.y;
  pointerOrigin = undefined;
  if (Math.abs(deltaX) > 42 && Math.abs(deltaX) > Math.abs(deltaY) * 1.15) moveCarousel(deltaX < 0 ? 1 : -1);
});
carouselStage.addEventListener('pointercancel', () => { pointerOrigin = undefined; });
renderCarousel();
root.querySelectorAll('.postcard').forEach((card) => {
  const toggle = card.querySelector('.postcard-toggle');
  const flip = () => {
    const expanded = card.dataset.expanded === 'true';
    card.dataset.expanded = String(!expanded);
    card.querySelector('.ingredient-drawer').setAttribute('aria-hidden', String(expanded));
    toggle.setAttribute('aria-label', expanded ? 'Show ingredients' : 'Hide ingredients');
  };
  toggle.addEventListener('click', (event) => { event.stopPropagation(); flip(); });
});

const menuWindow = root.querySelector('.menu-window');
const menuTrack = root.querySelector('.menu-track');
const preview = root.querySelector('#preview-photo');
const previewRegion = root.querySelector('.visual-preview');
preview.querySelector('.hero-image')?.addEventListener('error', () => preview.classList.add('image-failed'), { once: true });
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
let imageRequest = 0;
let imageSwapTimer;

// Warm the image cache before a swipe so the large preview can crossfade cleanly.
menuItems.forEach(({ image }) => {
  const preload = new Image();
  preload.src = image;
});

function centerOf(button) {
  const menuRect = menuWindow.getBoundingClientRect();
  const buttonRect = button.getBoundingClientRect();
  return buttonRect.top + buttonRect.height / 2 - (menuRect.top + menuRect.height / 2);
}

function updateFromScroll() {
  scrollFrame = 0;
  const setSize = loopSetSize();
  if (menuWindow.scrollTop < setSize) menuWindow.scrollTop += setSize;
  else if (menuWindow.scrollTop >= setSize * 2) menuWindow.scrollTop -= setSize;
  let nearest = 0;
  let nearestDistance = Infinity;
  loopButtons.forEach((button, index) => {
    const distance = Math.abs(centerOf(button));
    if (distance < nearestDistance) {
      nearestDistance = distance;
      nearest = index;
    }
    const normalized = Math.min(distance / (menuWindow.clientHeight * 0.58), 1);
    const opacity = Math.max(0.23, 1 - normalized * 0.76);
    button.style.setProperty('--item-opacity', opacity.toFixed(2));
    button.style.setProperty('--item-scale', (1 - normalized * 0.24).toFixed(2));
    button.classList.toggle('is-selected', distance < 32);
    button.setAttribute('aria-pressed', String(distance < 32));
  });
  const nextSelected = Number(loopButtons[nearest].dataset.index);
  if (nextSelected !== selectedIndex) {
    selectedIndex = nextSelected;
    showPreview(menuItems[selectedIndex]);
  }
}

function showPreview(item) {
  const request = ++imageRequest;
  const currentImage = preview.querySelector('.hero-image');
  if (currentImage?.getAttribute('src') !== item.image) {
    const nextImage = new Image();
    nextImage.src = item.image;
    nextImage.addEventListener('load', () => {
      if (request !== imageRequest) return;
      if (!currentImage) return;
      clearTimeout(imageSwapTimer);
      currentImage.classList.add('is-leaving');
      imageSwapTimer = window.setTimeout(() => {
        if (request !== imageRequest) return;
        currentImage.src = item.image;
        currentImage.alt = item.alt;
        currentImage.classList.remove('is-leaving');
        currentImage.classList.add('is-entering');
        requestAnimationFrame(() => currentImage.classList.remove('is-entering'));
      }, 180);
    }, { once: true });
    nextImage.addEventListener('error', () => {
      if (request === imageRequest) preview.classList.add('image-failed');
    }, { once: true });
  }
  preview.dataset.item = item.id;
  previewRegion.dataset.item = item.id;
  preview.classList.remove('image-failed');
}

menuWindow.addEventListener('scroll', () => {
  if (!scrollFrame) scrollFrame = requestAnimationFrame(updateFromScroll);
}, { passive: true });

let mouseDrag;
let didDrag = false;
menuWindow.addEventListener('pointerdown', (event) => {
  if (event.pointerType !== 'mouse' || event.button !== 0) return;
  mouseDrag = { pointerId: event.pointerId, startY: event.clientY, startScrollTop: menuWindow.scrollTop, moved: false };
  menuWindow.setPointerCapture(event.pointerId);
});
menuWindow.addEventListener('pointermove', (event) => {
  if (!mouseDrag || event.pointerId !== mouseDrag.pointerId) return;
  const delta = event.clientY - mouseDrag.startY;
  if (Math.abs(delta) > 4) mouseDrag.moved = true;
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
  if (didDrag) window.setTimeout(() => { didDrag = false; }, 0);
};
menuWindow.addEventListener('pointerup', finishMouseDrag);
menuWindow.addEventListener('pointercancel', finishMouseDrag);

loopButtons.forEach((button) => {
  button.addEventListener('click', () => {
    if (didDrag) return;
    const targetIndex = Number(button.dataset.index);
    const currentLoopIndex = loopButtons.findIndex((item) => item.classList.contains('is-selected'));
    const matchingIndexes = loopButtons
      .map((item, index) => Number(item.dataset.index) === targetIndex ? index : -1)
      .filter((index) => index >= 0);
    const targetLoopIndex = matchingIndexes.reduce((closest, index) =>
      Math.abs(index - currentLoopIndex) < Math.abs(closest - currentLoopIndex) ? index : closest,
      matchingIndexes[0]);
    const itemRect = loopButtons[targetLoopIndex].getBoundingClientRect();
    const windowRect = menuWindow.getBoundingClientRect();
    const targetScrollTop = menuWindow.scrollTop + itemRect.top + itemRect.height / 2 - (windowRect.top + windowRect.height / 2);
    menuWindow.scrollTo({ top: targetScrollTop, behavior: 'smooth' });
  });
});

menuWindow.addEventListener('keydown', (event) => {
  if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
  event.preventDefault();
  const current = loopButtons.findIndex((button) => button.classList.contains('is-selected'));
  loopButtons[(current + (event.key === 'ArrowDown' ? 1 : -1) + loopButtons.length) % loopButtons.length].scrollIntoView({ block: 'center', behavior: 'smooth' });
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
