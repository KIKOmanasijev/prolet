import { FRAME, RATE } from '../shared/audio.js';

/** Runs on the browser's audio thread. */
export const WORKLET = `
class MicTap extends AudioWorkletProcessor {
  constructor() { super(); this.buf = new Float32Array(${FRAME}); this.n = 0; this.pos = 0; this.last = 0; }
  process([input]) {
    const x = input[0];
    if (x) {
      const step = sampleRate / ${RATE};
      while (this.pos < x.length) {
        const i = Math.floor(this.pos), a = i ? x[i - 1] : this.last;
        this.buf[this.n++] = a + (x[i] - a) * (this.pos - i);
        if (this.n === ${FRAME}) { this.port.postMessage(this.buf.slice()); this.n = 0; }
        this.pos += step;
      }
      this.pos -= x.length;
      this.last = x[x.length - 1];
    }
    return true;
  }
}
class Speaker extends AudioWorkletProcessor {
  constructor() {
    super();
    this.q = new Float32Array(0); this.pos = 0; this.on = false; this.alive = true;
    this.port.onmessage = ({ data }) => {
      if (!data) { this.alive = false; return; }
      const from = Math.floor(this.pos), rest = this.q.subarray(from), q = new Float32Array(rest.length + data.length);
      q.set(rest); q.set(data, rest.length);
      this.pos -= from; this.q = q;
      // Too far behind after a network hiccup: jump closer to now
      if (q.length > ${RATE} * 0.5) this.pos = q.length - ${RATE} * 0.15;
    };
  }
  process(_, [out]) {
    const y = out[0], step = ${RATE} / sampleRate, have = this.q.length - this.pos;
    if (!this.on && have > ${RATE} * 0.11) this.on = true;
    if (this.on) for (let k = 0; k < y.length; k++) {
      const i = Math.floor(this.pos);
      if (i + 1 >= this.q.length) { this.on = false; break; }
      y[k] = this.q[i] + (this.q[i + 1] - this.q[i]) * (this.pos - i);
      this.pos += step;
    }
    return this.alive;
  }
}
registerProcessor('mic-tap', MicTap);
registerProcessor('speaker', Speaker);
`;
