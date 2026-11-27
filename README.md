# GREEN PLATE

Mobile-first editorial homepage with a three-plate carousel and the Eat Easy function menu as the second vertically snapped screen.

## Preview without a server

Double-click `index.html` to open the current standalone preview using a `file:///` path. It contains the CSS and JavaScript inline and loads the existing image assets from `public/assets/` with relative paths.

After changing files under `src/`, double-click `更新本地预览.bat` to rebuild `index.html` and open the refreshed preview. The builder is `build-local-preview.mjs` and needs Node.js, with no package installation.

## Develop with a server

```sh
node server.mjs
```

Open `http://localhost:4173/dev.html`. This retains the original browser-module development setup. Menu content, plate data, and image paths live in `src/menu-data.js`; photography lives under `public/assets/`.
