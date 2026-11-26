import { menuItems, bottomNavigation, plateSlides } from './menu-data.js';
import { App } from './components.js';

const root = document.querySelector('#app');
root.innerHTML = App({ menuItems, bottomNavigation, plates: plateSlides });
const pageScroll = root.querySelector('#page-scroll');
history.scrollRestoration = 'manual';
pageScroll.scrollTop = 0;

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
    plate.style.setProperty('--plate-left', offset === 0 ? '50%' : offset < 0 ? 'calc(50% - 63vw)' : 'calc(50% + 63vw)');
    plate.style.setProperty('--plate-scale', isActive ? '1' : '.68');
    plate.style.setProperty('--plate-opacity', isActive ? '1' : '.84');
    plate.style.setProperty('--plate-z', isActive ? '4' : '2');
    plate.classList.toggle('is-active', isActive);
    plate.setAttribute('aria-hidden', String(!isActive));
  });
  currentNumber.textContent = String(activePlate + 1);
}

function moveCarousel(direction) {
  activePlate = (activePlate + direction + plateElements.length) % plateElements.length;
  renderCarousel();
}

root.querySelector('#carousel-prev').addEventListener('click', () => moveCarousel(-1));
root.querySelector('#carousel-next').addEventListener('click', () => moveCarousel(1));
root.querySelector('#scroll-next').addEventListener('click', () => menuPage.scrollIntoView({ behavior: 'smooth', block: 'start' }));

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

loopButtons.forEach((button) => {
  button.addEventListener('click', () => {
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
