import { expect, it } from 'vitest';
import { GUITAR, ROD, UMBRELLA } from '../shared/bag.js';
import type { ClientMsg } from '../shared/protocol.js';
import { endOf } from '../src/leave.js';

it('the X ends what one is in the middle of, and nothing else', () => {
  const sent: (ClientMsg | string)[] = [], does = { send: (m: ClientMsg) => { sent.push(m); }, gym: () => { sent.push('gym'); }, oro: () => { sent.push('oro'); }, football: () => { sent.push('football'); } };
  const end = (p: object, table: number | null = null, ball = false) => { sent.length = 0; const e = endOf({ table, ...p } as Parameters<typeof endOf>[0], table, ball, does); e?.run(); return [e?.text, sent[0]]; };
  expect(end({})).toEqual([undefined, undefined]); expect(end({ hand: UMBRELLA })[0]).toBeUndefined(); expect(endOf(undefined, null, false, does)).toBeNull();
  expect(end({}, 0)).toEqual(['Стани', { t: 'stand' }]); expect(end({ hand: GUITAR }, 3)[1]).toEqual({ t: 'stand' }); expect(end({ hand: GUITAR })[1]).toEqual({ t: 'hand', hand: 0 });
  expect(end({ hand: ROD })[1]).toEqual({ t: 'fish', do: 'pull' }); expect(end({ leash: true })[1]).toEqual({ t: 'leash', on: false });
  expect(end({ train: [2, 0] })[1]).toBe('gym'); expect(end({ oro: [0, 0] })[1]).toBe('oro'); expect(end({}, null, true)[1]).toBe('football');
});
