const fs = require('fs');
const path = require('path');
const read = (f) => fs.readFileSync(path.join(__dirname, 'src', f), 'utf8');
const fonts =
  'https://fonts.googleapis.com/css2?family=Fira+Code:wght@400..600&family=Fraunces:ital,opsz,wght@0,9..144,300..900;1,9..144,300..900&family=Nunito+Sans:ital,opsz,wght@0,6..12,400..900;1,6..12,400..900&display=swap';
const head = [
  '<title>aleromano.com design reference</title>',
  `<link rel="stylesheet" href="${fonts}">`,
  `<style>\n${read('theme.css')}\n${read('site.css')}\n${read('pages.css')}\n${read('proto.css')}\n</style>`,
].join('\n');
const fill = (html) =>
  html
    .replace('{{mark}}', () => read('mark.svg'))
    .replace('{{wordmark}}', () => read('wordmark.svg').trim())
    .replace('{{mark-full}}', () => read('mark-full.svg'))
    .replace('{{home-cards}}', () => read('gen-home-cards.html'))
    .replace('{{home-picks}}', () => read('gen-home-picks.html'))
    .replace('{{home-picks-link}}', () => read('gen-home-picks-link.html'))
    .replace('{{pages}}', () => read('gen-pages.html'))
    .replace('{{overlays}}', () => read('gen-overlays.html'));
const indent = (text) =>
  text
    .split('\n')
    .map((line) => (line ? '  ' + line : line))
    .join('\n');
const SCRIPTS = ['core.js', 'scene-horizon.js', 'scene-lost.js', 'site.js'];
const script = `(function () {\n${SCRIPTS.map((f) => indent(read('js/' + f).trimEnd())).join('\n\n')}\n})();`;
const bodyHtml = [fill(read('body.html')), `<script>\n${read('gargantua.js').replace(/\nif \(typeof module[^\n]*\n/, '\n')}\n${script}\n</script>`].join('\n');
const doc = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
${head}
</head>
<body>
${bodyHtml}
</body>
</html>
`;
fs.writeFileSync(path.join(__dirname, 'index.html'), doc);
console.log('built', doc.length, 'bytes');
