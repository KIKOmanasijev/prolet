import { expect, test } from 'vitest';
import packed from '../src/packed/stamp.json' with { type: 'json' };
import { stamp } from '../art/pack.js';

test('the packed pictures belong to the ones in src/art and src/art3d (else run: npm run pack)', () => { expect(packed.from).toBe(stamp()); });
