/** Sends the code for an account through Resend. RESEND_API_KEY and MAIL_FROM come from the environment of the server, never from here. */
import { CODE_LASTS } from '../shared/account.js';

/** Any other email, in plain text: reports and letters to whoever looks after the town. */
export function poster(env = process.env): ((to: string, subject: string, text: string) => Promise<void>) | undefined {
  const key = env.RESEND_API_KEY, from = env.MAIL_FROM;
  if (!key || !from) return env.NODE_ENV === 'production' ? undefined : async (_, subject, text) => console.log(`email: ${subject}\n${text}`);
  return async (to, subject, text) => {
    const r = await fetch('https://api.resend.com/emails', { method: 'POST', signal: AbortSignal.timeout(10_000), headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' }, body: JSON.stringify({ from, to: to.split(',').map((s) => s.trim()).filter(Boolean), subject: subject.replace(/\s+/g, ' ').slice(0, 200), text }) });
    if (!r.ok) throw new Error(`Resend answered ${r.status}`);
  };
}

export function mailer(env = process.env): ((mail: string, code: string) => Promise<void>) | undefined {
  const key = env.RESEND_API_KEY, from = env.MAIL_FROM;
  if (!key || !from) return env.NODE_ENV === 'production' ? undefined : async (_, code) => console.log(`code for an account: ${code}`); // while developing nothing is sent
  return async (mail, code) => {
    const min = CODE_LASTS / 60_000, nice = `${code.slice(0, 3)} ${code.slice(3)}`;
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST', signal: AbortSignal.timeout(10_000), headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
      body: JSON.stringify({
        from, to: [mail], subject: `${nice} е твојот код за Пролет`,
        text: `Твојот код за Пролет е ${nice}\n\nВажи ${min} минути. Ако не го побара ти, слободно избриши ја пораката.`,
        html: `<div style="font-family:system-ui,sans-serif;max-width:420px;margin:0 auto;padding:24px;color:#1b2036"><h1 style="font-size:20px;margin:0 0 12px">Пролет, Кочани</h1><p style="margin:0 0 8px">Твојот код е:</p><p style="font-size:34px;font-weight:700;letter-spacing:4px;margin:0 0 16px">${nice}</p><p style="margin:0;color:#5b6180;font-size:14px">Важи ${min} минути. Ако не го побара ти, слободно избриши ја пораката.</p></div>`,
      }),
    });
    if (!r.ok) throw new Error(`Resend answered ${r.status}`); // without the address
  };
}
