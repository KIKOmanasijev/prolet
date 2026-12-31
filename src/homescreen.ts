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
/** The films in install/ were recorded on real systems (iOS 27 and Android 16) with art/install-video.mjs, which prints the seconds at which each step begins. */
const FILMS = {
  ios: { src: () => new URL('./install/ios.mp4', import.meta.url).href, at: [0, 3.5, 7.3, 10.83, 14.6, 17.7], say: ['Допри ги цртичките до адресата', 'Допри Share', 'Допри View More', 'Избери Add to Home Screen', 'Допри Add', 'Готово! Играј од новата икона'] },
  android: { src: () => new URL('./install/android.mp4', import.meta.url).href, at: [0, 3, 6.37, 11.23], say: ['Допри ги трите точки', 'Избери Add to Home screen (Додај на почетен екран)', 'Допри Install (Инсталирај)', 'Готово! Играј од новата икона'] },
};
/** Is there a film that shows just this browser, or nearly? */
export const filmed = (ua: string, phone: Exclude<Phone, null>) => !insideApp(ua) && (phone === 'ios' || !/SamsungBrowser|Firefox|OPR\/|EdgA/.test(ua));
/** Where an iPhone differs from the film: a few words below it, or ''. [name] stands for a picture. */
export function differs(ua: string): string {
  if (/CriOS|FxiOS|EdgiOS/.test(ua)) return 'Кај тебе Share [share] е до адресата или во менито. Понатаму е исто.';
  if (!/iPhone|iPod/.test(ua)) return 'На iPad Share [share] е горе десно. Понатаму е исто.';
  const v = Number(/Version\/(\d+)/.exec(ua)?.[1] ?? 99);
  return v >= 27 ? '' : v === 26 ? 'Кај тебе наместо цртички има три точки [more] до адресата. Понатаму е исто.' : 'Кај тебе Share [share] е веднаш долу, во средината. Потоа лизни надолу до Add to Home Screen.';
}
/** The same in words: for browsers without a film, and when it does not play. */
export function stepsFor(ua: string, phone: Exclude<Phone, null>): string[] {
  const last = 'Отвори го Пролет од новата икона.', app = phone === 'ios' ? 'Safari' : 'Chrome';
  if (insideApp(ua)) return ['Копирај го линкот со копчето подолу.', `Отвори го ${app} и залепи го линкот горе.`, 'Таму ќе ти покажеме како понатаму.'];
  if (/SamsungBrowser/.test(ua)) return ['Допри го менито [lines] долу десно.', 'Избери Add page to [plus], па Home screen.', last];
  if (/Firefox/.test(ua)) return ['Допри го менито [dots].', 'Избери Install или Add to Home screen [plus].', last];
  return FILMS[phone].say.map((t) => `${t}.`);
}

