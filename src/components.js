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
  down: '<path d="m3 9 9 8 9-8"/>',
  up: '<path d="m3 15 9-8 9 8"/>',
  trash: '<path d="M4 7h16M10 11v6m4-6v6M5.5 7l1 14h11l1-14M9 7V4h6v3"/>',
};

export function Icon({ name, className = '' }) {
  return `<svg class="icon ${className}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || paths.profile}</svg>`;
}

export function ImageAsset({ src, alt, className = '', eager = false }) {
  return `<img class="${className}" src="${src}" alt="${alt}" draggable="false" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="${eager ? 'sync' : 'async'}" />`;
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
    <svg class="film-carousel" id="preview-film" viewBox="0 0 393 852" preserveAspectRatio="none" role="img" aria-label="${initial.alt}"></svg>
  </section>`;
}

export function MobileNavigation({ items }) {
  return `<nav class="mobile-navigation" aria-label="Main navigation">${items.map((item) => `<div class="mobile-nav-item ${item.active ? 'is-active' : ''}"><span class="nav-icon">${Icon({ name: item.icon })}</span><span>${item.label}</span>${item.active ? '<i class="nav-indicator"></i>' : ''}</div>`).join('')}</nav>`;
}

export function PlateSlide({ plate, index }) {
  const ingredients = (plate.ingredients || []).map((name, i) => `<div class="ingredient"><svg viewBox="0 0 64 42" aria-hidden="true" class="ingredient-mark ingredient-mark-${i}">${[
    '<path d="M7 24Q29 2 56 17Q43 37 14 34Z"/><path d="M14 26Q32 20 49 18"/>',
    '<path d="M32 4C19 4 15 17 20 27l12 11 12-11C49 17 45 4 32 4Z"/><path d="M32 6v31"/>',
    '<path d="M32 7c-9 0-17 7-17 16 0 8 8 15 17 15s17-7 17-15C49 14 41 7 32 7Z"/><path d="M32 8v30M15 21h34M21 11l22 26M43 11 21 36"/>',
    '<path d="M9 29Q12 10 31 7Q50 10 55 29L44 36H19Z"/><path d="M18 20h28M15 27h34M23 10l-4 18m14-21v21m13-16 4 16"/>',
    '<path d="M8 15 39 5l17 9v24H8Z"/><path d="M8 15h48M20 15v23m13-23v23m13-23v23"/>',
  ][i] || ''}</svg><span>${name}</span></div>`).join('');
  return `<article class="plate-slide" data-plate-index="${index}" style="--plate-left:50%;--plate-scale:.72;--plate-opacity:.82;--plate-z:2" aria-hidden="true">
    ${RecipePostcard({ plate, index, ingredients })}
  </article>`;
}

function RecipePostcard({ plate, index, ingredients = '', gallery = false }) {
  return `<div class="postcard" data-expanded="false" data-recipe-id="${plate.id}" ${gallery ? 'data-gallery-card="true"' : ''}>
    <span class="postcard-tape" aria-hidden="true"></span><span class="postcard-stamp" aria-hidden="true">EAT EASY<br/>FRESH DAILY</span>
    <div class="postcard-photo">${ImageAsset({ src: plate.image, alt: plate.alt, className: 'plate-image', eager: true })}</div>
    <div class="postcard-copy"><span class="recipe-index">RECIPE ${String(index + 1).padStart(2,'0')}　—</span><h2>${plate.title}</h2><p>${plate.subtitle || 'FRESH GREENS　/　SEASONAL　/　OLIVE OIL'}</p></div>
    <div class="ingredient-drawer" aria-hidden="true"><h3>INGREDIENTS　—</h3><div class="ingredient-list">${ingredients || (plate.ingredients || []).map((name) => `<span>${name}</span>`).join('')}</div></div>
    ${gallery ? '' : '<button class="postcard-toggle" type="button" aria-label="Show ingredients" aria-expanded="false">点击便签展示</button><button class="postcard-delete" type="button" aria-label="Delete saved recipe" title="Delete">×</button>'}
  </div>`;
}

function statusBar() {
  return `<div class="status-bar" aria-hidden="true"><span>9:41</span><span class="status-symbols"><i class="signal"><b></b><b></b><b></b><b></b></i><i class="wifi"></i><i class="battery"><b></b></i></span></div>`;
}

export function HomeCarousel({ plates }) {
  return `<section class="page-section home-page" id="home-page" aria-label="Green Plate home">
    <div class="home-canvas">
      ${statusBar()}
      <header class="home-header">
        <a class="greenplate-logo" href="#home-page" aria-label="EAT EASY home"><span>EAT</span><span>EASY</span></a>
        <nav class="home-nav header-actions" aria-label="Home actions"><a href="#menu-page" aria-label="Search">${Icon({ name: 'search' })}</a><a href="#menu-page" aria-label="Notifications">${Icon({ name: 'bell' })}<i></i></a></nav>
      </header>
      <div class="home-header-spacer" aria-hidden="true"></div>
      <section class="home-feature-entry" aria-label="Open the feature menu">
        <p class="home-kicker">YOUR COLLECTION</p>
        <button class="scroll-cue scroll-cue-up" id="scroll-next" type="button" aria-label="Open feature menu">${Icon({ name: 'up' })}${Icon({ name: 'up' })}</button>
      </section>
      <div class="carousel-stage" aria-label="Featured recipes">
        ${plates.map((plate, index) => PlateSlide({ plate, index })).join('')}
      </div>
      <footer class="home-footer" aria-label="Recipe navigation">
        <div class="home-caption"><span>GOOD FOOD,</span><span>A BETTER DAY</span></div>
        <div class="carousel-controls">
        <button class="carousel-arrow" id="carousel-prev" type="button" aria-label="Previous dish">${Icon({ name: 'left' })}</button>
        <span class="carousel-count" aria-live="polite"><b id="carousel-current">1</b><i>/</i>${plates.length}</span>
        <button class="carousel-arrow" id="carousel-next" type="button" aria-label="Next dish">${Icon({ name: 'right' })}</button>
        </div>
        <button class="detail-entry" id="open-recipe" type="button" aria-label="Open recipe detail">${Icon({ name: 'down' })}${Icon({ name: 'down' })}</button>
      </footer>
    </div>
  </section>`;
}

export function RecipeDetail() {
  return `<section class="page-section recipe-detail" id="recipe-detail" aria-label="Recipe detail" aria-hidden="true">
    <svg class="detail-clip-defs" width="0" height="0" aria-hidden="true"><defs><clipPath id="detail-torn-clip" clipPathUnits="objectBoundingBox"><path d="M0 .66 L.018 .656 .036 .651 .058 .648 .078 .642 .098 .636 .121 .624 .143 .618 .164 .604 .185 .594 .207 .581 .228 .573 .247 .557 .269 .548 .291 .532 .315 .522 .339 .511 .361 .504 .384 .491 .407 .484 .431 .475 .455 .469 .479 .459 .502 .455 .526 .448 .549 .446 .572 .438 .596 .434 .618 .425 .638 .416 .657 .407 .675 .415 .694 .411 .711 .402 .731 .393 .749 .386 .767 .375 .785 .367 .804 .358 .825 .352 .845 .348 .867 .341 .889 .336 .912 .332 .934 .328 .955 .325 .977 .322 1 .32 L1 1 H0 Z"/></clipPath></defs></svg>
    <div class="detail-hero">
      <div class="detail-photo"><img id="detail-image" alt="" draggable="false" decoding="sync" /></div>
      <div class="detail-receipt-slot">
        <div class="detail-receipt" id="recipe-method">
          <p class="method-kicker">THE RECIPE</p><h2 id="method-title"></h2>
          <section class="receipt-ingredients"><h3>Ingredients</h3><ul id="detail-ingredients"></ul></section>
          <div class="receipt-steps" id="detail-steps"></div>
        </div>
      </div>
      <div class="detail-copy">
        <p class="detail-kicker">RECIPE <span>/</span> TUTORIAL</p>
        <h1 id="detail-title"><span>Prosciutto</span><span>Salad</span></h1>
        <i class="detail-rule"></i>
        <p class="detail-subtitle">STEP BY STEP</p>
      </div>
      <button class="detail-back" id="close-recipe" type="button" aria-label="Back to recipes">${Icon({ name: 'left' })}</button>
      <button class="detail-menu" id="detail-menu" type="button" aria-label="Open feature menu"><span></span><span></span></button>
      <a class="detail-scroll-hint" href="#recipe-method" aria-label="View ingredients and method">${Icon({ name: 'down' })}</a>
    </div>
    <div class="detail-receipt-track" aria-hidden="true"></div>
  </section>`;
}

export function MenuPage({ menuItems, bottomNavigation, plates, recommendations, recipeCategories }) {
  return `<section class="page-section menu-page" id="menu-page" aria-label="Eat Easy function menu">
    <div class="phone-canvas">
    <header class="top-bar">
      ${statusBar()}
      <div class="masthead">
        <a class="wordmark" href="#" aria-label="Eat Easy home"><span>EAT</span><span>EASY</span></a>
        <div class="header-actions"><button aria-label="Search">${Icon({ name: 'search' })}</button><button aria-label="Notifications">${Icon({ name: 'bell' })}<i></i></button></div>
      </div>
    </header>
    <div class="eyebrow">A MORE MINDFUL TABLE <span>—</span></div>
    ${FunctionMenu({ items: menuItems })}
    ${VisualPreview({ items: menuItems })}
    <div class="tagline"><span></span><p>Eat well,<br />Live better.</p></div>
    <div class="scroll-cue scroll-cue-down" id="scroll-home" role="link" tabindex="0" aria-label="Back to home">${Icon({ name: 'down' })}${Icon({ name: 'down' })}</div>
    <section class="feature-detail fridge-detail" id="fridge-detail" data-feature="fridge" aria-label="Feature detail" aria-hidden="true">
      <header class="feature-detail-header">
        <button class="feature-back" id="fridge-feature-back" type="button" aria-label="Back to features">${Icon({ name: 'left' })}</button>
        <span id="feature-detail-label">02　/　FRIDGE INVENTORY</span>
        <span class="feature-header-mark">EAT<br />EASY</span>
      </header>
      <section class="fridge-inventory-sheet" data-panel="fridge" aria-label="Ingredients in your fridge">
        <div class="inventory-heading"><div><p>YOUR INVENTORY</p><h2>My Fridge</h2></div><span class="inventory-count"><b id="fridge-item-count">05</b><small>ITEMS</small></span></div>
        <div class="inventory-rule"></div>
        <div class="inventory-section-label"><span>USE FIRST</span><span>FRESHNESS</span></div>
        <div class="inventory-list">
          <div class="inventory-row"><span class="inventory-swatch swatch-greens"></span><span class="inventory-name"><b>Baby greens</b><small>Leafy vegetables</small></span><span class="inventory-freshness freshness-today">TODAY</span><button class="inventory-used" type="button" aria-pressed="false">USE</button></div>
          <div class="inventory-row"><span class="inventory-swatch swatch-tomato"></span><span class="inventory-name"><b>Heirloom tomatoes</b><small>Produce drawer</small></span><span class="inventory-freshness freshness-soon">2 DAYS</span><button class="inventory-used" type="button" aria-pressed="false">USE</button></div>
          <div class="inventory-row"><span class="inventory-swatch swatch-avocado"></span><span class="inventory-name"><b>Ripe avocado</b><small>Ready to enjoy</small></span><span class="inventory-freshness freshness-soon">2 DAYS</span><button class="inventory-used" type="button" aria-pressed="false">USE</button></div>
          <div class="inventory-row"><span class="inventory-swatch swatch-milk"></span><span class="inventory-name"><b>Oat milk</b><small>Opened yesterday</small></span><span class="inventory-freshness">5 DAYS</span><button class="inventory-used" type="button" aria-pressed="false">USE</button></div>
          <div class="inventory-row"><span class="inventory-swatch swatch-mushroom"></span><span class="inventory-name"><b>Brown mushrooms</b><small>Produce drawer</small></span><span class="inventory-freshness">6 DAYS</span><button class="inventory-used" type="button" aria-pressed="false">USE</button></div>
        </div>
        <p class="inventory-footnote">Keep good food in view. Use what’s ripe first.</p>
      </section>
      <section class="feature-panel calorie-panel" data-panel="calorie" aria-label="Calorie recognition">
        <div class="recognition-frame" aria-hidden="true"><i></i><i></i><i></i><i></i><span>FOOD DETECTED</span></div>
        <div class="calorie-panel-content"><div class="nutrition-head"><div><p>ESTIMATED ENERGY</p><h2>428 <small>kcal</small></h2></div><span class="nutrition-grade">A−</span></div><div class="nutrition-rule"></div><div class="nutrition-bars"><span><i style="--amount:.62"></i><b>PROTEIN <em>18g</em></b></span><span><i style="--amount:.78"></i><b>CARBS <em>42g</em></b></span><span><i style="--amount:.48"></i><b>FAT <em>16g</em></b></span></div><button class="capture-button" type="button">SAVE FOOD LOG</button><button class="calorie-shutter" type="button" aria-label="Take photo"></button></div>
      </section>
      <button type="button" class="calorie-sleep" aria-label="Tap to wake camera"><span>Tap to wake camera</span></button>
      <section class="feature-panel recipe-panel" data-panel="recipe" aria-label="Recipe recommendations">
        <div class="panel-heading"><div><p>FROM YOUR INGREDIENTS</p><h2>Made for today</h2></div><span>${String(recommendations.length).padStart(2, '0')} IDEAS</span></div>
        <div class="recipe-gallery" aria-label="Swipe vertically to browse recipes">${recommendations.map((plate, index) => `<article class="gallery-card" data-recipe-id="${plate.id}" data-category="${plate.category || recipeCategories[0]}" style="--gallery-index:${index}">${RecipePostcard({ plate, index, gallery:true })}<div class="gallery-actions"><button type="button" class="recipe-like" aria-label="Like recipe" aria-pressed="false">♡</button><button type="button" class="recipe-discard" aria-label="Remove recommendation">${Icon({ name: 'trash' })}</button><button type="button" class="recipe-save" aria-label="Save to home favorites" aria-pressed="false">☆</button></div></article>`).join('')}<div class="recipe-edge-toast" role="status" aria-live="polite">You’re viewing the last recipe</div></div>
      </section>
      <section class="feature-panel community-panel" data-panel="community" aria-label="The Shared Table">
        <div class="community-heading"><h2>The Shared Table</h2></div>
        <nav class="community-tabs" aria-label="Community feed"><button type="button" data-feed="all" aria-pressed="true">For you</button><button type="button" data-feed="following" aria-pressed="false">Following</button><button type="button" data-feed="mine" aria-pressed="false">My table</button></nav>
        <div class="community-feed"></div>
        <dialog class="community-composer"><form><button type="button" class="community-cancel" aria-label="Close publishing">×</button><p>FROM YOUR KITCHEN</p><h2>Share your table.</h2><label>A photograph<input name="photo" type="file" accept="image/*" required></label><label>Your story<textarea name="story" maxlength="600" required placeholder="A small story behind this dish…"></textarea></label><div class="community-recipe-field"><span id="community-recipe-label">Made with an EAT EASY recipe?</span><div class="community-recipe-row"><div class="community-recipe-picker"><button type="button" class="community-recipe-trigger" aria-labelledby="community-recipe-label community-recipe-value" aria-haspopup="listbox" aria-expanded="false" aria-controls="community-recipe-options"><span id="community-recipe-value">Choose a recipe</span><span aria-hidden="true">⌄</span></button><div class="community-recipe-options" id="community-recipe-options" hidden><div class="community-recipe-search-wrap"><input class="community-recipe-search" type="search" aria-label="Search recipes" placeholder="Search recipes…" autocomplete="off"></div><div class="community-recipe-results" role="listbox" aria-label="EAT EASY recipes"></div></div></div><div class="community-recipe-side"><button type="button" class="community-recipe-unused" aria-pressed="false"><span class="community-unused-check" aria-hidden="true">✓</span>Not used</button><div class="community-recipe-scroll-rail" hidden><span class="community-recipe-scroll-knob" role="slider" tabindex="0" aria-label="Scroll recipes" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"></span></div></div></div><input type="hidden" name="recipe" value=""></div><button type="submit">Publish</button><small>Demo posts are kept until you refresh.</small></form></dialog>
        <dialog class="community-recipe-confirm" aria-labelledby="community-recipe-confirm-title"><p id="community-recipe-confirm-title">Go to this recipe?</p><div><button type="button" class="community-recipe-no">No</button><button type="button" class="community-recipe-yes">Confirm</button></div></dialog>
      </section>
      <button type="button" class="community-publish" aria-label="Share a dish"></button>
      <section class="feature-panel profile-panel" data-panel="profile" aria-label="My food profile">
        <div class="panel-heading"><div><p>YOUR DAILY RHYTHM</p><h2>Food journal</h2></div><span>MON · 24</span></div>
        <div class="profile-summary"><div class="goal-ring"><div><b>68%</b><small>DAILY GOAL</small></div></div><div class="goal-copy"><p>1,360 <small>/ 2,000 kcal</small></p><span>640 kcal left for today</span></div></div>
        <div class="profile-chart"><div class="chart-label"><span>THIS WEEK</span><span>AVG 1,740 kcal</span></div><div class="chart-bars"><i style="--bar:.58"></i><i style="--bar:.76"></i><i style="--bar:.45"></i><i style="--bar:.88"></i><i style="--bar:.67"></i><i style="--bar:.96"></i><i style="--bar:.68"></i></div><div class="chart-days"><span>M</span><span>T</span><span>W</span><span>T</span><span>F</span><span>S</span><span>S</span></div></div>
        <div class="journal-row"><span>08:40　BREAKFAST</span><b>Greens & soft egg</b><small>428 kcal</small></div><div class="journal-row"><span>12:25　LUNCH</span><b>Garden vegetable bowl</b><small>612 kcal</small></div>
      </section>
      <section class="feature-panel settings-panel" data-panel="settings" aria-label="Settings">
        <div class="panel-heading"><div><p>PREFERENCES</p><h2>Your table</h2></div></div>
        <div class="settings-group"><span>DAILY CARE</span><label><span><b>Meal reminders</b><small>Gentle prompts for your routine</small></span><input type="checkbox" checked /></label><label><span><b>Freshness alerts</b><small>Use ingredients while they are best</small></span><input type="checkbox" checked /></label><label><span><b>Nutrition summary</b><small>Show daily energy estimates</small></span><input type="checkbox" /></label></div>
        <div class="settings-group"><span>ABOUT</span><a href="#menu-page">Units <b>Metric　›</b></a><a href="#menu-page">App language <b>English　›</b></a></div>
      </section>
    </section>
    <svg class="feature-shared-transition" id="feature-shared-transition" viewBox="0 0 393 852" preserveAspectRatio="none" aria-hidden="true">
      <defs><clipPath id="feature-shared-clip"><path id="feature-shared-path"></path></clipPath></defs>
      <g id="feature-shared-host"></g>
    </svg>
    </div>
  </section>`;
}

export function App({ menuItems, bottomNavigation, plates, recommendations, recipeCategories }) {
  return `
    <button class="desktop-phone-toggle" type="button" aria-pressed="false">Phone view</button>
    <header class="persistent-header">
      ${statusBar()}
      <div class="persistent-masthead">
        <a class="persistent-logo" href="#home-page" aria-label="EAT EASY home"><span>EAT</span><span>EASY</span></a>
        <div class="header-actions"><a href="#menu-page" aria-label="Search">${Icon({ name: 'search' })}</a><a href="#menu-page" aria-label="Notifications">${Icon({ name: 'bell' })}<i></i></a></div>
      </div>
    </header>
    <div class="page-scroll" id="page-scroll" aria-live="off">
      ${HomeCarousel({ plates })}
      ${MenuPage({ menuItems, bottomNavigation, plates, recommendations, recipeCategories })}
      ${RecipeDetail()}
    </div>`;
}
