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
    ['texttools', 'Text tools', 'Change case, sort lines, remove duplicates, format JSON, encode text, count words and more. Runs only on this device.', true],
    ['sizes', 'Size report', 'Shows the heaviest files of the project and warns about pictures that are too large for a fast website.', true],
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
  const utf8b64 = (t) => { const b = new TextEncoder().encode(t); let s = ''; b.forEach((c) => { s += String.fromCharCode(c); }); return btoa(s); };
  const b64utf8 = (t) => { const s = atob(t.replace(/\s+/g, '')), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return new TextDecoder('utf-8', { fatal: true }).decode(b); };
  const lines = (fn) => (t) => fn(t.split('\n')).join('\n');
  /** Changes of selected text: [name, function(text) -> text]. They never run code from the text. */
  const TEXT = [
    ['UPPERCASE', (t) => t.toUpperCase()], ['lowercase', (t) => t.toLowerCase()],
    ['Title Case', (t) => t.toLowerCase().replace(/(^|[\s(\-])(\p{L})/gu, (m, a, c) => a + c.toUpperCase())],
    ['Sort lines A to Z', lines((l) => l.slice().sort((a, b) => a.localeCompare(b)))], ['Reverse the order of lines', lines((l) => l.slice().reverse())],
    ['Remove duplicate lines', lines((l) => l.filter((x, i) => l.indexOf(x) === i))], ['Remove empty lines', lines((l) => l.filter((x) => x.trim() !== ''))],
    ['Remove spaces at the end of lines', lines((l) => l.map((x) => x.replace(/[ \t]+$/, '')))], ['Number the lines', lines((l) => l.map((x, i) => (i + 1) + '. ' + x))],
    ['Make a web address name (slug)', (t) => t.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')],
    ['Format JSON', (t) => JSON.stringify(JSON.parse(t), null, 2)], ['Make JSON small', (t) => JSON.stringify(JSON.parse(t))],
    ['Make CSS small', (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ').replace(/\s*([{};:,>])\s*/g, '$1').replace(/;}/g, '}').trim()],
    ['Encode as Base64', utf8b64], ['Decode from Base64', b64utf8],
    ['Encode for a web address', (t) => encodeURIComponent(t)], ['Decode from a web address', (t) => decodeURIComponent(t)],
    ['Escape HTML (< > & ")', (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')],
    ['Unescape HTML', (t) => t.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#0*39;/g, "'").replace(/&amp;/g, '&')]
  ];
  const LOREM = 'Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.';
  function counts(t) { const w = (t.match(/\S+/g) || []).length; return w + ' words, ' + t.length + ' characters, ' + (t ? t.split('\n').length : 0) + ' lines, about ' + Math.max(1, Math.round(w / 220)) + ' min to read'; }
  async function sha256(t) { const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)); return [...new Uint8Array(h)].map((x) => x.toString(16).padStart(2, '0')).join(''); }
  function uuid() { return crypto.randomUUID ? crypto.randomUUID() : '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, (c) => (c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> c / 4).toString(16)); }
  window.PZCTools = { LIST, secrets, check, snippets: SNIPPETS, todos, TEXT, LOREM, counts, sha256, uuid };
})();
