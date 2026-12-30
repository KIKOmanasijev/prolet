/** Safari on iPhones never hides its bar for a page. From the Home Screen the game opens without it, so there we show how to put it there. */
import './homescreen.css';

const nav = navigator as Navigator & { standalone?: boolean };
/** An iPhone, in a browser, where a page cannot fill the screen by itself. */
export const barStays = () => /iPhone|iPod/.test(nav.userAgent) && !nav.standalone && !matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches && !document.fullscreenEnabled;

/** form: where the button goes on the first page; turn: the button that asks for the whole screen where that is possible. */
export function homescreen(form: HTMLElement, turn: HTMLElement) {
  if (!barStays()) return;
  const el = (tag: string, text: string) => Object.assign(document.createElement(tag), { textContent: text }), box = document.createElement('dialog'), steps = document.createElement('ol'), close = el('button', 'Затвори') as HTMLButtonElement, open = el('button', 'Играј на цел екран') as HTMLButtonElement;
  steps.append(...['Допри Share: квадрат со стрелка нагоре. Ако го нема, прво допри ги трите точки.', 'Избери Add to Home Screen, па Add.', 'Отвори го Пролет од новата икона.'].map((s) => el('li', s)));
  const title = el('h2', 'Без лентата на прелистувачот'); title.id = 'home-title';
  box.id = 'home-how'; box.className = 'panel'; box.setAttribute('aria-labelledby', title.id); close.type = open.type = 'button'; close.className = 'btn'; open.className = 'btn small'; open.id = 'home-open';
  box.append(title, steps, el('p', 'Првиот пат можеби ќе треба пак да го внесеш името и да го дозволиш микрофонот.'), close); document.body.append(box); form.append(open);
  const show = () => { if (!box.open) box.showModal(); };
  open.addEventListener('click', show); close.addEventListener('click', () => box.close()); box.addEventListener('click', (e) => { if (e.target === box) box.close(); });
  turn.hidden = false; turn.addEventListener('click', show);
}
