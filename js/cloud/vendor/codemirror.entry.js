// PhotoZone Codespace editor bundle: CodeMirror 6 and js-beautify (both MIT).
import { EditorState, Compartment } from '@codemirror/state';
import { EditorView, keymap, lineNumbers, highlightActiveLineGutter, highlightSpecialChars, drawSelection, dropCursor, rectangularSelection, crosshairCursor, highlightActiveLine } from '@codemirror/view';
import { defaultKeymap, history, historyKeymap, indentWithTab, undo, redo, toggleComment } from '@codemirror/commands';
import { foldGutter, indentOnInput, syntaxHighlighting, HighlightStyle, bracketMatching, foldKeymap, indentUnit } from '@codemirror/language';
import { closeBrackets, autocompletion, closeBracketsKeymap, completionKeymap, completeAnyWord } from '@codemirror/autocomplete';
import { searchKeymap, highlightSelectionMatches, openSearchPanel } from '@codemirror/search';
import { html } from '@codemirror/lang-html';
import { css } from '@codemirror/lang-css';
import { javascript } from '@codemirror/lang-javascript';
import { json } from '@codemirror/lang-json';
import { markdown } from '@codemirror/lang-markdown';
import { tags as t } from '@lezer/highlight';
import beautify from 'js-beautify';
import { abbreviationTracker, expandAbbreviation } from '@emmetio/codemirror6-plugin';

const colours = (c) => HighlightStyle.define([
  { tag: [t.keyword, t.definitionKeyword, t.modifier, t.self, t.null, t.bool, t.atom], color: c.keyword },
  { tag: [t.controlKeyword, t.moduleKeyword], color: c.control },
  { tag: [t.string, t.special(t.string), t.regexp, t.attributeValue], color: c.string },
  { tag: [t.number, t.unit, t.color], color: c.number },
  { tag: [t.comment, t.meta], color: c.comment },
  { tag: [t.function(t.variableName), t.function(t.propertyName), t.definition(t.function(t.variableName))], color: c.fn },
  { tag: [t.typeName, t.className, t.namespace], color: c.type },
  { tag: [t.propertyName, t.attributeName, t.variableName], color: c.name },
  { tag: [t.tagName, t.labelName], color: c.tag },
  { tag: [t.angleBracket, t.punctuation], color: c.punct },
  { tag: t.heading, color: c.tag, fontWeight: '700' }, { tag: t.strong, fontWeight: '700' }, { tag: t.emphasis, fontStyle: 'italic' }, { tag: t.link, color: c.string, textDecoration: 'underline' },
  { tag: t.invalid, color: c.bad }
]);
const DARK = colours({ keyword: '#569cd6', control: '#c586c0', string: '#ce9178', number: '#b5cea8', comment: '#6a9955', fn: '#dcdcaa', type: '#4ec9b0', name: '#9cdcfe', tag: '#569cd6', punct: '#808080', bad: '#f48771' });
const LIGHT = colours({ keyword: '#0000ff', control: '#af00db', string: '#a31515', number: '#098658', comment: '#008000', fn: '#795e26', type: '#267f99', name: '#001080', tag: '#800000', punct: '#800000', bad: '#cd3131' });
/* extra themes only change the background and the plain text; the code colours follow light or dark */
const PAINT = { midnight: { bg: '#0b1020', fg: '#d6deeb' }, contrast: { bg: '#000000', fg: '#ffffff' }, sepia: { bg: '#f8f1e3', fg: '#3b2f20' } };
const skin = (dark, name) => { const c = PAINT[name] || {}, bg = c.bg || (dark ? '#1e1e1e' : '#ffffff'), fg = c.fg || (dark ? '#d4d4d4' : '#1f1f1f'); return [EditorView.theme({
  '&': { height: '100%', color: fg, backgroundColor: bg },
  '.cm-scroller': { fontFamily: 'ui-monospace, "Cascadia Code", Consolas, Menlo, monospace', lineHeight: '1.55' },
  '.cm-content': { caretColor: dark ? '#fff' : '#000' }, '.cm-cursor': { borderLeftColor: dark ? '#fff' : '#000' },
  '.cm-gutters': { backgroundColor: bg, color: dark ? '#858585' : '#6e7681', border: 'none' },
  '.cm-activeLine': { backgroundColor: dark ? '#ffffff0a' : '#0000000a' }, '.cm-activeLineGutter': { backgroundColor: 'transparent', color: dark ? '#c6c6c6' : '#171184' },
  '&.cm-focused .cm-selectionBackground, .cm-selectionBackground, ::selection': { backgroundColor: dark ? '#264f78' : '#add6ff' },
  '.cm-selectionMatch': { backgroundColor: dark ? '#add6ff26' : '#add6ff80' }, '&.cm-focused .cm-matchingBracket': { backgroundColor: dark ? '#0064001a' : '#0064001a', outline: '1px solid #888' },
  '.cm-panels, .cm-tooltip': { backgroundColor: dark ? '#252526' : '#f3f3f3', color: dark ? '#ccc' : '#333', border: '1px solid ' + (dark ? '#454545' : '#c8c8c8') },
  '.cm-panel input, .cm-panel button': { font: 'inherit', color: 'inherit', backgroundColor: dark ? '#3c3c3c' : '#fff', backgroundImage: 'none', border: '1px solid ' + (dark ? '#555' : '#bbb'), borderRadius: '3px' },
  '.cm-tooltip-autocomplete ul li[aria-selected]': { backgroundColor: dark ? '#04395e' : '#0060c0', color: '#fff' },
  '.cm-foldPlaceholder': { backgroundColor: 'transparent', border: 'none', color: '#888' }
}, { dark }), syntaxHighlighting(dark ? DARK : LIGHT)]; };

