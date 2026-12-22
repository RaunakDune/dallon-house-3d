// Bundles src/ into one self-contained index.html.
// `npm run build:test` writes test.html instead, which exposes internals on window.T_.
import { buildSync } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';

const test = process.argv.includes('--test');
const { outputFiles } = buildSync({
  entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'esm', write: false,
  define: { __TEST__: String(test) }, legalComments: 'eof',
});
const js = outputFiles[0].text.replace(/<\/script/g, '<\\/script');
const font = w => readFileSync(`src/fonts/overpass-${w}.woff2`, 'base64');

const page = readFileSync('src/page.html', 'utf8')
  .replace('/*F400*/', font(400))
  .replace('/*F600*/', font(600))
  .replace('/*JS*/', () => js);
writeFileSync(test ? 'test.html' : 'index.html', page);
