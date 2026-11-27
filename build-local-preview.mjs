import { copyFile, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve('.');
const indexPath = resolve(root, 'index.html');
const devPath = resolve(root, 'dev.html');
const cssPath = resolve(root, 'src/styles.css');
const dataPath = resolve(root, 'src/menu-data.js');
const componentPath = resolve(root, 'src/components.js');
const filmPath = resolve(root, 'src/film-carousel.js');
const mainPath = resolve(root, 'src/main.js');

// Keep the original server based entry available for live development.
if (!existsSync(devPath)) await copyFile(indexPath, devPath);

const [cssSource, dataSource, componentSource, filmSource, mainSource] = await Promise.all([
  readFile(cssPath, 'utf8'),
  readFile(dataPath, 'utf8'),
  readFile(componentPath, 'utf8'),
  readFile(filmPath, 'utf8'),
  readFile(mainPath, 'utf8'),
]);

const localCss = cssSource.replace(/url\((['"]?)\/assets\//g, 'url($1./public/assets/');
const localData = dataSource
  .replace(/^export\s+/gm, '')
  .replace(/(['"])\/assets\//g, '$1./public/assets/');
const localComponents = componentSource.replace(/^export\s+/gm, '');
const localFilm = filmSource.replace(/^export\s+/gm, '');
const localMain = mainSource.replace(/^import\s+.*?;\s*$/gm, '');
const script = `(() => {\n${localData}\n${localComponents}\n${localFilm}\n${localMain}\n})();`
  .replace(/<\/script/gi, '<\\/script');

const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
    <meta name="theme-color" content="#f4f0e8" />
    <meta name="description" content="GREEN PLATE — good food, a better day." />
    <title>GREEN PLATE — Good food, a better day</title>
    <style>\n${localCss.replace(/<\/style/gi, '<\\/style')}\n    </style>
  </head>
  <body>
    <main id="app" class="app-shell" aria-label="GREEN PLATE home and function menu"></main>
    <script>\n${script}\n    </script>
  </body>
</html>
`;

await writeFile(indexPath, html, 'utf8');
console.log('Updated standalone file preview: index.html');