function language(ext) {
  if (['html', 'htm', 'php', 'svg', 'xml', 'vue'].includes(ext)) return html();
  if (['css', 'scss', 'less'].includes(ext)) return css();
  if (['js', 'mjs', 'cjs', 'jsx', 'ts', 'tsx'].includes(ext)) return javascript({ jsx: ext.endsWith('x'), typescript: ext.startsWith('ts') });
  if (ext === 'json' || ext === 'webmanifest') return json();
  if (ext === 'md') return markdown();
  return [];
}

/** One editor view; every open file keeps its own state (undo history, cursor, folds). */
function create(parent) {
  const themeBox = new Compartment(), wrapBox = new Compartment(), optBox = new Compartment();
  let dark = false, wrap = false, theme = '';
  const prefs = { numbers: true, tab: 2, emmet: true };
  const options = (ext) => [
    prefs.numbers ? [lineNumbers(), highlightActiveLineGutter(), foldGutter()] : [], indentUnit.of(' '.repeat(prefs.tab)), EditorState.tabSize.of(prefs.tab),
    prefs.emmet && ['html', 'htm', 'php', 'vue', 'css', 'scss', 'less'].includes(ext) ? [abbreviationTracker({ syntax: ['css', 'scss', 'less'].includes(ext) ? 'css' : 'html' }), keymap.of([{ key: 'Mod-e', run: expandAbbreviation, preventDefault: true }])] : []
  ];
  let curExt = '';
  const view = new EditorView({ parent });
  const state = (doc, ext, { onChange, onCursor, completions, keys }) => {
    const lang = language(ext);
    const extra = completions && lang.language ? [lang.language.data.of({ autocomplete: completions })] : [];
    if (!lang.language) extra.push(EditorState.languageData.of(() => [{ autocomplete: completeAnyWord }]));
    const made = EditorState.create({
      doc, extensions: [
        keymap.of(keys || []), optBox.of(options(ext)), highlightSpecialChars(), history(), drawSelection(), dropCursor(),
        EditorState.allowMultipleSelections.of(true), indentOnInput(), bracketMatching(), closeBrackets(), autocompletion(), rectangularSelection(), crosshairCursor(),
        highlightActiveLine(), highlightSelectionMatches(),
        keymap.of([...closeBracketsKeymap, ...defaultKeymap, ...searchKeymap, ...historyKeymap, ...foldKeymap, ...completionKeymap, indentWithTab]),
        lang, extra, themeBox.of(skin(dark, theme)), wrapBox.of(wrap ? EditorView.lineWrapping : []),
        EditorView.contentAttributes.of({ spellcheck: 'false', autocapitalize: 'off', autocorrect: 'off', 'aria-label': 'Code editor' }),
        EditorView.updateListener.of((u) => { if (u.docChanged && onChange) onChange(u.state); if ((u.selectionSet || u.docChanged) && onCursor) onCursor(u.state); })
      ]
    });
    return made;
  };
  const refresh = () => view.dispatch({ effects: [themeBox.reconfigure(skin(dark, theme)), wrapBox.reconfigure(wrap ? EditorView.lineWrapping : []), optBox.reconfigure(options(curExt))] });
  return {
    view, state,
    show(s, ext) { curExt = ext || ''; view.setState(s); refresh(); },
    setPrefs(p) { Object.assign(prefs, p); if (p.theme !== undefined) theme = p.theme; refresh(); },
    /** the colour code under the cursor, so a picker can replace it */
    colorAt() { const head = view.state.selection.main.head, line = view.state.doc.lineAt(head), re = /#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3})\b/gi; let m; while ((m = re.exec(line.text))) { const from = line.from + m.index, to = from + m[0].length; if (head >= from && head <= to) return { from, to, text: m[0] }; } return null; },
    replaceRange(from, to, text) { view.dispatch({ changes: { from, to, insert: text }, selection: { anchor: from + text.length }, userEvent: 'input' }); view.focus(); },
    setDark(v) { dark = v; refresh(); }, setWrap(v) { wrap = v; refresh(); },
    undo: () => undo(view), redo: () => redo(view), comment: () => toggleComment(view), find: () => openSearchPanel(view),
    insert(text, back = 0) { const r = view.state.selection.main; view.dispatch({ changes: { from: r.from, to: r.to, insert: text }, selection: { anchor: r.from + text.length - back }, scrollIntoView: true, userEvent: 'input' }); view.focus(); },
    goto(line, col = 0, len = 0) { const l = view.state.doc.line(Math.min(Math.max(1, line), view.state.doc.lines)), at = Math.min(l.from + col, l.to); view.dispatch({ selection: { anchor: at, head: Math.min(at + len, l.to) }, effects: EditorView.scrollIntoView(at, { y: 'center' }) }); view.focus(); },
    replaceAll(text) { const head = Math.min(view.state.selection.main.head, text.length); view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: text }, selection: { anchor: head }, userEvent: 'input.format' }); }
  };
}

function format(text, ext) {
  const o = { indent_size: 2, end_with_newline: true, preserve_newlines: true, max_preserve_newlines: 2 };
  if (['html', 'htm', 'svg', 'xml'].includes(ext)) return beautify.html(text, Object.assign({ wrap_line_length: 0, extra_liners: [] }, o));
  if (['css', 'scss', 'less'].includes(ext)) return beautify.css(text, o);
  if (['js', 'mjs', 'cjs', 'jsx'].includes(ext)) return beautify.js(text, o);
  if (ext === 'json' || ext === 'webmanifest') return JSON.stringify(JSON.parse(text), null, 2) + '\n';
  return null;
}
window.PZCCodeEditor = { create, format };
