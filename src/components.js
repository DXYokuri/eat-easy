const paths = {
  search: '<circle cx="11" cy="11" r="7.25"/><path d="m16.5 16.5 4 4"/>',
  bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4"/>',
  fridge: '<rect x="5" y="2.5" width="14" height="19" rx="1.5"/><path d="M5 10h14M8 6v1M8 13v3"/>',
  camera: '<path d="M14.5 4h-5L8 6H4.5A2.5 2.5 0 0 0 2 8.5v10A2.5 2.5 0 0 0 4.5 21h15a2.5 2.5 0 0 0 2.5-2.5v-10A2.5 2.5 0 0 0 19.5 6H16z"/><circle cx="12" cy="13.5" r="4"/>',
  recipe: '<path d="M4 3h12a4 4 0 0 1 4 4v14H8a4 4 0 0 1-4-4z"/><path d="M4 17a4 4 0 0 1 4-4h12M8 3v10"/>',
  community: '<path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8z"/><circle cx="8.5" cy="12" r=".7"/><circle cx="12" cy="12" r=".7"/><circle cx="15.5" cy="12" r=".7"/>',
  profile: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.7-.2.1-1.4.8-.3 1.8h-2.8l-.3-1.8-1.6-.9-1.7.7-1.4-2.4 1.4-1.1-.1-.2v-1.7l-1.4-1.1 1.4-2.4 1.7.7 1.6-.9.3-1.8h2.8l.3 1.8 1.6.9 1.7-.7 1.4 2.4-1.4 1.1v1.8z"/>',
  home: '<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>',
  chevron: '<path d="m9 18 6-6-6-6"/>',
  left: '<path d="m15 18-6-6 6-6"/>',
  right: '<path d="m9 18 6-6-6-6"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
};

export function Icon({ name, className = '' }) {
  return `<svg class="icon ${className}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || paths.profile}</svg>`;
}

export function ImageAsset({ src, alt, className = '', eager = false }) {
  return `<img class="${className}" src="${src}" alt="${alt}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async" />`;
}

export function FunctionMenuItem({ item, index }) {
  return `<button class="menu-item" type="button" data-index="${index}" data-id="${item.id}" aria-label="${item.number} ${item.label}" aria-pressed="false">
    <span class="menu-icon">${Icon({ name: item.icon })}</span>
    <span class="menu-copy"><span class="menu-number">${item.number}</span><span class="menu-label">${item.label}</span></span>
    <span class="menu-chevron">${Icon({ name: 'chevron' })}</span>
  </button>`;
}

export function FunctionMenu({ items }) {
  return `<section class="menu-window" aria-label="Choose a feature" tabindex="0">
    <div class="menu-track">${items.map((item, index) => FunctionMenuItem({ item, index })).join('')}</div>
  </section>`;
}

export function VisualPreview({ items }) {
  const initial = items[1];
  return `<section class="visual-preview" aria-label="Selected feature preview" aria-live="polite">
    <div class="sun-disc" aria-hidden="true"></div>
    <div class="image-halo" aria-hidden="true"></div>
    <figure class="preview-photo is-loaded" id="preview-photo" data-item="${initial.id}">
      ${ImageAsset({ src: initial.image, alt: initial.alt, className: 'hero-image', eager: true })}
    </figure>
  </section>`;
}

export function MobileNavigation({ items }) {
  return `<nav class="mobile-navigation" aria-label="Main navigation">${items.map((item) => `<div class="mobile-nav-item ${item.active ? 'is-active' : ''}"><span class="nav-icon">${Icon({ name: item.icon })}</span><span>${item.label}</span>${item.active ? '<i class="nav-indicator"></i>' : ''}</div>`).join('')}</nav>`;
}

