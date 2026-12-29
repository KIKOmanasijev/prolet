import { apart, mates, type Ear } from './hearing.js';

/** One power bank for the whole town. Emil brings it; whoever has it now carries `bank` on their Player. */
export const OWNER = 'Emil';
export const BANK = 'Anker 90W power bank';
const REACH = 2.5; // metres

/** Goes by name, there are no accounts. */
export const isOwner = (p: { name: string }) => p.name.toLowerCase() === OWNER.toLowerCase();
/** `slack`: the server knows a walking person's place a moment late. */
export const inReach = (a: Ear, b: Ear, slack = 0) => mates(a, b) || apart(a, b) <= REACH + slack;
/** Two people hold it at once (on two servers): Emil wins, then the lower id. */
export const keepsBank = (a: { id: string; name: string }, b: { id: string; name: string }) =>
  isOwner(a) !== isOwner(b) ? isOwner(a) : a.id < b.id;
