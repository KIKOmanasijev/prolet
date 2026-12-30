/** What the app from the stores can do beyond a page: buzz, share, the back button, and new versions of the town without a visit to the store. Loaded only there. */
import { App } from '@capacitor/app';
import { CapacitorHttp } from '@capacitor/core';
import { Haptics } from '@capacitor/haptics';
import { Share } from '@capacitor/share';
import { StatusBar } from '@capacitor/status-bar';
import { CapacitorUpdater, type ManifestEntry } from '@capgo/capacitor-updater';
import { APPLE, SITE } from './site.js';

/** Raise it when a page needs something the installed app cannot do; the same number is in vite.config.ts. Older apps then ask for the store. */
export const SHELL = 1;
interface Bundle { build: string; shell: number; files: [name: string, hash: string][] }

export function begin(inTown: () => boolean) {
  void CapacitorUpdater.notifyAppReady().catch(() => {}); // or the version before comes back by itself
  void StatusBar.hide().catch(() => {});
  if (APPLE || !navigator.vibrate) navigator.vibrate = (p) => { const ms = Array.isArray(p) ? p.reduce((a, b) => a + b, 0) : Number(p); if (ms > 0) void Haptics.vibrate({ duration: Math.min(ms, 400) }).catch(() => {}); return true; };
  if (!navigator.share) navigator.share = async (d) => { await Share.share({ title: d?.title, text: d?.text, url: d?.url }).catch(() => {}); };
  void App.addListener('backButton', () => { const box = document.querySelector<HTMLDialogElement>('dialog[open]'); if (box) box.close(); else if (inTown()) dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', key: 'Escape' })); else void App.minimizeApp(); });
}
/** The newest build of the town; null: cannot be asked now. 'store': this app is too old for it. */
export async function newest(): Promise<Bundle | 'store' | null> {
  const r = await CapacitorHttp.get({ url: `${SITE}/app/bundle.json`, headers: { 'cache-control': 'no-cache' }, connectTimeout: 10_000, readTimeout: 10_000 }), b = (typeof r.data === 'string' ? JSON.parse(r.data) : r.data) as Bundle;
  if (r.status !== 200 || typeof b?.build !== 'string' || !Array.isArray(b.files)) return null; return b.shell > SHELL ? 'store' : b;
}
/** Only files that changed are fetched, the rest is copied from what is already here. Gives back how to go there. */
export async function fetched(b: Bundle): Promise<() => Promise<void>> {
  const list = (await CapacitorUpdater.list()).bundles, had = list.find((x) => x.version === b.build && (x.status === 'success' || x.status === 'pending'));
  const manifest: ManifestEntry[] = b.files.map(([file_name, file_hash]) => ({ file_name, file_hash, download_url: `${SITE}/${file_name}` })), next = had ?? (await CapacitorUpdater.download({ version: b.build, url: `${SITE}/app/bundle.json`, manifest }));
  const { bundle } = await CapacitorUpdater.current(); for (const x of list) if (x.id !== next.id && x.id !== bundle.id && x.id !== 'builtin') void CapacitorUpdater.delete({ id: x.id }).catch(() => {});
  return () => CapacitorUpdater.set({ id: next.id });
}
