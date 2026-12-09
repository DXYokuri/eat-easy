export const imageAssets = {
  calorie: '/assets/plates/plate-01-egg-roasted-salad.png',
  fridge: '/assets/ingredients/fridge-produce.webp',
  recipe: '/assets/plates/plate-02-garden-vegetable-salad.png',
  community: '/assets/plates/plate-03-egg-greens-salad.png',
  profile: '/assets/ingredients/profile-ingredients.webp',
  settings: '/assets/botanical/setting-botanical.webp',
};

export const plateSlides = [
  { id: 'egg-roasted-salad', title: 'Prosciutto Salad', subtitle: 'FRESH GREENS　/　EGG　/　PARMESAN', ingredients:['Prosciutto','Egg','Tomato','Greens','Parmesan'], steps:['Wash and dry the greens, tomatoes and radishes.','Cook the egg until the yolk is softly set.','Arrange the vegetables and prosciutto on the plate. Finish with egg and parmesan.'], alt: 'Round ceramic plate of roasted egg, greens, and salad', image: '/assets/plates/postcard/plate-01-egg-roasted-salad-postcard.png' },
  { id: 'garden-vegetable-salad', title: 'Garden Greens', subtitle: 'TOMATO　/　LEAFY GREENS　/　SEEDS', ingredients:['Tomato','Avocado','Greens','Radish','Seeds'], steps:['Rinse the vegetables and gently dry the leaves.','Slice the tomato, avocado and radish.','Layer the greens and vegetables, then scatter the seeds over the top.'], alt: 'Round ceramic plate of garden vegetables and fresh salad', image: '/assets/plates/postcard/plate-02-garden-vegetable-salad-postcard.png' },
  { id: 'egg-greens-salad', title: 'Egg & Asparagus', subtitle: 'EGG　/　ASPARAGUS　/　HERBS', ingredients:['Egg','Asparagus','Tomato','Greens','Herbs'], steps:['Blanch or roast the asparagus until just tender.','Cook the egg and prepare the tomatoes and greens.','Arrange everything on the plate and finish with fresh herbs.'], alt: 'Round ceramic plate of egg, asparagus, and seasonal greens', image: '/assets/plates/postcard/plate-03-egg-greens-salad-postcard.png' },
];

