/** The numbers on the start page: GET /api/stats. Metres for the ways, days as 2026-12-30 in Kočani. */
export interface TownStats { here: number; seated: number; since: string; visits: number; today: number; /** the last seven days, today last */ week: number[]; most: number; mostOn: string; walked: number; driven: number; fives: number; rockets: number; drinks: number; /** the drink ordered most, see drinks.ts */ favourite: number | null; /** people can make an account here */ accounts?: boolean }
export type Counted = 'visits' | 'walked' | 'driven' | 'fives' | 'rockets';