export function PlateSlide({ plate, index }) {
  return `<figure class="plate-slide" data-plate-index="${index}" style="--plate-left:50%;--plate-scale:.72;--plate-opacity:.82;--plate-z:2" aria-hidden="true">
    ${ImageAsset({ src: plate.image, alt: plate.alt, className: 'plate-image', eager: true })}
  </figure>`;
}

function statusBar() {
  return `<div class="status-bar" aria-hidden="true"><span>9:41</span><span class="status-symbols"><i class="signal"><b></b><b></b><b></b><b></b></i><i class="wifi"></i><i class="battery"><b></b></i></span></div>`;
}

export function HomeCarousel({ plates }) {
  return `<section class="page-section home-page" id="home-page" aria-label="Green Plate home">
    <div class="home-canvas">
      ${statusBar()}
      <header class="home-header">
        <a class="greenplate-logo" href="#home-page" aria-label="EAT EASY home"><span>EAT</span><span>EASY</span><svg viewBox="0 0 62 82" aria-hidden="true"><path d="M4 78C21 55 35 34 56 4M20 57C8 47 7 37 10 31c12 5 18 13 18 23M33 39c-3-15 0-25 8-31 8 9 9 20 5 30M42 27c7-10 15-14 21-13 0 9-5 17-15 22"/></svg></a>
        <nav class="home-nav" aria-label="Home navigation"><a class="is-current" href="#home-page">Home</a><a href="#menu-page">Category</a><a class="search-link" href="#menu-page" aria-label="Search">Search ${Icon({ name: 'search' })}</a></nav>
      </header>
      <p class="home-kicker">RECIPE <span>·</span> COOK <span>·</span> LIVE</p>
      <div class="carousel-stage" aria-label="Featured recipes">
        ${plates.map((plate, index) => PlateSlide({ plate, index })).join('')}
      </div>
      <div class="home-caption"><span>GOOD FOOD,</span><span>A BETTER DAY</span></div>
      <div class="carousel-controls">
        <button class="carousel-arrow" id="carousel-prev" type="button" aria-label="Previous dish">${Icon({ name: 'left' })}</button>
        <span class="carousel-count" aria-live="polite"><b id="carousel-current">1</b><i>/</i>3</span>
        <button class="carousel-arrow" id="carousel-next" type="button" aria-label="Next dish">${Icon({ name: 'right' })}</button>
      </div>
      <button class="scroll-cue" id="scroll-next" type="button" aria-label="Scroll to function menu">${Icon({ name: 'up' })}</button>
    </div>
  </section>`;
}

export function MenuPage({ menuItems, bottomNavigation }) {
  return `<section class="page-section menu-page" id="menu-page" aria-label="Eat Easy function menu">
    <div class="phone-canvas">
    <header class="top-bar">
      ${statusBar()}
      <div class="masthead">
        <a class="wordmark" href="#" aria-label="Eat Easy home"><span>EAT</span><span>EASY</span><svg viewBox="0 0 62 82" aria-hidden="true"><path d="M4 78C21 55 35 34 56 4M20 57C8 47 7 37 10 31c12 5 18 13 18 23M33 39c-3-15 0-25 8-31 8 9 9 20 5 30M42 27c7-10 15-14 21-13 0 9-5 17-15 22"/></svg></a>
        <div class="header-actions"><button aria-label="Search">${Icon({ name: 'search' })}</button><button aria-label="Notifications">${Icon({ name: 'bell' })}<i></i></button></div>
      </div>
    </header>
    <div class="eyebrow">A MORE MINDFUL TABLE <span>—</span></div>
    ${FunctionMenu({ items: menuItems })}
    ${VisualPreview({ items: menuItems })}
    <div class="tagline"><span></span><p>Eat well,<br />Live better.</p></div>
    </div>
  </section>`;
}

export function App({ menuItems, bottomNavigation, plates }) {
  return `<div class="page-scroll" id="page-scroll">
    ${HomeCarousel({ plates })}
    ${MenuPage({ menuItems, bottomNavigation })}
  </div>`;
}
