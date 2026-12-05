/*
 * Built-in Codespace extensions. All of this is PhotoZone's own code: nothing is downloaded from other people,
 * and nothing here runs the user's code or sends it anywhere.
 */
(function () {
'use strict';
const LIST = [
  ['emmet', 'Emmet abbreviations', 'Type ul>li*3 in HTML or CSS and press Tab (or Ctrl+E).', true],
  ['check', 'Page checker', 'Finds missing files, images without a description and other page mistakes.', true],
  ['secrets', 'Secret key guard', 'Warns before a password or secret key goes onto your website.', true],
  ['colour', 'Colour picker', 'Pick a colour, or change the colour code under the cursor.', true],
  ['snippets', 'Snippets', 'Ready-made pieces of HTML, CSS and JavaScript, plus your own.', true],
  ['todo', 'TODO list', 'Collects TODO and FIXME notes from all files.', true],
  ['history', 'File history', 'Keeps earlier saves of each file on this device so you can go back.', true],
  ['formatsave', 'Format on save', 'Tidies HTML, CSS, JavaScript and JSON when you press Save.', false]
];
const SECRETS = [
  [/-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----/, 'a private key'],
  [/\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/, 'an Amazon access key'],
  [/\b[sr]k_live_[0-9A-Za-z]{16,}\b/, 'a live payment secret key'],
  [/\bsk-(?:proj-|ant-)?[A-Za-z0-9_-]{24,}\b/, 'an AI service secret key'],
  [/\b(?:ghp|gho|ghs|ghu)_[A-Za-z0-9]{30,}\b|\bgithub_pat_[A-Za-z0-9_]{30,}\b/, 'a GitHub token'],
  [/\bxox[abprs]-[A-Za-z0-9-]{20,}\b/, 'a Slack token'],
  [/\b\d{8,10}:AA[A-Za-z0-9_-]{30,}\b/, 'a Telegram bot token'],
  [/\b(?:password|passwd|db_pass|client_secret|secret_key|private_token)\b["']?\s*[:=]\s*["'][^"'\s<>{}$]{8,}["']/i, 'a password or secret written in the code']
];
/** [{line, what}] — never returns the secret itself. */
function secrets(text) {
  const out = [];
  String(text).split('\n').forEach((line, i) => { if (out.length > 20 || line.length > 5000) return; const hit = SECRETS.find(([re]) => re.test(line)); if (hit) out.push({ line: i + 1, what: hit[1] }); });
  return out;
}
const lineOf = (text, needle) => { const at = needle ? text.indexOf(needle) : -1; return at < 0 ? 1 : text.slice(0, at).split('\n').length; };
/** Problems in one file. exists(url) says whether a local address leads to a file. */
function check(path, text, exists) {
  const out = [], add = (msg, needle) => out.push({ line: lineOf(text, needle), msg });
  const local = (u) => u && !/^([a-z][a-z0-9+.-]*:|\/\/|#|\?)/i.test(u);
  if (/\.(json|webmanifest)$/i.test(path)) { try { JSON.parse(text); } catch (e) { add('This is not valid JSON: ' + e.message); } return out; }
  if (/\.css$/i.test(path)) {
    const bare = text.replace(/\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'/g, '');
    if (bare.split('{').length !== bare.split('}').length) add('The number of { and } does not match.');
    text.replace(/url\(\s*['"]?([^'")]+)['"]?\s*\)/g, (m, u) => { if (local(u) && !exists(u)) add('File not found: ' + u, m); return m; });
    return out;
  }
  if (!/\.html?$/i.test(path)) return out;
  const doc = new DOMParser().parseFromString(text, 'text/html'), seen = new Set();
  if (!/<!doctype html/i.test(text)) add('Add <!DOCTYPE html> as the first line.');
  if (!doc.documentElement.getAttribute('lang')) add('Add the language, for example <html lang="en">.', '<html');
  if (!doc.title.trim()) add('The page has no <title>.', '<head');
  if (!doc.querySelector('meta[name="viewport"]')) add('Add a viewport meta tag so phones show the page properly.', '<head');
  for (const n of doc.querySelectorAll('img:not([alt])')) add('A picture has no alt text (a short description).', n.getAttribute('src') || '<img');
  for (const n of doc.querySelectorAll('[id]')) { if (seen.has(n.id)) add('The id "' + n.id + '" is used more than once.', 'id="' + n.id + '"'); seen.add(n.id); }
  for (const n of doc.querySelectorAll('[src],link[href],a[href]')) {
    const u = n.getAttribute(n.hasAttribute('src') ? 'src' : 'href'); if (!local(u)) continue;
    if (u.startsWith('/')) add('Remove the first slash: ' + u + ' does not work on PhotoZone addresses.', u); else if (!exists(u)) add('File not found: ' + u, u);
  }
  for (const n of doc.querySelectorAll('script[src^="http:"],link[href^="http:"],img[src^="http:"]')) add('Use https instead of http.', n.getAttribute('src') || n.getAttribute('href'));
  return out.slice(0, 100);
}
const SNIPPETS = [
  ['HTML: navigation bar', '<nav>\n  <a href="index.html">Home</a>\n  <a href="about.html">About</a>\n  <a href="contact.html">Contact</a>\n</nav>\n'],
  ['HTML: picture with caption', '<figure>\n  <img src="" alt="Describe the picture">\n  <figcaption>Caption</figcaption>\n</figure>\n'],
  ['HTML: table', '<table>\n  <tr><th>Name</th><th>Price</th></tr>\n  <tr><td>Item</td><td>10</td></tr>\n</table>\n'],
  ['HTML: phone screen meta tag', '<meta name="viewport" content="width=device-width, initial-scale=1">\n'],
  ['CSS: centre everything', 'display: flex;\nalign-items: center;\njustify-content: center;\n'],
  ['CSS: photo grid', '.gallery {\n  display: grid;\n  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));\n  gap: 12px;\n}\n.gallery img {\n  width: 100%;\n  aspect-ratio: 4 / 3;\n  object-fit: cover;\n}\n'],
  ['CSS: phone screens', '@media (max-width: 600px) {\n  \n}\n'],
  ['CSS: dark mode', '@media (prefers-color-scheme: dark) {\n  body {\n    background: #111;\n    color: #eee;\n  }\n}\n'],
  ['JS: when the page is ready', "document.addEventListener('DOMContentLoaded', () => {\n  \n});\n"],
  ['JS: click a button', "document.querySelector('#button').addEventListener('click', () => {\n  \n});\n"],
  ['JS: load a JSON file', "fetch('data.json')\n  .then((r) => r.json())\n  .then((data) => console.log(data))\n  .catch((e) => console.error(e));\n"]
];
function todos(path, text) {
  const out = [];
  String(text).split('\n').forEach((line, i) => { const m = /\b(TODO|FIXME)\b:?\s*(.*)/.exec(line); if (m && out.length < 50) out.push({ path, line: i + 1, msg: m[1] + ' ' + m[2].replace(/(\*\/|-->)\s*$/, '').slice(0, 90) }); });
  return out;
}
window.PZCTools = { LIST, secrets, check, snippets: SNIPPETS, todos };
})();
