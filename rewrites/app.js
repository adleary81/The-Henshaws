'use strict';
// THE REWRITES: friends read the script of One Can Short, change any line, add ideas, and send them to Adam.
// It all goes as one chat message. Nothing leaves the phone until they press send; drafts stay in this browser.

const PARTS = [
  {id: 'adam', name: 'ADAM', colour: '#fff070'},
  {id: 'nathan', name: 'NATHAN', colour: '#90e8ff'},
  {id: 'adz', name: 'HAIRY ADZ', colour: '#a8f098'},
  {id: 'gareth', name: 'GARETH', colour: '#ff9d6e'},
  {id: 'other', name: 'SOMEONE ELSE', colour: '#ff9ad0'},
];
const CHALLENGE = 'n5a';   // the scene that needs a rewrite: hooking the clothes off the stall
const $ = id => document.getElementById(id);
const partOf = id => PARTS.find(p => p.id === id);
const speaker = l => l.who || partOf(l.part).name;
const make = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
const tidy = t => t.replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();

/* drafts: {who, lines: {lineId: words}, ideas: {sceneId: words}, big} */
const KEY = 'henshaws_rewrites';
let draft = {who: '', lines: {}, ideas: {}, big: ''};
try { draft = {...draft, ...JSON.parse(localStorage.getItem(KEY))}; } catch (e) {}
function save() { try { localStorage.setItem(KEY, JSON.stringify(draft)); } catch (e) {} tally(); }
const count = () => Object.keys(draft.lines).length + Object.keys(draft.ideas).length + (draft.big.trim() ? 1 : 0);
function tally() {
  const n = count();
  $('tally').textContent = n === 1 ? '1 rewrite' : `${n} rewrites`;
  $('bar').hidden = $('script').hidden || !n;
}

/* pages */
let onlyMine = false;
function show(page) {
  for (const p of ['title', 'script', 'sent']) $(p).hidden = p !== page;
  tally(); scrollTo(0, 0);
}
$('parts').append(...PARTS.map(p => {
  const b = make('button'), img = new Image(64, 64);
  img.src = `part_${p.id}.webp`; img.alt = ''; b.style.setProperty('--c', p.colour); b.dataset.part = p.id;
  b.append(img, make('span', '', p.name));
  b.onclick = () => { draft.who = p.id; onlyMine = false; save(); scriptPage(); };
  return b;
}));
$('back').onclick = () => show('title');
$('mine').onclick = () => { onlyMine = !onlyMine; scriptPage(); };

