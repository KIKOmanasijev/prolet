/* What the small pages share: asking the town. */
window.ask = async function (m) {
  try { const r = await fetch('/api/account', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(m) }); return await r.json(); } catch (e) { return { ok: false, why: 'net' }; }
};
window.WHY = { mail: 'Провери ја адресата.', wait: 'Кодот е веќе пратен. Почекај една минута за нов.', code: 'Кодот не е точен. Обиди се пак.', old: 'Овој код веќе не важи. Побарај нов.', many: 'Премногу обиди. Обиди се повторно за еден час.', off: 'Ова моментално не работи. Обиди се подоцна.', send: 'Пораката не можеше да се прати. Обиди се повторно.', none: 'Нема таков профил. Можеби е веќе избришан.', net: 'Нема врска. Обиди се повторно.' };
/** Runs once at a time, and says what went wrong. */
window.onForm = function (form, run) { form.addEventListener('submit', async function (e) { e.preventDefault(); const b = form.querySelector('button'), say = form.querySelector('[role=alert]'); if (b.disabled) return; b.disabled = true; say.textContent = ''; const wrong = await run(new FormData(form)); b.disabled = false; if (wrong) say.textContent = wrong; }); };
