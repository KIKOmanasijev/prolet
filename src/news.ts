/** The changelog, opened from the version number. */
import { dateOf } from './when.js';
import { CHANGELOG } from './changelog.js';
import { VERSION } from './update.js';

const $ = <E extends HTMLElement>(s: string) => document.querySelector(s) as E, SEEN = 'prolet-news';
const box = $<HTMLDialogElement>('#news'), button = $('#version');
const el = (tag: string, text: string) => Object.assign(document.createElement(tag), { textContent: text });
/** This, or the careers. */
export const reading = () => !!document.querySelector('dialog[open]');
/** `before`: runs when it opens, to stop walking. */
export function news(before: () => void) {
  let seen = ''; try { seen = localStorage.getItem(SEEN) ?? ''; } catch { /* storage blocked */ }
  button.textContent = VERSION; button.classList.toggle('new', seen !== CHANGELOG[0].v);
  button.addEventListener('click', () => {
    before(); button.blur(); button.classList.remove('new'); try { localStorage.setItem(SEEN, CHANGELOG[0].v); } catch { /* fine */ }
    $('#news-list').replaceChildren(...CHANGELOG.map((r) => {
      const s = document.createElement('section'), h = el('h3', r.title), ul = document.createElement('ul'); h.append(el('small', `${r.v} · ${dateOf(new Date(`${r.date}T12:00`))}`));
      ul.append(...r.news.map((n) => el('li', n))); s.append(h, ul); return s;
    }));
    box.showModal(); $('#news-list').scrollTop = 0;
  });
  $('#news-close').addEventListener('click', () => box.close());
  box.addEventListener('click', (e) => { if (e.target === box) box.close(); }); // beside it
}
