import type { Signal } from '../shared/protocol.js';

export type LinkState = 'connecting' | 'connected' | 'failed';
interface Link { pc: RTCPeerConnection; s: string; state: LinkState; sender: RTCRtpSender | null; ice: unknown[]; timer?: ReturnType<typeof setTimeout>; tries: number }

/**
 * Voice for one table: a direct WebRTC connection to every other person there.
 * Of each pair, the lower id makes the offer. The microphone is swapped in and
 * out of an already open connection, so muting never needs a new handshake.
 * Many networks forbid direct connections. Until one opens, and whenever it
 * breaks, sound travels through the server instead (see indirect()).
 */
export class Voice {
  private links = new Map<string, Link>();
  private mic: MediaStreamTrack | null = null;
  private n = 0;
  ice: RTCIceServer[] = [];

  constructor(
    private me: () => string,
    private signal: (to: string, data: Signal) => void,
    private onTrack: (id: string, track: MediaStreamTrack | null) => void,
    private onState: () => void = () => {},
    private createPc: (c: RTCConfiguration) => RTCPeerConnection = (c) => new RTCPeerConnection(c),
    private patience = 15_000,
  ) {}

  state(id: string): LinkState { return this.links.get(id)?.state ?? 'connecting'; }

  /** People we cannot reach directly (yet); their voice goes through the server. */
  indirect() { return [...this.links].filter(([, l]) => l.state !== 'connected').map(([id]) => id); }

  /** Connect to exactly these people. */
  sync(ids: string[]) {
    for (const id of [...this.links.keys()]) if (!ids.includes(id)) this.drop(id);
    for (const id of ids) if (!this.links.has(id)) { if (this.me() < id) void this.offer(id, 0); else this.create(id, '', 0); }
  }

  setMic(track: MediaStreamTrack | null) {
    this.mic = track;
    for (const l of this.links.values()) void l.sender?.replaceTrack(track).catch(() => {});
  }

  private drop(id: string) {
    const l = this.links.get(id);
    if (!l) return;
    clearTimeout(l.timer);
    this.links.delete(id);
    l.pc.onicecandidate = l.pc.ontrack = l.pc.onconnectionstatechange = null;
    l.pc.close();
    this.onTrack(id, null);
  }

  private create(id: string, s: string, tries: number): Link {
    this.drop(id);
    const pc = this.createPc({ iceServers: this.ice });
    const l: Link = { pc, s, state: 'connecting', sender: null, ice: [], tries };
    this.links.set(id, l);
    pc.onicecandidate = (e) => { if (e.candidate) this.signal(id, { k: 'ice', s: l.s, c: { candidate: e.candidate.candidate, sdpMid: e.candidate.sdpMid, sdpMLineIndex: e.candidate.sdpMLineIndex } }); };
    pc.ontrack = (e) => this.onTrack(id, e.track);
    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'connected') { l.state = 'connected'; l.tries = 0; clearTimeout(l.timer); this.onState(); }
      if (pc.connectionState === 'disconnected' && l.state === 'connected') { l.state = 'connecting'; this.onState(); }
      if (pc.connectionState === 'failed') this.again(id, l);
    };
    // The side that makes offers restarts first; both at once would only undo each other
    l.timer = setTimeout(() => this.again(id, l), this.me() < id ? this.patience : this.patience * 2);
    this.onState();
    return l;
  }

  /** Start over; the person making offers does the work, the other one asks for it. */
  private again(id: string, l: Link) {
    if (this.links.get(id) !== l) return;
    clearTimeout(l.timer);
    l.state = l.tries >= 3 ? 'failed' : 'connecting';
    this.onState();
    if (l.state === 'failed') return; // this network does not allow it; the server keeps carrying the voice
    const wait = Math.min(1000 * 2 ** l.tries, 15_000);
    l.timer = setTimeout(() => {
      if (this.links.get(id) !== l) return;
      if (this.me() < id) void this.offer(id, l.tries + 1);
      else { this.signal(id, { k: 'retry' }); l.tries++; l.timer = setTimeout(() => this.again(id, l), this.patience); }
    }, wait);
  }

  private async offer(id: string, tries: number) {
    const l = this.create(id, `${Date.now().toString(36)}-${this.n++}`, tries);
    try {
      l.sender = l.pc.addTransceiver('audio', { direction: 'sendrecv' }).sender;
      await l.sender.replaceTrack(this.mic);
      await l.pc.setLocalDescription(await l.pc.createOffer());
      if (this.links.get(id) === l) this.signal(id, { k: 'offer', s: l.s, sdp: l.pc.localDescription!.sdp });
    } catch (e) { if (this.links.get(id) === l) console.warn('voice offer', e); }
  }

  async receive(id: string, d: Signal) {
    try {
      if (d.k === 'retry') { if (this.me() < id && this.links.has(id)) await this.offer(id, this.links.get(id)!.tries + 1); return; }
      if (d.k === 'offer') {
        if (this.me() < id) return;
        const l = this.create(id, d.s, this.links.get(id)?.tries ?? 0);
        await l.pc.setRemoteDescription({ type: 'offer', sdp: d.sdp });
        const tr = l.pc.getTransceivers()[0];
        tr.direction = 'sendrecv';
        l.sender = tr.sender;
        await l.sender.replaceTrack(this.mic);
        await l.pc.setLocalDescription(await l.pc.createAnswer());
        if (this.links.get(id) !== l) return;
        this.signal(id, { k: 'answer', s: l.s, sdp: l.pc.localDescription!.sdp });
        return await this.flush(l);
      }
      const l = this.links.get(id);
      if (!l || l.s !== d.s) return;
      if (d.k === 'answer') { await l.pc.setRemoteDescription({ type: 'answer', sdp: d.sdp }); await this.flush(l); }
      else if (d.k === 'ice') { l.ice.push(d.c); if (l.pc.remoteDescription) await this.flush(l); }
    } catch (e) { console.warn('voice', d.k, e); }
  }

  private async flush(l: Link) {
    for (const c of l.ice.splice(0)) await l.pc.addIceCandidate(c as RTCIceCandidateInit).catch(() => {});
  }
}