const PICTURES: Record<string, string> = {
  share: '<path d="M12 15V3M8 7l4-4 4 4M7 11H5v10h14V11h-2"/>', more: '<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="4"/>', dots: '<path d="M12 5v.01M12 12v.01M12 19v.01" stroke-width="4"/>', lines: '<path d="M4 6h16M4 12h16M4 18h16"/>', plus: '<path d="M4 4h16v16H4zM12 8v8M8 12h8"/>',
};
const line = (text: string, tag = 'li') => { const li = document.createElement(tag); text.split(/\[(\w+)\]/).forEach((s, i) => { if (i % 2) { const b = document.createElement('i'); b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${PICTURES[s]}</svg>`; li.append(b); } else li.append(s); }); return li; };
const KEY = 'prolet-install', DAY = 86_400_000;
/** Said "not now" today, or is on the way back into the town after an update. */
function asked() { try { return !!sessionStorage.getItem('prolet-resume') || !!sessionStorage.getItem(KEY) || Date.now() - Number(localStorage.getItem(KEY) ?? 0) < DAY; } catch { return false; } }
const later = () => { try { sessionStorage.setItem(KEY, '1'); localStorage.setItem(KEY, String(Date.now())); } catch { /* storage blocked */ } };

/** The film, one short sentence for what it shows just now, and a dot for each step to go back to. Fetched only when somebody looks. */
function guide(ua: string, phone: Exclude<Phone, null>, fails: () => void) {
  if (!filmed(ua, phone)) return { film: null, play: () => {}, rest: () => {} };
  const f = FILMS[phone], film = document.createElement('figure'), v = document.createElement('video'), say = document.createElement('figcaption'), dots = document.createElement('div'), other = phone === 'ios' ? differs(ua) : ''; let at = -1;
  Object.assign(v, { muted: true, loop: true, playsInline: true, preload: 'none', width: 480, height: 560, disableRemotePlayback: true }); v.setAttribute('playsinline', ''); v.setAttribute('muted', ''); v.setAttribute('aria-label', f.say.join('. ')); dots.className = 'dots';
  const buttons = f.say.map((text, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = String(i + 1); b.setAttribute('aria-label', `Чекор ${i + 1}: ${text}`); b.addEventListener('click', () => { v.currentTime = f.at[i] + 0.01; set(i); play(); }); return b; });
  const set = (i: number) => { if (i === at) return; at = i; say.textContent = `${i + 1}. ${f.say[i]}`; buttons.forEach((b, k) => b.toggleAttribute('aria-current', k === i)); };
  const play = () => { if (!v.src) v.src = f.src(); v.play().catch(() => { if (v.paused && !v.error) v.controls = true; }); }, rest = () => v.pause(); // a phone that saves power starts films only by hand
  const tick = () => { let i = f.at.length - 1; while (i && v.currentTime < f.at[i] - 0.05) i--; set(i); }; v.addEventListener('timeupdate', tick); v.addEventListener('seeked', tick); v.addEventListener('error', () => { film.remove(); fails(); });
  dots.append(...buttons); set(0); film.append(say, v, dots); if (other) { const p = line(other, 'p'); p.className = 'other'; film.append(p); } return { film, play, rest };
}

/** Done as soon as the guide is closed, or right away when it does not show. */
export const guided = () => new Promise<void>((ok) => { const box = document.querySelector<HTMLDialogElement>('#home-how'); if (box?.open) box.addEventListener('close', () => ok(), { once: true }); else ok(); });

/** form: where the button goes on the first page; turn: the button that asks for the whole screen where that is possible. */
export function homescreen(form: HTMLElement, turn: HTMLElement) {
  const ua = nav.userAgent, phone = phoneOf(ua, nav.maxTouchPoints); if (!phone || installed()) return;
  const el = <K extends keyof HTMLElementTagNameMap>(tag: K, text: string, o: Partial<HTMLElementTagNameMap[K]> = {}) => Object.assign(document.createElement(tag), { textContent: text, ...o }), button = (text: string, className: string, run: () => void) => { const b = el('button', text, { type: 'button', className }); b.addEventListener('click', run); return b; };
  const box = el('dialog', '', { id: 'home-how', className: 'panel' }), title = el('h2', 'Инсталирај го Пролет', { id: 'home-title', tabIndex: -1, autofocus: true }), steps = el('ol', ''), note = el('p', '', { className: 'note' }), head = el('div', '', { className: 'head' }), why = el('div', '');
  box.setAttribute('aria-labelledby', title.id); why.append(title, el('p', 'Бесплатно, на цел екран и со еден допир.')); head.append(el('img', '', { src: '/icon-192.png', alt: '', width: 64, height: 64 }), why);
  steps.append(...stepsFor(ua, phone).map((t) => line(t)));
  const now = button('Инсталирај', 'btn big', () => { const p = page.installer; if (!p) return; page.installer = undefined; void p.prompt().then(() => p.userChoice).then(({ outcome }) => { if (outcome === 'accepted') done(); else draw(); }, draw); });
  const copy = button('Копирај го линкот', 'btn big', () => { void nav.clipboard?.writeText(location.origin).then(() => { copy.textContent = 'Копирано'; }, () => { copy.textContent = location.origin; }); });
  const stay = button('Продолжи во прелистувачот', 'btn small', () => { later(); box.close(); });
  const { film, play, rest } = guide(ua, phone, () => { steps.hidden = false; }), how = button('Не оди? Види како', 'btn small', () => { asks = true; draw(); }); let asks = false;
  /** Chrome can do it by itself with one button; it may say so only after a moment. */
  const draw = () => { const own = !!page.installer; now.hidden = !own || asks; how.hidden = !own || asks || !film; if (film) film.hidden = own && !asks; steps.hidden = own || !!film; copy.hidden = !insideApp(ua); if (box.open && film && !film.hidden) play(); else rest(); };
  const done = () => { title.textContent = 'Готово!'; now.hidden = how.hidden = steps.hidden = copy.hidden = true; if (film) film.hidden = true; rest(); note.textContent = 'Отвори го Пролет од новата икона на почетниот екран.'; };
  note.textContent = phone === 'ios' ? 'Имаш профил? Најави се и таму.' : '';
  box.append(head, now, ...(film ? [film] : []), steps, copy, note, how, stay); document.body.append(box); draw();
  addEventListener('installer', draw); addEventListener('appinstalled', done);
  stay.id = 'home-stay'; const show = () => { if (!box.open) { box.showModal(); draw(); } }, open = button('Инсталирај ја играта', 'btn small', show); open.id = 'home-open'; form.append(open);
  box.addEventListener('close', () => { later(); rest(); }); box.addEventListener('click', (e) => { if (e.target === box) box.close(); });
  if (barStays()) { turn.hidden = false; turn.addEventListener('click', show); }
  if (!asked()) show();
}
