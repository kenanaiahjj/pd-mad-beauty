// Builds index.html as one file: tokens, fonts and the QR image are inlined. Run: node build.mjs
import {readFile, writeFile} from 'node:fs/promises';

process.chdir(import.meta.dirname);
const FONTS = 'https://fonts.googleapis.com/css2?family=Host+Grotesk:wght@400..600&family=Inter+Tight:wght@400..600&display=swap';
const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36';
const css = await (await fetch(FONTS, {headers: {'User-Agent': UA}})).text();
// The peso sign is in Latin Extended.
const faces = [...css.matchAll(/\/\* (latin|latin-ext) \*\/\s*(@font-face \{[\s\S]*?\})/g)].map(m => m[2]);
if (!faces.length) throw new Error('No fonts found in the Google Fonts response');
const fonts = await Promise.all(faces.map(async face => {
  const url = face.match(/url\((.*?)\)/)[1];
  const bytes = Buffer.from(await (await fetch(url)).arrayBuffer());
  return face.replace(url, `data:font/woff2;base64,${bytes.toString('base64')}`);
}));
const tokens = await readFile('../../src/styles/tokens.css', 'utf8');
const qr = (await readFile('qr.svg', 'utf8')).trim();
const html = (await readFile('source.html', 'utf8'))
  .replace('<!-- build:styles -->', () => `<style>${fonts.join('\n')}\n${tokens}</style>`)
  .replaceAll('{{QR}}', () => qr);
await writeFile('index.html', html);
console.log(`index.html ${Math.round(html.length / 1e3)} KB, ${fonts.length} font files`);
