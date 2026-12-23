// Packs the screens into one file, "Say Again.html". Download it, double click it, done.
import { readFileSync, writeFileSync } from 'node:fs';
import { posix } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = new URL('../', import.meta.url), text = f => readFileSync(new URL(f, root), 'utf8').replace(/\r\n/g, '\n');
const data = (type, body) => `data:${type};base64,${Buffer.from(body).toString('base64')}`;

export function page() {
  // Every script goes in whole, and the browser looks them up by name.
  const imports = {};
  const add = file => {
    if (imports[file]) return; imports[file] = '...';
    const code = text(file).replace(/((?:from|import) ')(\.[^']+)'/g, (_, start, path) => { const to = posix.join(posix.dirname(file), path); add(to); return `${start}${to}'`; });
    imports[file] = data('text/javascript', code);
  };
  add('screens/app.js');
  const css = text('screens/style.css').replace(/url\((plex-\d+\.woff2)\)/g, (_, f) => `url(${data('font/woff2', readFileSync(new URL(`screens/${f}`, root)))})`);
  return text('screens/index.html')
    .replace('<link rel="stylesheet" href="style.css">', () => `<style>\n${css}</style>\n<script type="importmap">\n${JSON.stringify({ imports })}\n</script>`)
    .replace('<script type="module" src="app.js"></script>', '<script type="module">import \'screens/app.js\';</script>');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) writeFileSync(new URL('Say Again.html', root), page());
