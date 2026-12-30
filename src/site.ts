/** Where the town is. The page on the web is served by it; the app from the stores brings its pages along and asks for it by name. */
interface Shell { isNativePlatform?(): boolean; getPlatform?(): string }
const shell = typeof window === 'undefined' ? undefined : (window as { Capacitor?: Shell }).Capacitor;
/** This page runs in the app. */
export const APP = shell?.isNativePlatform?.() === true;
export const APPLE = APP && shell?.getPlatform?.() === 'ios';
const HOME = 'https://prolet.hristijan.dev';
/** Another town can be tried with VITE_TOWN while building. */
export const SITE = APP ? ((import.meta as { env?: { VITE_TOWN?: string } }).env?.VITE_TOWN || HOME) : typeof location === 'undefined' ? HOME : location.origin;
export const SOCKET = `${SITE.replace(/^http/, 'ws')}/api/ws`;
