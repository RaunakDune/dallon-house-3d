// Bundles src/ into index.html, which works by itself, and basement.js, which index.html loads once you are inside the house.
// `npm run build:test` writes test.html instead, which exposes internals on window.T_.
import { buildSync } from 'esbuild';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';

const test = process.argv.includes('--test');
const bundle = (file, options) => buildSync({ entryPoints: [file], bundle: true, minify: true, write: false, legalComments: 'eof', ...options }).outputFiles[0].text;

const lower = bundle('src/basement.js', { format: 'iife' });
writeFileSync('basement.js', lower);
const version = createHash('sha256').update(lower).digest('hex').slice(0, 8); // a changed basement gets a new address, so browsers never keep an old copy

const js = bundle('src/main.js', { format: 'esm', define: { __TEST__: String(test), __LOWER__: JSON.stringify(`basement.js?v=${version}`) } }).replace(/<\/script/g, '<\\/script');
const font = w => readFileSync(`src/fonts/overpass-${w}.woff2`, 'base64');

const page = readFileSync('src/page.html', 'utf8')
  .replace('/*F400*/', font(400))
  .replace('/*F600*/', font(600))
  .replace('/*JS*/', () => js);
writeFileSync(test ? 'test.html' : 'index.html', page);