// Recommendation copy uses the ingredients currently shown in the fridge.
// Keep each stable recipe id and original postcard image so saved recipes can
// link back to the matching homepage card without duplicating image assets.
export const recipeIdeas = [
  { id: 'tomato-avocado-greens', category:'日料', title: 'Tomato & Avocado Greens', subtitle: 'BABY GREENS　/　TOMATO　/　AVOCADO', image: '/assets/recipes/garden-tomato-greens.png', detailImage: '/assets/steps/recipe-1.1.png', alt: 'Fresh greens with tomato and avocado', ingredients: ['Baby greens','Heirloom tomato','Ripe avocado','Radish'], steps: ['Wash and dry the greens.','Slice the tomato, avocado and radish.','Arrange together and finish with a light dressing.'] },
  { id: 'mushroom-garden-plate', category:'韩餐', title: 'Mushroom Garden Plate', subtitle: 'BABY GREENS　/　BROWN MUSHROOMS　/　TOMATO', image: '/assets/recipes/avocado-vegetable-bowl.png', alt: 'A colorful vegetable bowl with avocado and greens', ingredients: ['Baby greens','Brown mushrooms','Heirloom tomato','Avocado'], steps: ['Clean and slice the mushrooms.','Roast until golden, then prepare the greens and tomato.','Serve with avocado over the warm vegetables.'] },
  { id: 'garden-fridge-bowl', category:'中餐', title: 'Garden Fridge Bowl', subtitle: 'GREENS　/　AVOCADO　/　SEASONAL VEGETABLES', image: '/assets/recipes/roasted-garden-plate.png', alt: 'Seasonal roasted vegetables served on a ceramic plate', ingredients: ['Baby greens','Ripe avocado','Heirloom tomato','Oat milk dressing'], steps: ['Rinse the greens and slice the avocado.','Warm the seasonal vegetables.','Combine and dress lightly with oat milk dressing.'] },
  { id: 'oat-milk-green-bowl', category:'西餐', title: 'Oat Milk Green Bowl', subtitle: 'OAT MILK　/　GREENS　/　ROASTED ROOTS', image: '/assets/recipes/heirloom-tomato-salad.png', detailImage: '/assets/steps/recipe-5.1.png', alt: 'Tomato salad with fresh leafy greens', ingredients: ['Oat milk','Baby greens','Avocado','Tomato'], steps: ['Whisk oat milk with herbs for a light dressing.','Prepare greens, tomato and avocado.','Toss gently and serve chilled.'] },
  { id: 'harvest-tomato-greens', category:'其他', title: 'Harvest Tomato Greens', subtitle: 'TOMATO　/　GREENS　/　AVOCADO', image: '/assets/recipes/seasonal-greens-bowl.png', alt: 'Seasonal vegetables and greens arranged as a meal', ingredients: ['Heirloom tomato','Baby greens','Avocado','Radish'], steps: ['Slice the tomatoes and radish.','Arrange greens as a base.','Top with avocado and season to taste.'] },
  { id: 'seasonal-vegetable-plate', category:'日料', title: 'Seasonal Vegetable Plate', subtitle: 'GARDEN VEGETABLES　/　LEAFY GREENS', image: '/assets/recipes/garden-tomato-greens.png', detailImage: '/assets/steps/recipe-1.1.png', alt: 'Fresh garden greens and seasonal vegetables on a warm ceramic plate', ingredients: ['Baby greens','Brown mushrooms','Tomato','Avocado'], steps: ['Roast the mushrooms until tender.','Prepare the greens, tomato and avocado.','Serve together with a simple dressing.'] },
];

export const recipeCategories = ['日料', '韩餐', '中餐', '西餐', '其他'];

export const menuItems = [
  {
    id: 'calorie', number: '01', label: 'Calorie Recognition', short: '卡路里识别', icon: 'camera',
    image: imageAssets.calorie, filmImage: '/assets/food/film/calorie-recognition.png', alt: 'A fresh, colorful salad served on a ceramic plate',
  },
  {
    id: 'fridge', number: '02', label: 'Fridge Inventory', short: '冰箱记录', icon: 'fridge',
    image: imageAssets.fridge, filmImage: '/assets/food/film/fridge-inventory.png', alt: 'Fresh vegetables and ingredients arranged on a kitchen table',
  },
  {
    id: 'recipe', number: '03', label: 'Recipe Ideas', short: '菜谱推荐', icon: 'recipe',
    image: imageAssets.recipe, filmImage: '/assets/food/film/recipe-ideas.png', alt: 'A carefully plated meal with fresh vegetables',
  },
  {
    id: 'community', number: '04', label: 'Community', short: '社区', icon: 'community',
    image: imageAssets.community, filmImage: '/assets/food/film/community.png', alt: 'A shared meal prepared with fresh ingredients',
  },
  {
    id: 'profile', number: '05', label: 'My Page', short: '个人主页', icon: 'profile',
    image: imageAssets.profile, filmImage: '/assets/food/film/my-page.png', alt: 'Fresh produce and leafy greens for a daily food journal',
  },
  {
    id: 'settings', number: '06', label: 'Settings', short: '设置', icon: 'settings',
    image: imageAssets.settings, filmImage: '/assets/food/film/settings.png', alt: 'A quiet botanical study of green leaves',
  },
];

export const bottomNavigation = [
  { label: 'Home', icon: 'home' },
  { label: 'Scan', icon: 'camera', active: true },
  { label: 'Fridge', icon: 'fridge' },
  { label: 'Community', icon: 'community' },
  { label: 'My', icon: 'profile' },
];
