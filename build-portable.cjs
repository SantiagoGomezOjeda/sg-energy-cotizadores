const { readFileSync, readdirSync, renameSync, writeFileSync } = require('node:fs');
const { join, resolve } = require('node:path');

const dist = join(__dirname, 'dist');
const output = resolve(__dirname, '..', 'SG_Energy_Cotizadores.html');
const assets = readdirSync(join(dist, 'assets')).filter(name => /\.(webp|ttf)$/.test(name));
const images = Object.fromEntries(assets.map(name => [
  `assets/${name}`, `data:${name.endsWith('.ttf') ? 'font/ttf' : 'image/webp'};base64,${readFileSync(join(dist, 'assets', name)).toString('base64')}`
]));
const readSource = filename => readFileSync(join(dist, filename), 'utf8').replace(/^\uFEFF/, '');

function inlineImages(source) {
  for (const [filename, dataUrl] of Object.entries(images)) source = source.replaceAll(filename, dataUrl);
  return source;
}

function bundlePage(filename) {
  const scripts = [];
  const html = readSource(filename)
    .replace(/<link rel="stylesheet" href="([^"]+)">/g, (_, stylesheet) => `<style>\n${readSource(stylesheet)}\n</style>`)
    .replace(/<script defer src="([^"]+)"><\/script>/g, (_, script) => {
      const code = readSource(script);
      if (/<\/script/i.test(code)) throw new Error(`Cannot inline ${script} safely`);
      scripts.push(`<script>\n${code}\n</script>`);
      return '';
    })
    .replaceAll('href="aula.html"', 'href="?aula"')
    .replaceAll('href="cotizador.html"', 'href="?general"')
    .replaceAll('href="./#inicio-cotizadores"', 'href="?inicio#inicio-cotizadores"')
    .replaceAll('href="./"', 'href="?inicio"');
  return inlineImages(html.replace('</body>', `${scripts.join('\n')}\n</body>`));
}

const pages = {
  '?aula': Buffer.from(bundlePage('aula.html')).toString('base64'),
  '?general': Buffer.from(bundlePage('cotizador.html')).toString('base64'),
};
const router = `<script>
  const bundledPage = ${JSON.stringify(pages)}[location.search];
  if (bundledPage) {
    document.body.hidden = true;
    // Wait for the current document to finish parsing before replacing it.
    window.addEventListener('load', () => {
      const bytes = Uint8Array.from(atob(bundledPage), char => char.charCodeAt(0));
      document.open();
      document.write(new TextDecoder().decode(bytes));
      document.close();
    }, { once: true });
  }
</script>`;

const license = readSource('assets/LICENSE_LIBERATION');
const html = bundlePage('index.html').replace('</head>', () => `<!--
${license}
-->
</head>`).replace('</body>', `${router}\n</body>`);
const temporary = `${output}.tmp`;
writeFileSync(temporary, html, 'utf8');
renameSync(temporary, output);
