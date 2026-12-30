/** On phones the game is best from the home screen: the whole screen, without the bar of the browser. Whoever comes in a browser is shown first how to put it there, for the phone and the browser they have. */
import './homescreen.css';

interface Installer extends Event { prompt(): Promise<unknown>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> }
const nav = navigator as Navigator & { standalone?: boolean }, page = window as Window & { installer?: Installer; Capacitor?: unknown };
const installed = () => !!nav.standalone || !!page.Capacitor || matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches;
/** An iPhone, in a browser, where a page cannot fill the screen by itself. */
export const barStays = () => /iPhone|iPod/.test(nav.userAgent) && !installed() && !document.fullscreenEnabled;

export type Phone = 'ios' | 'android' | null;
export const phoneOf = (ua: string, touches = 0): Phone => (/iPhone|iPod|iPad/.test(ua) || (/Macintosh/.test(ua) && touches > 1) ? 'ios' : /Android/.test(ua) ? 'android' : null);
/** Pages opened inside another app cannot be installed from there. */
export const insideApp = (ua: string) => /FBAN|FBAV|FB_IAB|Instagram|Viber|TikTok|musical_ly|Line\/|Snapchat|Messenger|; wv\)/.test(ua);
/** What to do, one after the other; [name] stands for a picture. */
export function stepsFor(ua: string, phone: Exclude<Phone, null>): string[] {
  const last = 'Отвори го Пролет од новата икона.', app = phone === 'ios' ? 'Safari' : 'Chrome';
  if (insideApp(ua)) return [`Копирај го линкот со копчето подолу.`, `Отвори го ${app} и залепи го линкот горе.`, 'Таму ќе ти покажеме како понатаму.'];
  if (phone === 'ios') return [/CriOS|FxiOS|EdgiOS/.test(ua) ? 'Допри Share [share] до адресата или во менито.' : 'Допри Share [share]. Ако го нема, прво допри [dots].', 'Лизни надолу и избери Add to Home Screen [plus], па Add.', last];
  if (/SamsungBrowser/.test(ua)) return ['Допри го менито [lines] долу десно.', 'Избери Add page to [plus], па Home screen.', last];
  if (/Firefox/.test(ua)) return ['Допри го менито [dots].', 'Избери Install или Add to Home screen [plus].', last];
  return ['Допри го менито [dots] горе десно.', 'Избери „Инсталирај апликација“ или „Додај на почетен екран“ [plus].', last];
}

const PICTURES: Record<string, string> = {
  share: '<path d="M12 15V3M8 7l4-4 4 4M7 11H5v10h14V11h-2"/>', dots: '<path d="M12 5v.01M12 12v.01M12 19v.01" stroke-width="4"/>', lines: '<path d="M4 6h16M4 12h16M4 18h16"/>', plus: '<path d="M4 4h16v16H4zM12 8v8M8 12h8"/>',
};
const line = (text: string) => { const li = document.createElement('li'); text.split(/\[(\w+)\]/).forEach((s, i) => { if (i % 2) { const b = document.createElement('i'); b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${PICTURES[s]}</svg>`; li.append(b); } else li.append(s); }); return li; };
const KEY = 'prolet-install', DAY = 86_400_000;
/** Said "not now" today, or is on the way back into the town after an update. */
function asked() { try { return !!sessionStorage.getItem('prolet-resume') || !!sessionStorage.getItem(KEY) || Date.now() - Number(localStorage.getItem(KEY) ?? 0) < DAY; } catch { return false; } }
const later = () => { try { sessionStorage.setItem(KEY, '1'); localStorage.setItem(KEY, String(Date.now())); } catch { /* storage blocked */ } };

/** form: where the button goes on the first page; turn: the button that asks for the whole screen where that is possible. */
export function homescreen(form: HTMLElement, turn: HTMLElement) {
  const ua = nav.userAgent, phone = phoneOf(ua, nav.maxTouchPoints); if (!phone || installed()) return;
  const el = <K extends keyof HTMLElementTagNameMap>(tag: K, text: string, o: Partial<HTMLElementTagNameMap[K]> = {}) => Object.assign(document.createElement(tag), { textContent: text, ...o }), button = (text: string, className: string, run: () => void) => { const b = el('button', text, { type: 'button', className }); b.addEventListener('click', run); return b; };
  const box = el('dialog', '', { id: 'home-how', className: 'panel' }), title = el('h2', 'Инсталирај го Пролет', { id: 'home-title', tabIndex: -1, autofocus: true }), steps = el('ol', ''), note = el('p', '', { className: 'note' }), head = el('div', '', { className: 'head' }), why = el('div', '');
  box.setAttribute('aria-labelledby', title.id); why.append(title, el('p', 'Од почетниот екран играта е на цел екран, без лентата на прелистувачот, и се отвора со еден допир. Бесплатно е и не зафаќа место.')); head.append(el('img', '', { src: '/icon-192.png', alt: '', width: 64, height: 64 }), why);
  steps.append(...stepsFor(ua, phone).map(line));
  const now = button('Инсталирај', 'btn big', () => { const p = page.installer; if (!p) return; page.installer = undefined; void p.prompt().then(() => p.userChoice).then(({ outcome }) => { if (outcome === 'accepted') done(); else draw(); }, draw); });
  const copy = button('Копирај го линкот', 'btn big', () => { void nav.clipboard?.writeText(location.origin).then(() => { copy.textContent = 'Копирано'; }, () => { copy.textContent = location.origin; }); });
  const stay = button('Продолжи во прелистувачот', 'btn small', () => { later(); box.close(); });
  /** Chrome can do it by itself with one button; it may say so only after a moment. */
  const draw = () => { const own = !!page.installer; now.hidden = !own; steps.hidden = own; copy.hidden = !insideApp(ua); };
  const done = () => { title.textContent = 'Готово!'; now.hidden = steps.hidden = copy.hidden = true; note.textContent = 'Отвори го Пролет од новата икона на почетниот екран.'; };
  note.textContent = phone === 'ios' ? 'Таму првиот пат внеси го името пак. Имаш профил? Најави се, и парите и нивото се со тебе.' : '';
  box.append(head, now, steps, copy, note, stay); document.body.append(box); draw();
  addEventListener('installer', draw); addEventListener('appinstalled', done);
  const show = () => { if (!box.open) box.showModal(); }, open = button('Инсталирај ја играта', 'btn small', show); open.id = 'home-open'; form.append(open);
  box.addEventListener('close', later); box.addEventListener('click', (e) => { if (e.target === box) box.close(); });
  if (barStays()) { turn.hidden = false; turn.addEventListener('click', show); }
  if (!asked()) show();
}