function scriptPage() {
  const own = draft.who !== 'other' && draft.who;
  $('mine').hidden = !own; $('mine').textContent = onlyMine ? 'SHOW THE WHOLE SCRIPT' : 'SHOW ONLY MY LINES'; $('mine').setAttribute('aria-pressed', onlyMine);
  const out = []; let section = null, scene = '';
  const close = () => { if (section && !(onlyMine && !section.querySelector('.own, .challenge'))) { if (!onlyMine && scene !== CHALLENGE) section.append(ideaRow(scene)); out.push(section); } };
  for (const l of LINES) {
    if (SCENES[l.id]) {
      close(); scene = l.id; section = make('section');
      section.append(make('h3', '', SCENES[scene][0]));
      if (!onlyMine) { const i = new Image(); i.src = `stills/${l.id}.webp`; i.alt = ''; i.loading = 'lazy'; section.append(i, make('p', 'what', SCENES[scene][1])); }
      if (scene === CHALLENGE) section.append(ideaRow(scene));
    }
    if (!onlyMine || l.part === own) section.append(lineRow(l));
  }
  close();
  $('scenes').replaceChildren(...out); $('big').value = draft.big;
  show('script');
}
function lineRow(l) {
  const b = make('button', 'ln' + (l.part === draft.who && draft.who !== 'other' ? ' own' : '')), now = draft.lines[l.id];
  b.type = 'button'; b.dataset.id = l.id;
  b.append(make('b', '', speaker(l)), make('span', now ? 'old' : '', l.text));
  if (now) b.append(make('span', 'new', now));
  b.onclick = () => openEditor(b, {label: `${speaker(l)}: ${l.text}`, text: now || l.text, still: l.id, clear: now ? 'PUT IT BACK' : 'CANCEL',
    done: t => { if (t && t !== l.text) draft.lines[l.id] = t; else delete draft.lines[l.id]; save(); return lineRow(l); }});
  return b;
}
function ideaRow(id) {
  const now = draft.ideas[id], big = id === CHALLENGE, b = make('button', big ? 'challenge' : 'idea', big || now ? '' : '+ Add an idea for this scene');
  if (big) b.append(make('b', '', 'WRITERS WANTED'), now ? '' : 'The Henshaws need to become goths before they get to Egg. How would you do it? Tap to write a new scene.');
  b.type = 'button'; b.dataset.idea = id; if (now) b.append(make('span', 'new', now));
  b.onclick = () => openEditor(b, {label: big ? 'The Henshaws are on the night bus in the wrong clothes. How do they become goths?' : 'Your idea for this scene', rows: big ? 10 : 4, max: 4000, text: now || '', clear: now ? 'DELETE' : 'CANCEL',
    done: t => { if (t) draft.ideas[id] = t; else delete draft.ideas[id]; save(); return ideaRow(id); }});
  return b;
}
let closeOpen = null;   // one editor at a time; opening another keeps what was typed
function openEditor(row, o) {
  if (closeOpen) closeOpen();
  const f = make('form', 'edit'), area = make('textarea'), id = 'edit_' + (row.dataset.id || row.dataset.idea), label = make('label', '', o.label), bar = make('div', 'row');
  if (o.still) { const i = new Image(); i.src = `stills/${o.still}.webp`; i.alt = ''; f.append(i); }
  label.htmlFor = area.id = id; area.rows = o.rows || 3; area.maxLength = o.max || 500; area.value = o.text;
  const ok = make('button', 'ok', 'USE THIS'), no = make('button', '', o.clear); no.type = 'button';
  bar.append(ok, no); f.append(label, area, bar); row.replaceWith(f);
  const finish = (t, focus) => { closeOpen = null; const r = o.done(tidy(t)); f.replaceWith(r); if (focus) r.focus({preventScroll: true}); };
  closeOpen = () => finish(area.value);
  f.onsubmit = e => { e.preventDefault(); finish(area.value, true); };
  no.onclick = () => finish('', true);
  area.focus();
}
$('wanted').onclick = () => document.querySelector('[data-idea=' + CHALLENGE + '], .edit').scrollIntoView({behavior: 'smooth', block: 'center'});
$('big').oninput = () => { draft.big = $('big').value; save(); };

/* sending */
function message() {
  const out = [`THE HENSHAWS: REWRITES FROM ${partOf(draft.who).name}`]; let title = '', shown = '', idea = '';
  const head = () => { if (shown !== title) { out.push('', `*${title}*`); shown = title; } };
  const endScene = () => { if (idea && draft.ideas[idea]) { head(); out.push(`Idea: ${draft.ideas[idea]}`); } };
  for (const l of LINES) {
    if (SCENES[l.id]) { endScene(); idea = l.id; title = SCENES[l.id][0]; }
    if (draft.lines[l.id]) { head(); out.push(`${speaker(l)} (${l.id})`, `Was: ${l.text}`, `Now: ${draft.lines[l.id]}`); }
  }
  endScene();
  if (draft.big.trim()) out.push('', '*ANYTHING ELSE*', tidy(draft.big));
  return out.join('\n');
}
async function copy() {
  try { await navigator.clipboard.writeText(message()); return true; } catch (e) {}
  const a = make('textarea'); a.value = message(); document.body.append(a); a.select();
  let ok = false; try { ok = document.execCommand('copy'); } catch (e) {} a.remove(); return ok;
}
function sentPage(text) { $('sentFace').src = `part_${draft.who}.webp`; $('sentLead').textContent = text; show('sent'); }
$('send').onclick = async () => {
  if (closeOpen) closeOpen();
  if (!count()) return;
  if (navigator.share) {
    try { await navigator.share({text: message()}); return sentPage('Check they’ve gone to Adam. The studio will be in touch about casting.'); }
    catch (e) { if (e.name === 'AbortError') return; }
  }
  sentPage(await copy() ? 'Your rewrites are copied. Paste them into a message to Adam.' : 'Press the button to copy your rewrites, then paste them into a message to Adam.');
};
$('copy').onclick = async () => { const ok = await copy(); $('copy').textContent = ok ? 'COPIED' : 'COULDN’T COPY'; setTimeout(() => { $('copy').textContent = 'COPY MY REWRITES'; }, 2000); };
$('more').onclick = scriptPage;
