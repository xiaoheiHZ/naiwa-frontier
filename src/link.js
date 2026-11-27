// Two peers exchange WebRTC session descriptions through invitation and reply links.
const prefix = 'nf1.';
function pack(desc) {
  const bytes = new TextEncoder().encode(JSON.stringify(desc));
  return (
    prefix +
    btoa(String.fromCharCode(...bytes))
      .replaceAll('+', '-')
      .replaceAll('/', '_')
      .replaceAll('=', '')
  );
}
export function unpack(input, type) {
  let src = input.trim();
  if (src.includes('#')) src = src.slice(src.indexOf('#') + 1).replace(/^(join|reply)=/, '');
  if (!src.startsWith(prefix) || src.length > 120000) throw Error('请粘贴完整的邀请链接或连接码');
  try {
    const d = JSON.parse(atob(src.slice(prefix.length).replaceAll('-', '+').replaceAll('_', '/')));
    if (d.type !== type || typeof d.sdp !== 'string') throw Error();
    return { type: d.type, sdp: d.sdp };
  } catch {
    throw Error(type === 'offer' ? '需要房主生成的邀请' : '需要对方生成的回执');
  }
}
export class PeerLink {
  constructor(ready, message, closed) {
    this.ready = ready;
    this.message = message;
    this.closed = closed;
    this.pc = new RTCPeerConnection({
      iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun.cloudflare.com:3478' },
      ],
    });
    this.pc.ondatachannel = (e) => this.attach(e.channel);
    this.pc.onconnectionstatechange = () => {
      if (this.pc.connectionState === 'failed') this.fail();
    };
  }
  fail() {
    if (!this.ended) {
      this.close();
      this.closed();
    }
  }
  attach(ch) {
    this.ch = ch;
    ch.onopen = () => {
      if (!this.ended) this.ready();
    };
    ch.onclose = () => this.fail();
    ch.onmessage = (e) => {
      try {
        const m = JSON.parse(e.data);
        if (m && typeof m === 'object') this.message(m);
      } catch {}
    };
  }
  async gather() {
    const p = this.pc;
    if (p.iceGatheringState !== 'complete')
      await new Promise((resolve) => {
        const done = () => {
            clearTimeout(timer);
            p.removeEventListener('icegatheringstatechange', change);
            resolve();
          },
          change = () => {
            if (p.iceGatheringState === 'complete') done();
          };
        const timer = setTimeout(done, 4000);
        p.addEventListener('icegatheringstatechange', change);
      });
    if (this.ended) throw Error('连接已取消');
    return pack(p.localDescription.toJSON());
  }
  async offer() {
    this.attach(this.pc.createDataChannel('naiwa-duel'));
    await this.pc.setLocalDescription(await this.pc.createOffer());
    return this.gather();
  }
  async answer(code) {
    await this.pc.setRemoteDescription(unpack(code, 'offer'));
    await this.pc.setLocalDescription(await this.pc.createAnswer());
    return this.gather();
  }
  async accept(code) {
    await this.pc.setRemoteDescription(unpack(code, 'answer'));
  }
  send(m) {
    if (this.ch?.readyState === 'open') this.ch.send(JSON.stringify(m));
  }
  close() {
    this.ended = true;
    if (this.ch) {
      this.ch.onclose = null;
      this.ch.close();
    }
    this.pc.close();
  }
}
