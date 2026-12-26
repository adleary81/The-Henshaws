// modelload.js
function patchLoader(loader) {
  const orig = loader.load.bind(loader);
  loader.load = (url, onLoad, onProgress, onError) => {
    if (!/\.glb$/.test(url)) return orig(url, onLoad, onProgress, onError);
    if (self.HENSHAWS_GLB) {
      meshopt(loader).then(() => orig(url, onLoad, onProgress, onError), (e) => onError && onError(e));
      return;
    }
    const base = url.slice(0, url.lastIndexOf("/") + 1);
    fetch(url.replace(/\.glb$/, ".json")).then((r) => {
      if (!r.ok) throw new Error(url + " " + r.status);
      return r.json();
    }).then((j) => {
      const s = atob(j.bin);
      delete j.bin;
      const bin = new Uint8Array(s.length + 3 & ~3);
      for (let i = 0; i < s.length; i++) bin[i] = s.charCodeAt(i);
      let js = new TextEncoder().encode(JSON.stringify(j));
      const pad2 = (4 - js.length % 4) % 4;
      if (pad2) {
        const t = new Uint8Array(js.length + pad2).fill(32);
        t.set(js);
        js = t;
      }
      const out = new ArrayBuffer(12 + 8 + js.length + 8 + bin.length), dv = new DataView(out), u = new Uint8Array(out);
      dv.setUint32(0, 1179937895, true);
      dv.setUint32(4, 2, true);
      dv.setUint32(8, out.byteLength, true);
      dv.setUint32(12, js.length, true);
      dv.setUint32(16, 1313821514, true);
      u.set(js, 20);
      const o = 20 + js.length;
      dv.setUint32(o, bin.length, true);
      dv.setUint32(o + 4, 5130562, true);
      u.set(bin, o + 8);
      loader.parse(out, base, onLoad, onError);
    }).catch((e) => {
      console.error(e);
      if (onError) onError(e);
    });
  };
  return loader;
}
var mo = /* @__PURE__ */ new WeakMap();
function meshopt(loader) {
  return mo.get(loader) || (mo.set(loader, import("three/examples/jsm/libs/meshopt_decoder.module.js").then((m) => m.MeshoptDecoder.ready.then(() => loader.setMeshoptDecoder(m.MeshoptDecoder)))), mo.get(loader));
}

// n64.js
var CSS = `
body.n64{--g1:#fff3a8;--g2:#ffd23f;--g3:#c98a12;--g4:#6b4300;--nv1:#22346e;--nv2:#0b1233}
body.n64 #hud .chip,body.n64 #hint,body.n64 .n64panel{font-family:'Russo One','Press Start 2P',sans-serif;letter-spacing:.04em;
  background:linear-gradient(180deg,var(--nv1),var(--nv2));border:2px solid var(--g3);border-radius:7px;
  box-shadow:inset 0 2px 0 #ffffff40,inset 0 -3px 0 #00000080,0 0 0 2px #000a,0 4px 10px #000a;color:#f4f0ff}
body.n64 #hud .chip{font-size:13px;padding:7px 11px;line-height:1.3}
body.n64 #hud .big{font-size:17px}
body.n64 #hud .chip b,body.n64 .goldtxt{background:linear-gradient(180deg,var(--g1) 0%,var(--g2) 45%,var(--g3) 55%,var(--g1) 100%);-webkit-background-clip:text;background-clip:text;color:transparent;
  -webkit-text-stroke:.5px #3a2400;filter:drop-shadow(0 2px 0 #000)}
body.n64 #hud .bar{background:#00000080;border:1px solid var(--g3);border-radius:3px}
body.n64 #hud .bar i{background:linear-gradient(180deg,#9dffcf,#18b46f)}
body.n64 #msg{font-family:'Russo One',sans-serif;font-size:clamp(15px,3.6vw,20px);letter-spacing:.05em;color:var(--g2);
  text-shadow:0 1px 0 var(--g1),0 2px 0 var(--g4),0 3px 0 #000,0 0 14px #000,0 0 4px #000}
body.n64 #msg.hold{font-size:clamp(14px,3.4vw,17px);color:#f4f0ff;text-shadow:0 2px 0 #000;
  background:linear-gradient(180deg,#22346ef2,#0b1233f5);border:4px solid var(--g2);border-radius:10px;
  box-shadow:inset 0 0 0 2px var(--g4),inset 0 3px 0 #ffffff40,0 0 0 3px #000,0 10px 30px #000c}
body.n64 #msg .okBtn,body.n64 #card button,body.n64 .n64btn{font-family:'Russo One',sans-serif;font-size:15px;letter-spacing:.06em;color:#2a1700;
  background:linear-gradient(180deg,var(--g1) 0%,var(--g2) 40%,var(--g3) 100%);border:2px solid var(--g4);border-radius:8px;
  box-shadow:inset 0 2px 0 #fffbe0,inset 0 -3px 0 #8a5600,0 3px 0 #000,0 6px 12px #0009;text-shadow:0 1px 0 #fff6c0}
body.n64 #card button.alt{color:#121a33;background:linear-gradient(180deg,#ffffff,#c9d2e6 45%,#7d89a6);border-color:#3b4560;box-shadow:inset 0 2px 0 #fff,inset 0 -3px 0 #55607a,0 3px 0 #000,0 6px 12px #0009;text-shadow:0 1px 0 #fff}
body.n64 #msg .okBtn:active,body.n64 #card button:active,body.n64 .n64btn:active{transform:translateY(2px);box-shadow:inset 0 2px 0 #fffbe0,inset 0 -2px 0 #8a5600,0 1px 0 #000}
body.n64 #card{background:radial-gradient(ellipse at center,#16224acc,#03050ff0)}
body.n64 #card>*{font-family:'Russo One',sans-serif}
body.n64 #card h2{font-size:clamp(22px,6vw,38px);letter-spacing:.05em;
  background:linear-gradient(180deg,var(--g1) 0%,var(--g2) 45%,var(--g3) 56%,var(--g1) 100%);-webkit-background-clip:text;background-clip:text;color:transparent;
  -webkit-text-stroke:1px #3a2400;filter:drop-shadow(0 3px 0 #000) drop-shadow(0 0 10px #000)}
body.n64 #card p{font-size:clamp(13px,3.2vw,16px);line-height:1.6;color:#eef0ff;text-shadow:0 2px 0 #000;
  background:linear-gradient(180deg,#22346ee0,#0b1233e8);border:3px solid var(--g3);border-radius:10px;padding:14px 16px;box-shadow:inset 0 2px 0 #ffffff30,0 0 0 2px #000}
body.n64 #hint{font-size:clamp(11px,2.8vw,13px);color:#b6ffd9;border-color:#18b46f}
body.n64 .tb{font-family:'Russo One',sans-serif;font-size:20px;color:#fff;text-shadow:0 2px 0 #0008}
body.n64 #btnA{background:radial-gradient(circle at 35% 30%,#7fa8ff,#2a52d8 60%,#16308a);border:3px solid #0c1c55;box-shadow:inset 0 3px 0 #ffffff60,0 4px 0 #0008}
body.n64 #btnB{background:radial-gradient(circle at 35% 30%,#8affb0,#1fae55 60%,#0f6a32);border:3px solid #073a1b;box-shadow:inset 0 3px 0 #ffffff60,0 4px 0 #0008}
body.n64 .tb.on{filter:brightness(1.35)}
/* (user, 25 Dec phone test) less clutter: smaller see-through controls tucked into the corners */
body.n64 #joy{width:112px;height:112px;left:calc(12px + env(safe-area-inset-left));bottom:calc(12px + env(safe-area-inset-bottom));opacity:.55}
body.n64 #knob{left:31px;top:31px;width:44px;height:44px}
body.n64 #joy:active{opacity:.85}
body.n64 .tb{opacity:.6;bottom:calc(14px + env(safe-area-inset-bottom))}
body.n64 .tb.on{opacity:.95}
body.n64 #btnA{width:68px;height:68px;right:calc(12px + env(safe-area-inset-right))}
#btnB{display:none!important}
body.n64 #btnB{width:52px;height:52px;right:calc(90px + env(safe-area-inset-right));bottom:calc(10px + env(safe-area-inset-bottom))}
body.n64 #hud .chip{font-size:12px;padding:5px 9px}
body.n64 #hud .big{font-size:15px}
#hint{display:none!important}
body.n64 #joy{background:radial-gradient(circle,#3a3f4a,#16181e);border:3px solid #5a606c;box-shadow:inset 0 4px 10px #000,0 3px 0 #0008}
body.n64 #knob{background:radial-gradient(circle at 40% 35%,#d9dde6,#8a90a0);border:3px solid #4a4f5c}
body.n64 #back{display:none!important}
body.n64 #viewBtn{font-family:'Russo One',sans-serif!important;font-size:12px!important;letter-spacing:.05em;color:#eef0ff!important;background:linear-gradient(180deg,#2c4290,#111a44)!important;border:2px solid #c98a12!important;border-radius:8px!important;box-shadow:inset 0 2px 0 #ffffff40,0 3px 0 #000;text-shadow:0 2px 0 #000}
#watchBtn64{display:none;position:fixed;top:calc(8px + env(safe-area-inset-top));right:calc(10px + env(safe-area-inset-right));z-index:8;width:58px;height:50px;padding:0;cursor:pointer;
  border-radius:9px;border:2px solid #000;background:linear-gradient(180deg,#3c3f46,#17191d);box-shadow:inset 0 2px 0 #ffffff30,0 3px 0 #000,0 0 0 2px #c98a12}
#watchBtn64 i{position:absolute;left:7px;right:7px;top:9px;bottom:9px;border-radius:4px;background:linear-gradient(180deg,#b9c7a0,#8fa074);box-shadow:inset 0 2px 3px #0007;
  font:700 13px/32px 'Share Tech Mono',monospace;color:#1d2414;font-style:normal;text-align:center;letter-spacing:.02em}
body.n64.watchable #watchBtn64{display:block}
/* (user, 25 Dec) the pause button is the N64 Start button: small, round, red, with an S */
#watchBtn64{width:46px!important;height:46px!important;border-radius:50%!important;background:radial-gradient(circle at 35% 30%,#ff8a7a,#d8262a 60%,#7a0e12)!important;border:3px solid #4a0608!important;box-shadow:inset 0 3px 0 #ffffff55,0 4px 0 #0009!important;top:calc(10px + env(safe-area-inset-top))!important}
#watchBtn64 i{all:unset;position:absolute;inset:0;display:grid;place-items:center;font:20px 'Russo One',sans-serif;color:#fff;text-shadow:0 2px 0 #0008}
#watchBtn64 u{position:absolute;left:50%;top:100%;transform:translateX(-50%);margin-top:3px;text-decoration:none;font:8px 'Russo One',sans-serif;letter-spacing:.12em;color:#ffd9d4;text-shadow:0 1px 0 #000}
#watch64{position:fixed;inset:0;z-index:40;display:none;place-items:center;background:radial-gradient(ellipse at center,#0b1233c0,#000000e8);touch-action:none}
#watch64.show{display:flex;align-items:center;justify-content:center}
#watch64 .w{position:relative;display:flex;flex-direction:column;align-items:center;height:min(94vh,560px);max-width:96vw}
#watch64 .strap{width:min(52vw,190px,30vh);flex:1;background:repeating-linear-gradient(180deg,#1b1c20 0 16px,#232429 16px 18px);border-left:3px solid #0b0b0d;border-right:3px solid #0b0b0d;box-shadow:inset 6px 0 8px #0008,inset -6px 0 8px #0008}
#watch64 .strap.t{border-radius:14px 14px 0 0}#watch64 .strap.b{border-radius:0 0 14px 14px}
#watch64 .case{position:relative;width:min(88vw,330px,58vh);aspect-ratio:1/0.92;border-radius:26%/30%;
  background:linear-gradient(160deg,#4a4d55,#1a1c21 55%,#0c0d10);border:3px solid #000;box-shadow:inset 0 3px 0 #ffffff30,inset 0 -6px 10px #0009,0 12px 30px #000;
  display:flex;flex-direction:column;align-items:center;justify-content:center;padding:4% 9%}
#watch64 .brand{font:700 clamp(10px,2.6vh,14px) 'Russo One',sans-serif;letter-spacing:.22em;color:#e9c45a;margin-bottom:2%}
#watch64 .small{display:flex;justify-content:space-between;width:100%;font:clamp(6px,1.5vh,9px) 'Russo One',sans-serif;letter-spacing:.12em;color:#c8ccd6;margin:1% 0}
#watch64 .lcd{width:100%;flex:1;max-height:68%;border-radius:8px;background:linear-gradient(180deg,#c3d0a8,#93a479);border:3px solid #0d0e10;
  box-shadow:inset 0 4px 8px #0008,inset 0 0 0 2px #6d7a58;padding:5% 7%;color:#1a2111;font-family:'Share Tech Mono',monospace;display:flex;flex-direction:column;justify-content:space-between}
#watch64 .row1{display:flex;justify-content:space-between;font-size:clamp(10px,2.6vh,15px);font-weight:700}
#watch64 .time{font-size:clamp(20px,6.5vh,46px);font-weight:700;text-align:center;line-height:1;letter-spacing:.04em}
#watch64 .menu{display:flex;flex-direction:column;gap:1px}
#watch64 .menu button{all:unset;cursor:pointer;font:700 clamp(11px,2.9vh,17px) 'Share Tech Mono',monospace;color:#1a2111;padding:1px 4px;border-radius:3px}
#watch64 .menu button.sel{background:#1a2111;color:#b9c7a0}
#watch64 .menu button.sel::before{content:'\\25b6\\fe0e '}
#watch64 .menu button:not(.sel)::before{content:'\\00a0\\00a0'}
#watch64 .pb{position:absolute;width:9px;height:26px;background:linear-gradient(90deg,#8a8d96,#3a3d44);border:2px solid #000;border-radius:3px}
#watch64{gap:min(3vw,28px)}
#watch64 .mis{order:-1;max-width:min(42vw,380px);max-height:80vh;overflow:auto;padding:14px 16px;font:clamp(10px,2.4vh,14px)/1.55 'Russo One',sans-serif;color:#eef0ff;letter-spacing:.03em;background:linear-gradient(180deg,#22357a,#0d1438);border:3px solid #c98a12;border-radius:10px;box-shadow:inset 0 2px 0 #ffffff30,0 4px 0 #000a;text-shadow:0 2px 0 #000}
#watch64 .mis h4{margin:0 0 6px;font-size:1.15em;letter-spacing:.12em;color:#ffd23f}
#watch64 .mis p{margin:0 0 8px}
#watch64 .mis .pg{color:#ffd23f}
#watch64 .mis .tp{color:#b6ffd9}
#watch64 .mis .ctl b{display:inline-block;min-width:1.6em;padding:0 5px;margin-right:4px;border-radius:4px;background:#000a;border:1px solid #c98a12;color:#ffd23f;text-align:center}
@media (orientation:portrait){#watch64{flex-direction:column}#watch64 .mis{max-width:86vw}}
#watch64 .tip{position:absolute;bottom:-1.6em;left:0;right:0;text-align:center;font:clamp(8px,1.6vh,10px) 'Russo One',sans-serif;color:#c8ccd6;letter-spacing:.1em;white-space:nowrap}
/* ===== (user, 25 Dec 09:18) SNOWY HENSHAW STREET + COLD BLUE NEON replaces the gold everywhere ===== */
body.n64{--nc:#5ef0ff;--nc2:#00d0ff;--np:#ff3fa4;--ny:#ffe14a;--glass:linear-gradient(180deg,#0b1830e6,#050b18f0)}
body.n64 #hud .chip,body.n64 .n64panel{font-family:'Russo One',sans-serif;background:#050b18c8;border:1.5px solid #5ef0ffaa;border-radius:8px;box-shadow:0 0 8px #00d0ff66,inset 0 0 8px #00d0ff22;color:#e8f6ff;backdrop-filter:blur(3px)}
body.n64 #hud .chip b,body.n64 .goldtxt{background:none;-webkit-background-clip:initial;background-clip:initial;color:var(--ny);-webkit-text-stroke:0;filter:none;text-shadow:0 0 6px #ffe14a88}
body.n64 #msg{font-family:'Russo One',sans-serif;color:#e6fbff;text-shadow:0 0 6px #00d0ff,0 0 16px #0090ff,0 2px 0 #000}
body.n64 #msg.banner{font-size:clamp(11px,2.6vw,14px);letter-spacing:.04em;line-height:1.6;max-width:min(70vw,560px);background:#050b18b0;border:1px solid #5ef0ff66;border-radius:8px;padding:6px 12px;text-shadow:0 0 6px #00d0ff,0 1px 0 #000}
body.n64 #msg.hold{color:#e8f6ff;text-shadow:0 1px 0 #000;background:var(--glass);border:2px solid var(--nc);box-shadow:0 0 14px #00d0ff88,inset 0 0 14px #00d0ff33,0 10px 30px #000c}
body.n64 #msg .okBtn,body.n64 #card button,body.n64 .n64btn{font-family:'Russo One',sans-serif;color:#e6fbff;background:#050b18d0;border:2px solid var(--nc);border-radius:8px;box-shadow:0 0 10px #00d0ff88,inset 0 0 10px #00d0ff33;text-shadow:0 0 6px #00d0ff}
body.n64 #card button.alt{color:#ffe0f2;background:#0b0616d0;border-color:var(--np);box-shadow:0 0 10px #ff3fa488,inset 0 0 10px #ff3fa433;text-shadow:0 0 6px #ff3fa4}
body.n64 #card{background:radial-gradient(ellipse at center,#06122acc,#01030af2)}
body.n64 #card h2{background:none;-webkit-background-clip:initial;background-clip:initial;color:#e6fbff;-webkit-text-stroke:0;filter:none;font-family:'Monoton','Russo One',sans-serif;font-weight:400;letter-spacing:.06em;text-shadow:0 0 5px #5ef0ff,0 0 16px #00d0ff,0 0 36px #0090ff}
body.n64 #card p{color:#e8f6ff;background:var(--glass);border:1.5px solid #5ef0ff99;box-shadow:0 0 10px #00d0ff44}
body.n64 #btnA{background:radial-gradient(circle at 35% 30%,#9ff6ff,#1aa8d8 60%,#0a4a7a);border:3px solid #062a44;box-shadow:0 0 12px #00d0ff88,inset 0 3px 0 #ffffff60}
body.n64 #viewBtn{background:#050b18c8!important;border:1.5px solid #5ef0ffaa!important;box-shadow:0 0 8px #00d0ff66!important;color:#e8f6ff!important}
/* the pause screen: a battered 2005 mobile (our own design, no brand) on a snowy blue neon backdrop */
#watch64{background:radial-gradient(ellipse at 50% 40%,#0a1a38d8,#01030af4);gap:min(4vw,34px)}
#watch64::before{content:'';position:absolute;inset:0;pointer-events:none;opacity:.7;background-image:radial-gradient(2px 2px at 20px 30px,#fff,transparent),radial-gradient(1.5px 1.5px at 90px 120px,#fff,transparent),radial-gradient(2.5px 2.5px at 160px 60px,#fffc,transparent),radial-gradient(1.5px 1.5px at 230px 170px,#fff,transparent),radial-gradient(2px 2px at 300px 90px,#fffa,transparent);background-size:320px 220px;animation:snow64 9s linear infinite}
@keyframes snow64{from{background-position:0 0}to{background-position:-60px 220px}}
#watch64 .w{height:auto;filter:drop-shadow(0 14px 26px #000)}
#watch64 .ph{position:relative;width:min(44vh,240px);aspect-ratio:0.56;border-radius:40px 40px 32px 32px;background:linear-gradient(160deg,#545862,#1d2026 58%,#2c2f36);border:3px solid #111317;box-shadow:inset 0 2px 0 #ffffff26,inset 0 -6px 12px #0008,0 0 0 2px #5ef0ff55,0 0 24px #00d0ff55;display:flex;flex-direction:column;align-items:center;padding:9% 9% 0}
#watch64 .spk{width:26%;height:5px;border-radius:3px;background:#0b0c0f;margin-bottom:7%;box-shadow:0 1px 0 #ffffff18}
#watch64 .lcd{width:100%;height:48%;border-radius:7px;background:linear-gradient(180deg,#a8c492,#8eac7c);box-shadow:inset 0 0 0 3px #26341f,inset 0 0 18px #4a6a3a;padding:7px 9px;color:#1b2815;font-family:'VT323','Share Tech Mono',monospace;display:flex;flex-direction:column;justify-content:flex-start;overflow:hidden;position:relative}
#watch64 .lcd::after{content:'';position:absolute;right:12%;top:8%;width:2px;height:60%;background:linear-gradient(#ffffff70,#fff0);transform:rotate(24deg)}
#watch64 .row1{display:flex;justify-content:space-between;font:clamp(13px,3vh,17px) 'VT323',monospace;border-bottom:1px solid #1b2815;padding-bottom:1px;margin-bottom:3px}
#watch64 .time{font:clamp(13px,3vh,17px) 'VT323',monospace;text-align:center}
#watch64 .menu{display:flex;flex-direction:column;gap:0}
#watch64 .menu button{all:unset;cursor:pointer;white-space:nowrap;font:clamp(18px,4.8vh,25px)/1.08 'VT323',monospace;color:#1b2815;padding:1px 4px;border-radius:2px}
#watch64 .menu button.sel{background:#1b2815;color:#a8c492}
#watch64 .menu button.sel::before,#watch64 .menu button:not(.sel)::before{content:''}
#watch64 .keys{width:100%;display:grid;grid-template-columns:repeat(3,1fr);gap:7%;margin-top:9%}
#watch64 .keys i{height:min(4.6vh,26px);border-radius:12px;background:linear-gradient(#3e424a,#21242a);border:1px solid #0c0d10;font:clamp(8px,1.8vh,11px) 'Russo One',sans-serif;font-style:normal;color:#9aa6b0;display:flex;align-items:center;justify-content:center;box-shadow:inset 0 1px 0 #ffffff22}
#watch64 .sticker{position:absolute;right:-8px;top:4%;font:clamp(8px,1.7vh,11px) 'Russo One',sans-serif;color:#111;background:#ff3fa4;padding:2px 6px;transform:rotate(-12deg);box-shadow:0 2px 3px #0007}
#watch64 .tip{position:static;margin-top:10px;font:clamp(8px,1.6vh,10px) 'Russo One',sans-serif;color:#9fd8ff;letter-spacing:.1em;text-align:center;text-shadow:0 0 6px #00d0ff}
#watch64 .mis{background:var(--glass);border:1.5px solid #5ef0ffaa;border-radius:10px;box-shadow:0 0 14px #00d0ff55,inset 0 0 12px #00d0ff22;color:#eef6ff;font:clamp(11px,2.7vh,15px)/1.55 'Russo One',sans-serif;text-shadow:0 1px 0 #000}
#watch64 .mis h4{font-family:'Russo One',sans-serif;color:#e6fbff;text-shadow:0 0 6px #00d0ff,0 0 14px #0090ff}
#watch64 .mis p{font-family:'Tilt Neon','Russo One',sans-serif;font-size:1.08em}
#watch64 .mis .pg{color:var(--ny)}
#watch64 .mis .tp{color:#ffc2e2}
#watch64 .mis .ctl b{background:#050b18;border:1px solid #5ef0ff99;color:#e6fbff;box-shadow:0 0 5px #00d0ff55}
/* hero / difficulty / level cards and the title page (index.html only) */
#hero64{background:radial-gradient(ellipse at 50% 35%,#0d2246 0%,#061228 55%,#01030a 100%)!important}
#hero64 .h64t{background:none!important;-webkit-background-clip:initial!important;background-clip:initial!important;color:#e6fbff!important;-webkit-text-stroke:0!important;filter:none!important;font-family:'Monoton','Russo One',sans-serif;font-weight:400;text-shadow:0 0 5px #5ef0ff,0 0 16px #00d0ff,0 0 36px #0090ff}
#hero64 .h64sub{color:#ffe0f2;text-shadow:0 0 6px #ff3fa4,0 0 14px #ff3fa4;font-family:'Tilt Neon','Russo One',sans-serif}
#hero64 .h64mis{font-family:'Tilt Neon','Russo One',sans-serif;font-size:clamp(13px,3vw,16px)}
.h64face{border-color:#5ef0ff!important;box-shadow:0 0 14px #00d0ff88!important}
#hero64 .h64c{background:#050b18d0!important;border:2px solid #5ef0ff66!important}
#hero64 .h64c i{color:var(--ny)}
#hero64 .h64c.sel,#hero64 .h64c:hover{border-color:#5ef0ff!important;box-shadow:0 0 18px #00d0ffaa!important}
/* (user, 25 Dec 14:28) phone held upright: mission card on top, smaller phone under it, nothing cut off */
@media (orientation:portrait){#watch64{justify-content:flex-start!important;gap:10px;padding:calc(10px + env(safe-area-inset-top)) 0 calc(8px + env(safe-area-inset-bottom));overflow:auto}
#watch64 .mis{max-width:92vw;width:92vw;max-height:34vh;font-size:clamp(12px,3.5vw,15px);box-sizing:border-box}
#testWin{top:calc(54px + env(safe-area-inset-top))!important;left:auto!important;right:10px;transform:none!important}
#watch64 .ph{width:min(31vh,210px)}#watch64 .menu button{font-size:clamp(17px,3.6vh,23px)}}
`;
var ready = false;
function n64(on) {
  if (!ready) {
    ready = true;
    const l = document.createElement("link");
    l.rel = "stylesheet";
    l.href = "https://fonts.googleapis.com/css2?family=Russo+One&family=Share+Tech+Mono&family=Monoton&family=Tilt+Neon&family=VT323&display=swap";
    document.head.appendChild(l);
    const s = document.createElement("style");
    s.textContent = CSS;
    document.head.appendChild(s);
  }
  document.body.classList.toggle("n64", !!on);
}
var watch = { open: false };
var W = null;
var btn = null;
var items = [];
var sel = 0;
var acts = null;
var tick = 0;
var pad = (n) => String(n).padStart(2, "0");
function clockText() {
  const s = acts && acts.clock ? acts.clock() : null;
  if (typeof s === "string") return s;
  if (s == null || !isFinite(s)) return "PAUSE";
  const t = Math.max(0, Math.floor(s)) % 86400;
  return pad(Math.floor(t / 3600)) + ":" + pad(Math.floor(t / 60) % 60);
}
function render() {
  if (!W) return;
  const m = W.querySelector(".menu");
  m.innerHTML = "";
  items.forEach(([label], i) => {
    const b = document.createElement("button");
    b.textContent = label;
    if (i === sel) b.className = "sel";
    b.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      e.stopPropagation();
      sel = i;
      choose();
    });
    m.appendChild(b);
  });
  {
    const ms = W.querySelector(".mis"), mt = acts && acts.mission ? acts.mission() : "";
    ms.innerHTML = mt || "";
    ms.style.display = mt ? "" : "none";
  }
  W.querySelector(".time").textContent = clockText();
  W.querySelector(".wlv").textContent = acts && acts.label ? acts.label() : "";
}
function choose() {
  const it = items[sel];
  if (!it) return;
  if (it[2] !== false) closeWatch();
  it[1]();
}
function openWatch() {
  if (!acts || watch.open || !document.body.classList.contains("watchable")) return;
  n64(document.body.classList.contains("n64"));
  watch.open = true;
  sel = 0;
  items = acts.items();
  render();
  W.classList.add("show");
  clearInterval(tick);
  tick = setInterval(() => {
    const t = W.querySelector(".time");
    if (t) t.textContent = clockText();
  }, 500);
  if (acts.onOpen) acts.onOpen();
}
function closeWatch() {
  if (!watch.open) return;
  watch.open = false;
  W.classList.remove("show");
  clearInterval(tick);
  if (acts && acts.onClose) acts.onClose();
}
function setWatchable(on) {
  document.body.classList.toggle("watchable", !!on);
  if (!on) closeWatch();
}
function setupWatch(actions) {
  acts = actions;
  if (W) return;
  n64(document.body.classList.contains("n64"));
  btn = document.createElement("button");
  btn.id = "watchBtn64";
  btn.title = "Pause (Esc / P)";
  btn.innerHTML = "<i>S</i><u>START</u>";
  btn.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    e.stopPropagation();
    openWatch();
  });
  document.body.appendChild(btn);
  W = document.createElement("div");
  W.id = "watch64";
  W.innerHTML = `<div class="w"><div class="ph"><div class="spk"></div>
    <div class="lcd"><div class="row1"><span>\u258C\u258C\u258C</span><span class="time">PAUSE</span><span class="wlv"></span></div><div class="menu"></div></div>
    <div class="keys"><i>MENU</i><i>\u25B2</i><i>BACK</i><i>1</i><i>2</i><i>3</i><i>4</i><i>5</i><i>6</i></div><div class="sticker">ROCK NIGHT</div></div>
    <div class="tip">TAP A LINE \xB7 S OR ESC TO CARRY ON</div></div><div class="mis"></div>`;
  W.addEventListener("pointerdown", (e) => {
    if (e.target === W) {
      e.preventDefault();
      closeWatch();
    }
  });
  document.body.appendChild(W);
  addEventListener("keydown", (e) => {
    if (!watch.open) {
      if ((e.code === "Escape" || e.code === "KeyP") && document.body.classList.contains("watchable") && !e.repeat) {
        e.preventDefault();
        e.stopImmediatePropagation();
        openWatch();
      }
      return;
    }
    e.preventDefault();
    e.stopImmediatePropagation();
    if (e.repeat) return;
    if (e.code === "ArrowUp" || e.code === "KeyW") {
      sel = (sel + items.length - 1) % items.length;
      render();
    } else if (e.code === "ArrowDown" || e.code === "KeyS") {
      sel = (sel + 1) % items.length;
      render();
    } else if (e.code === "Space" || e.code === "Enter" || e.code === "KeyE") choose();
    else if (e.code === "Escape" || e.code === "KeyP") closeWatch();
  }, true);
}

// game.src.js
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { GLTFExporter } from "three/examples/jsm/exporters/GLTFExporter.js";
import * as SkeletonUtils from "three/examples/jsm/utils/SkeletonUtils.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
{
  let fit = function() {
    const vv = window.visualViewport, aw = Math.max(1, Math.round(vv ? vv.width : innerWidth)), ah = Math.max(1, Math.round(vv ? vv.height : innerHeight)), asp = aw / ah;
    W2 = Math.max(320, Math.round(200 * asp));
    H = Math.max(200, Math.round(W2 / asp));
    VH = H;
    if (cv.width !== W2 || cv.height !== H) {
      cv.width = W2;
      cv.height = H;
      cx.imageSmoothingEnabled = false;
    }
    const k = aw / W2;
    cv.style.width = aw + "px";
    cv.style.height = ah + "px";
    document.documentElement.style.setProperty("--hud", "0px");
    if (window.__hdResize) window.__hdResize(aw, VH * k);
  }, tex = function(fn) {
    const a = new Uint32Array(T * T);
    for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) a[y * T + x] = fn(x, y);
    return a;
  }, canvasTex = function(draw2) {
    const c = document.createElement("canvas");
    c.width = T;
    c.height = T;
    const g = c.getContext("2d");
    g.imageSmoothingEnabled = false;
    draw2(g);
    return new Uint32Array(g.getImageData(0, 0, T, T).data.buffer.slice(0));
  }, stairTex = function(up) {
    const glow = up ? "#ffd23f" : "#39ffb6";
    return canvasTex((g) => {
      g.fillStyle = "#0a0810";
      g.fillRect(0, 0, T, T);
      g.fillStyle = glow;
      g.fillRect(0, 0, 2, T);
      g.fillRect(T - 2, 0, 2, T);
      g.fillRect(0, 0, T, 2);
      for (let i = 0; i < 6; i++) {
        const y = up ? 30 - i * 4 : 12 + i * 3, w = 24 - i * 3, x = 16 - w / 2;
        g.fillStyle = i % 2 ? "#4a4458" : "#5a5468";
        g.fillRect(x, y - 3, w, 3);
        g.fillStyle = glow;
        g.fillRect(x, up ? y - 3 : y - 1, w, 1);
      }
      g.fillStyle = glow;
      g.beginPath();
      if (up) {
        g.moveTo(16, 3);
        g.lineTo(25, 11);
        g.lineTo(7, 11);
      } else {
        g.moveTo(16, 11);
        g.lineTo(25, 3);
        g.lineTo(7, 3);
      }
      g.fill();
      g.fillStyle = "#000";
      g.fillRect(15, up ? 8 : 4, 2, 3);
    });
  }, grid = function(w, h) {
    return Array.from({ length: h }, () => Array(w).fill("#"));
  }, carve = function(g, x0, y0, w, h, ch = ".", wall) {
    for (let y = y0 - 1; y <= y0 + h; y++) for (let x = x0 - 1; x <= x0 + w; x++) {
      const inside = x >= x0 && x < x0 + w && y >= y0 && y < y0 + h;
      if (inside) g[y][x] = ch;
      else if (wall && g[y][x] === "#") g[y][x] = wall;
    }
  }, set = function(g, x, y, ch) {
    g[y][x] = ch;
  }, buildTrails = function() {
    FLOORS.forEach((F) => {
      const h = F.g.length, w = F.g[0].length;
      F.trail = Array.from({ length: h }, () => Array(w).fill(null));
      for (const kind of ["U", "N"]) {
        const dist = Array.from({ length: h }, () => Array(w).fill(99)), q = [];
        F.g.forEach((r, y) => r.forEach((c, x) => {
          if (c === kind) {
            dist[y][x] = 0;
            q.push([x, y]);
          }
        }));
        while (q.length) {
          const [x, y] = q.shift();
          for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const nx = x + dx, ny = y + dy, t = F.g[ny] && F.g[ny][nx];
            if (t && !SOLID(t) && dist[ny][nx] > dist[y][x] + 1) {
              dist[ny][nx] = dist[y][x] + 1;
              q.push([nx, ny]);
            }
          }
        }
        F.g.forEach((r, y) => r.forEach((c, x) => {
          const d = dist[y][x];
          if (d > 0 && d <= 5 && (!F.trail[y][x] || F.trail[y][x].d > d)) {
            for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (dist[y + dy] && dist[y + dy][x + dx] === d - 1) {
              F.trail[y][x] = { kind, d, dx, dy };
              break;
            }
          }
        }));
      }
    });
  }, zone = function(f, x, y) {
    const tx = Math.floor(x), ty = Math.floor(y);
    if (f === 0) {
      if (tx >= 2 && tx <= 10 && ty >= 2 && ty <= 7) return "METAL FLOOR";
      if (tx >= 11 && ty <= 8) return "THE GARDEN";
      if (ty >= 13) return "ENTRANCE";
      return "CLOAKROOM";
    }
    if (f === 1) {
      if (tx <= 8 && ty <= 6) return "SYNTH FLOOR";
      if (tx >= 9 && ty <= 6) return "THE TERRACE";
      return "STAIRS";
    }
    if (tx >= 14 && ty <= 6) return "ROOF TERRACE";
    return ty <= 6 ? "TRAD GOTH LOFT" : "STAIRS";
  }, sprite = function(w, h, draw2) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const g = c.getContext("2d");
    draw2(g);
    const d = g.getImageData(0, 0, w, h).data;
    return { w, h, px: new Uint32Array(d.buffer.slice(0)), cnv: c };
  }, person = function(o) {
    return Object.assign(personSprite(o), { o });
  }, personSprite = function(o) {
    return sprite(32, 64, (g) => {
      const s = o.skin || "#f1dccf";
      R(g, o.legs || "#151518", 11, 40, 4, 16);
      R(g, o.legs || "#151518", 17, 40, 4, 16);
      if (o.fish) for (let y = 40; y < 56; y += 2) {
        R(g, "#ffffff22", 11, y, 4, 1);
        R(g, "#ffffff22", 17, y, 4, 1);
      }
      R(g, o.boots || "#0b0b0c", 9, 54, 7, 10);
      R(g, o.boots || "#0b0b0c", 16, 54, 7, 10);
      if (o.fluffy) {
        R(g, o.fluffy, 8, 48, 8, 14);
        R(g, o.fluffy, 16, 48, 8, 14);
      }
      if (o.skirt) {
        g.fillStyle = o.skirt;
        g.beginPath();
        g.moveTo(10, 34);
        g.lineTo(22, 34);
        g.lineTo(26, 46);
        g.lineTo(6, 46);
        g.fill();
      } else R(g, o.bottom || "#151518", 10, 34, 12, 8);
      R(g, o.top || "#121214", 9, 19, 14, 16);
      if (o.corset) {
        R(g, o.corset, 10, 24, 12, 10);
        for (let y = 25; y < 34; y += 2) R(g, "#00000088", 15, y, 2, 1);
      }
      if (o.coat) {
        R(g, o.coat, 7, 19, 4, 28);
        R(g, o.coat, 21, 19, 4, 28);
      }
      R(g, o.top || "#121214", 6, 20, 3, 13);
      R(g, o.top || "#121214", 23, 20, 3, 13);
      R(g, s, 6, 32, 3, 3);
      R(g, s, 23, 32, 3, 3);
      if (o.shirt) R(g, o.shirt, 13, 19, 6, 3);
      R(g, s, 11, 7, 10, 11);
      R(g, s, 14, 17, 4, 2);
      R(g, "#000", 13, 11, 2, 2);
      R(g, "#000", 17, 11, 2, 2);
      R(g, o.lips || "#5a0f24", 14, 15, 4, 1);
      const hr = o.hair || "#0c0c0e";
      if (o.hairStyle === "long") {
        R(g, hr, 9, 3, 14, 6);
        R(g, hr, 8, 6, 3, 20);
        R(g, hr, 21, 6, 3, 20);
      }
      if (o.hairStyle === "bob") {
        R(g, hr, 9, 3, 14, 6);
        R(g, hr, 9, 6, 3, 9);
        R(g, hr, 20, 6, 3, 9);
        R(g, hr, 11, 6, 10, 2);
      }
      if (o.hairStyle === "back") {
        g.fillStyle = hr;
        g.beginPath();
        g.arc(16, 7, 11, 0, 7);
        g.fill();
        R(g, s, 11, 8, 10, 10);
        R(g, "#000", 13, 11, 2, 2);
        R(g, "#000", 17, 11, 2, 2);
        R(g, o.lips || "#5a0f24", 14, 15, 4, 1);
      }
      if (o.hairStyle === "falls") {
        R(g, "#0c0c0e", 10, 3, 12, 5);
        for (let i = 0; i < 6; i++) {
          R(g, o.falls, 7 + i % 2 * 1, 6 + i, 3, 22 - i);
          R(g, o.falls, 22 - i % 2, 6 + i, 3, 22 - i);
        }
        R(g, "#2a2a2a", 10, 2, 12, 3);
      }
      if (o.hairStyle === "spiky") {
        for (let i = 0; i < 5; i++) R(g, hr, 10 + i * 2.5, 1 + i % 2 * 2, 2, 7);
        R(g, hr, 10, 5, 12, 3);
      }
      if (o.hairStyle === "curly") {
        for (let i = 0; i < 12; i++) {
          g.fillStyle = hr;
          g.beginPath();
          g.arc(10 + i % 6 * 2.4, 4 + Math.floor(i / 6) * 3, 2.6, 0, 7);
          g.fill();
        }
      }
      if (o.goggles) {
        R(g, "#222", 10, 4, 12, 3);
        R(g, o.goggles, 11, 4, 4, 3);
        R(g, o.goggles, 17, 4, 4, 3);
      }
      if (o.badge) {
        R(g, "#ffd23f", 18, 23, 3, 3);
      }
      if (o.tee) {
        R(g, o.tee, 12, 23, 8, 6);
      }
      if (o.hat) {
        R(g, "#0a0a0a", 7, 3, 18, 2);
        R(g, "#0a0a0a", 11, -1, 10, 5);
      }
    });
  }, dealQuestions = function() {
    const diff = (() => {
      try {
        return localStorage.getItem("henshaws_diff");
      } catch (_) {
        return null;
      }
    })();
    const mix = (a) => {
      a = a.slice();
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    };
    const bank = mix(QB[diff] || QB.medium);
    qBank = bank;
    qNext = 0;
    Object.keys(GIRLS).forEach((id) => giveQuestion(id));
  }, giveQuestion = function(id) {
    const g = GIRLS[id], up = (t) => g.shout ? t.toUpperCase() : t;
    const mix = (a2) => {
      a2 = a2.slice();
      for (let i = a2.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a2[i], a2[j]] = [a2[j], a2[i]];
      }
      return a2;
    };
    let [q, a] = qBank[qNext++ % qBank.length];
    if (g.open && up(q) === g.open) [q, a] = qBank[qNext++ % qBank.length];
    g.open = up(q);
    g.opts = mix(a).map(([t, r, c]) => [up(t), up(c ? r + " Clue: " + g.clue : r), c]);
  }, reset = function() {
    P = { f: 0, x: 8, y: 14.4, a: -Math.PI / 2 };
    conf = 70;
    cash = 30;
    numbers = [];
    tried = {};
    mins = 22 * 60;
    tLeft = T_START;
    bonusT = 0;
    floorPass = [false, false, false];
    hadBeer = false;
    bumbled = false;
    serveX = serveTo = 5.5;
    serveWait = 0;
    talk = null;
    msg = "";
    face = "n";
    ENTS.forEach((e) => e.gone = false);
    dealQuestions();
    lives = EGG_D.lives || 0;
    snubbed = false;
    PALS.forEach((p) => p.hide = p.who === who);
    star = STARSPOTS[0];
    gotStar = false;
    const hints = { adz: "Dude, let\u2019s get some beers in. Get a bit of confidence up to speak to these chicks. This is a tough crowd. The barman keeps moving, so stand where he\u2019s serving.", nathan: "The Midnight Mass\u2019s on the top floor. The Loft. Don\u2019t ask me how I know.", adam: "Glowing can, behind the Loft bar. Follow the radar. Go!" };
    PALS.forEach((p) => {
      if (!p.music) p.music = p.line;
      p.line = hints[p.who] + " " + p.music;
    });
    if (typeof GL3D !== "undefined") GL3D.setStar(star);
  }, say = function(s, t = 180) {
    if (s && s.length > 75 && t >= 150) {
      banner(s);
      return;
    }
    msg = s;
    msgT = t;
  }, subNext = function() {
    const el = domEl("sub");
    clearTimeout(subT);
    const it = subQ.shift();
    if (!it) {
      subOn = false;
      el.classList.remove("show");
      return;
    }
    subOn = true;
    el.innerHTML = "";
    const n = document.createElement("b");
    n.textContent = it.who;
    n.style.color = SUBCOL[it.who.split(" ")[0]] || "#ff9fd0";
    const t = document.createElement("span");
    t.textContent = it.line;
    el.appendChild(n);
    el.appendChild(t);
    el.classList.add("show");
    subT = setTimeout(() => {
      if (it.end) it.end();
      subNext();
    }, subDur(it.line) * 1e3);
  }, sub = function(who2, line, end) {
    line = unq(line);
    if (subQ.some((q) => q.line === line) || subOn && domEl("sub").textContent.endsWith(line)) return;
    subQ.push({ who: who2, line, end });
    if (!subOn) subNext();
  }, talkLines = function(lines, done) {
    subBusy++;
    lines.forEach(([w, l], i) => subQ.push({ who: w, line: unq(l), end: i === lines.length - 1 ? () => {
      subBusy = Math.max(0, subBusy - 1);
      done && done();
    } : null }));
    if (!subOn) subNext();
  }, banner = function(text) {
    if (bannerQ.includes(text)) return;
    missionText = text;
    bannerQ.push(text);
    if (!bannerOn) nextBanner();
  }, nextBanner = function() {
    const m = domEl("msg64");
    const text = bannerQ.shift();
    if (text === void 0) {
      bannerOn = false;
      m.classList.remove("show");
      return;
    }
    bannerOn = true;
    m.textContent = text;
    m.classList.add("show");
    setTimeout(() => {
      m.classList.remove("show");
      setTimeout(nextBanner, 300);
    }, Math.min(8, Math.max(3, 1.2 + text.split(/\s+/).length * 0.32)) * 1e3);
  }, clock = function() {
    const m = Math.floor(mins) % (24 * 60), h = Math.floor(m / 60), mm = m % 60;
    return String(h).padStart(2, "0") + ":" + String(mm).padStart(2, "0");
  }, turnRound = function() {
    if (state !== "play" || talk) return;
    if (camMode === "fp") P.a += Math.PI;
    else camA = P.a;
  }, toggleView = function() {
    camMode = camMode === "fp" ? "follow" : "fp";
    camA = P.a;
    try {
      localStorage.setItem("henshaws_cam", camMode);
    } catch (e) {
    }
    viewLab();
  }, tipTalk = function() {
    return who === "nathan" ? { pal: true, name: "ADAM", reply: "Nathan says it\u2019s on the top floor. You are Nathan. So you knew that. Loft. Go.", step: 1 } : { pal: true, name: "NATHAN", reply: "The Midnight Mass\u2019s on the top floor. The Loft. Don\u2019t ask me how I know. Just go.", step: 1 };
  }, choose2 = function(i) {
    if (state === "select") {
      who = ["adam", "adz", "nathan"][i];
      reset();
      camA = P.a;
      GL3D.setPlayer(who);
      state = "play";
      banner("GET SERVED FIRST: WALK UP TO THE BARMAN FOR A BEER. THEN TALK TO THE GOTHS.");
      return;
    }
    if (!talk || talk.step !== 0 || !GIRLS[talk.id].opts[i]) return;
    const g = GIRLS[talk.id], o = g.opts[i];
    talk.step = 1;
    talk.reply = o[1];
    tried[talk.id] = true;
    if (o[2]) {
      numbers.push(g.name);
      conf = Math.min(100, conf + 15);
      face = "g";
      faceT = 200;
      sfx("yes");
      bonusT = 150;
      if (P.f === 0 && !floorPass[0]) {
        floorPass[0] = true;
        tLeft += T_FIRST;
        talk.reply += " (+" + EGG_D.bonus + " MINUTES! THE STAIRS ARE OPEN!)";
      } else if (P.f === 1 && !floorPass[1]) {
        floorPass[1] = true;
        tLeft += T_BONUS;
        talk.reply += " (+" + EGG_D.bonus + " MINUTES! THE STAIRS TO THE LOFT ARE OPEN!)";
        talk.next = tipTalk();
      } else {
        tLeft += T_BONUS;
        talk.reply += " (+" + EGG_D.bonus + " MINUTES!)";
      }
    } else {
      conf -= EGG_D.wrong;
      lastWrongT = frame;
      face = "s";
      faceT = 160;
      sfx("no");
      if (EGG_D.lives) {
        lives--;
        conf = Math.max(1, conf);
        if (lives > 0 && !floorPass[P.f] && !ENTS.some((o2) => o2.girl && o2.f === P.f && !tried[o2.girl])) {
          snubbed = true;
          conf = 0;
          talk.reply += " (Wrong! And nobody else here will talk to you now. Back to the start\u2026)";
        } else if (lives <= 0) {
          conf = 0;
          talk.reply += " (Wrong! Out of lives. Back to the start\u2026)";
        } else talk.reply += ` (Wrong! ${lives} ${lives === 1 ? "life" : "lives"} left. Ask a mate for a hint and try her again.)`;
      } else talk.reply += " (Wrong! Ask a mate for a hint and try her again.)";
    }
    {
      const t = talk;
      talk = null;
      sub(g.name, t.reply);
      if (t.next) sub(t.next.name, t.next.reply);
      if (conf <= 0) setTimeout(() => finish("conf"), subDur(t.reply) * 1e3);
    }
  }, facing = function(maxD) {
    let best = null, bd = maxD;
    [...ENTS.filter((e) => e.girl || e.kind === "bf" || e.kind.startsWith("goth")), ...PALS.filter((p) => !p.hide)].forEach((e) => {
      if (e.f !== P.f) return;
      const dx = e.x - P.x, dy = e.y - P.y, d = Math.hypot(dx, dy);
      let da = Math.atan2(dy, dx) - P.a;
      while (da > Math.PI) da -= 2 * Math.PI;
      while (da < -Math.PI) da += 2 * Math.PI;
      const dd = e.kind && (e.kind.startsWith("goth") || e.kind === "bf") && !e.door ? d + 0.8 : d;
      if (dd < bd && Math.abs(da) < (d < 1 ? 0.9 : 0.5)) {
        bd = dd;
        best = e;
      }
    });
    return best;
  }, use = function() {
    if (hold) {
      hold = holdQ.shift() || null;
      sfx("talk");
      return;
    }
    if (state === "select") {
      choose2(0);
      return;
    }
    if (state === "end") {
      state = "select";
      choose2(2);
      return;
    }
    if (talk) {
      if (talk.step >= 1) {
        if (talk.next) {
          talk = talk.next;
          return;
        }
        talk = null;
        if (conf <= 0) finish("conf");
      }
      return;
    }
    const e = facing(1.8);
    if (e) {
      if (e.who) {
        sub(NAMES[e.who], e.line);
        return;
      }
      if (!hadBeer && (e.girl || e.kind.startsWith("goth"))) {
        sub(e.girl ? GIRLS[e.girl].name : "GOTH", ["Get yourself a drink first.", "No drink? No chat. The bar\u2019s over there.", "Talk to me when you\u2019ve got a beer."][Math.floor(e.x * 3 + e.y * 5) % 3]);
        return;
      }
      if (e.kind.startsWith("goth")) {
        const L = GOTHLINES[P.f];
        sub("GOTH", L[Math.floor(e.x * 7 + e.y * 3) % L.length]);
        return;
      }
      if (e.kind === "bf") {
        if (e.door) sub("DOORMAN", "No chewing gum. Metal\u2019s straight ahead, stairs to the right. Behave.");
        else sub("BIG GOTH", "She\u2019s with me, mate. Go and talk to someone else.");
        return;
      }
      if (numbers.includes(GIRLS[e.girl].name)) {
        sub(GIRLS[e.girl].name, "I\u2019ve already given you a clue. Go and find it!");
        return;
      }
      if (EGG_D.lives && tried[e.girl]) {
        sub(GIRLS[e.girl].name, ["Go away. You\u2019ve had your chance.", "We\u2019ve spoken. Move along.", "No. Talk to someone else."][Math.floor(e.x + e.y) % 3]);
        return;
      }
      talk = { id: e.girl, step: 0, opts: [], e };
      sfx("talk");
      return;
    }
    const fx = Math.floor(P.x + Math.cos(P.a) * 0.9), fy = Math.floor(P.y + Math.sin(P.a) * 0.9), t = FLOORS[P.f].g[fy] && FLOORS[P.f].g[fy][fx];
    if (t === "E") {
      finish("door");
      return;
    }
  }, startChase = function() {
    state = "chase";
    autoE = null;
    jx = jy = 0;
    for (const k in key) key[k] = 0;
    const f = document.createElement("iframe");
    f.id = "chase64";
    f.src = "bar_chase.html?egg=1&d=" + encodeURIComponent((() => {
      try {
        return localStorage.getItem("henshaws_diff") || "medium";
      } catch (_) {
        return "medium";
      }
    })());
    f.setAttribute("allow", "autoplay");
    f.style.cssText = "position:fixed;inset:0;width:100%;height:100%;border:0;z-index:80;background:#01030a";
    document.body.appendChild(f);
  }, endChase = function() {
    const f = document.getElementById("chase64");
    if (f) f.remove();
    if (state !== "chase") return;
    state = "play";
    hadBeer = true;
    sfx("pint");
    banner("GOT A BEER! NOW TALK TO THE GOTHS. FIND OUT WHERE THE MIDNIGHT MASS IS.");
  }, finish = function(why) {
    endWhy = why;
    state = "end";
    talk = null;
    sfx(why === "star" ? "yes" : "no");
    if (why === "star") {
      for (const k of ["henshaws", "henshaws_final"]) try {
        const sv = JSON.parse(localStorage.getItem(k) || "{}");
        sv.done3 = true;
        localStorage.setItem(k, JSON.stringify(sv));
      } catch (e) {
      }
      const c = document.createElement("div");
      c.style.cssText = "position:fixed;inset:0;background:#000;z-index:99;opacity:0;transition:opacity .35s";
      document.body.appendChild(c);
      requestAnimationFrame(() => c.style.opacity = 1);
      setTimeout(() => {
        location.href = "index.html?who=adam&after=3#level=4";
      }, 450);
    }
  }, blip = function(f) {
    try {
      if (!ac) return;
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = "sine";
      o.frequency.value = f;
      g.gain.value = 0.025;
      o.connect(g);
      g.connect(ac.destination);
      const t = ac.currentTime;
      o.start(t);
      g.gain.setValueAtTime(0.025, t);
      g.gain.exponentialRampToValueAtTime(1e-4, t + 0.09);
      o.stop(t + 0.1);
    } catch (e) {
    }
  }, sfx = function(k) {
    try {
      if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === "suspended") ac.resume();
    } catch (e) {
      return;
    }
    const n = { yes: [523, 659, 784, 1047], no: [330, 262, 196], pint: [392, 523], talk: [660] }[k] || [440];
    n.forEach((f, i) => {
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = "square";
      o.frequency.value = f;
      g.gain.value = 0.04;
      o.connect(g);
      g.connect(ac.destination);
      const t = ac.currentTime + i * 0.09;
      o.start(t);
      g.gain.setValueAtTime(0.04, t);
      g.gain.exponentialRampToValueAtTime(1e-4, t + 0.12);
      o.stop(t + 0.13);
    });
  }, tone = function(f, d, type, v, t0 = 0) {
    const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + t0;
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    g.gain.setValueAtTime(v, t);
    g.gain.exponentialRampToValueAtTime(1e-4, t + d);
    o.connect(g);
    g.connect(ac.destination);
    o.start(t);
    o.stop(t + d + 0.02);
    return o;
  }, beat = function() {
    if (!ac || state !== "play") return;
    const z = zone(P.f, P.x, P.y), outside = /GARDEN|TERRACE|ENTRANCE|STAIRS|CLOAK/.test(z), v = outside ? 0.35 : 1;
    const gap = P.f === 2 ? 40 : 18;
    if (frame - beatT < gap) return;
    beatT = frame;
    step++;
    if (P.f === 0) {
      const k = tone(110, 0.12, "sine", 0.12 * v);
      k.frequency.exponentialRampToValueAtTime(40, ac.currentTime + 0.1);
      tone([82, 82, 98, 82, 110, 82, 98, 73][step % 8], 0.14, "sawtooth", 0.05 * v);
    } else if (P.f === 1) {
      if (step % 2 === 0) {
        const k = tone(120, 0.12, "sine", 0.12 * v);
        k.frequency.exponentialRampToValueAtTime(45, ac.currentTime + 0.1);
      }
      tone([440, 523, 659, 784, 659, 523, 440, 392][step % 8], 0.12, "square", 0.03 * v);
    } else {
      [196, 233, 294].forEach((f, i) => tone([1, 1, 0.89, 0.84][step % 4] * f, 0.62, "triangle", 0.025 * v, i * 0.01));
      tone([98, 98, 87, 82][step % 4], 0.6, "sine", 0.05 * v);
    }
  }, walkable = function(x, y) {
    const g = FLOORS[P.f].g, t = g[Math.floor(y)] && g[Math.floor(y)][Math.floor(x)];
    if (!t || SOLID(t)) return false;
    for (const e of [...ENTS, ...PALS]) if (e.f === P.f && !e.gone && !e.hide && (e.girl || e.who || e.kind === "bf" || (e.kind || "").startsWith("goth"))) {
      const dNew = Math.hypot(x - e.x, y - e.y), dNow = Math.hypot(P.x - e.x, P.y - e.y);
      if (dNew < 0.8 && dNew < dNow) return false;
    }
    return true;
  }, setHint = function(t) {
    if (t) missionTip = t;
    if (!EGG_D.hints || !t) return;
    if (t !== hintNow) {
      hintNow = t;
      hintSince = frame;
      return;
    }
    if (frame - hintSince === 60 * 35) banner(t);
  }, dirWord = function(x, y) {
    let da = Math.atan2(y - P.y, x - P.x) - P.a;
    while (da > Math.PI) da -= 2 * Math.PI;
    while (da < -Math.PI) da += 2 * Math.PI;
    return Math.abs(da) < 0.5 ? "AHEAD" : Math.abs(da) > 2.4 ? "BEHIND YOU" : da > 0 ? "TO YOUR RIGHT" : "TO YOUR LEFT";
  }, easyHint = function() {
    if (!EGG_D.hints) return;
    if (state !== "play" || talk || hold || showMap) return setHint("");
    if (lastWrongT && frame - lastWrongT < 60 * 14) return setHint("WRONG ANSWER. ASK YOUR MATES FOR A HINT (WALK UP TO ONE), THEN TRY HER AGAIN.");
    if (!hadBeer) return setHint("GET A BEER FIRST: THE BAR IS " + dirWord(5.5, 7.6) + ". WALK INTO THE CROWD AND CATCH THE BARMAN.");
    if (P.f === 2) return setHint("THE MIDNIGHT MASS IS BEHIND THE LOFT BAR, " + dirWord(star.x, star.y) + ". FOLLOW THE RADAR.");
    if (!floorPass[P.f]) {
      let best = null, bd = 1e9;
      for (const e of ENTS) {
        if (!e.girl || e.f !== P.f) continue;
        const d = Math.hypot(e.x - P.x, e.y - P.y) + (tried[e.girl] ? 6 : 0);
        if (d < bd) {
          bd = d;
          best = e;
        }
      }
      return setHint("TALK TO A GOTH GIRL AND GET HER QUESTION RIGHT TO OPEN THE STAIRS." + (best ? " NEAREST ONE IS " + dirWord(best.x, best.y) + ". JUST WALK UP TO HER." : ""));
    }
    const up = ENTS.find((e) => e.f === P.f && e.kind === "up");
    setHint("STAIRS OPEN! FOLLOW THE LIGHT BEAM AND ARROWS" + (up ? ", " + dirWord(up.x, up.y) : "") + ". \u25B2");
  }, update = function() {
    frame++;
    easyHint();
    if (state === "play" && hadBeer && !outfitSaid && P.f === 0 && !talk && !subBusy) {
      const g = ENTS.find((e) => e.kind === "goth2" && e.f === 0);
      if (g && Math.hypot(P.x - g.x, P.y - g.y) < 2.2) {
        outfitSaid = true;
        g.lookT = frame + 360;
        sub("GOTH", "Whoa, cool outfit. I\u2019ve never met a goth like you before.");
      }
    }
    if (state === "play" && !hadBeer && P.f === 0 && !talk && !hold && !subBusy && Math.hypot(P.x - 5.5, P.y - 7.6) < 1.35) startChase();
    if (state === "play" && !talk && !hold && !subBusy && !showMap) {
      const e = facing(1.25);
      if (e && e !== autoE) {
        autoE = e;
        use();
      } else if (!e) autoE = null;
    }
    if (state !== "play") return;
    if (hold || subBusy) return;
    if (!talk) {
      mins += 0.06;
      tLeft--;
    }
    if (bonusT > 0) bonusT--;
    if (tLeft <= 0) {
      finish("time");
      return;
    }
    if (msgT > 0) msgT--;
    if (faceT > 0) faceT--;
    else face = "n";
    if (talk) return;
    const sp = 0.055, rs = 0.045;
    let ix = jx || (key.r ? 1 : 0) - (key.l ? 1 : 0), iy = jy || (key.b ? 1 : 0) - (key.f ? 1 : 0);
    let mx = 0, my = 0;
    if (camMode === "fp") {
      if (Math.abs(ix) > 0.12) P.a += ix * rs * Math.min(1, Math.abs(ix) + 0.3);
      if (Math.abs(iy) > 0.12) {
        mx = -Math.cos(P.a) * sp * iy;
        my = -Math.sin(P.a) * sp * iy;
      }
    } else {
      const mag = Math.min(1, Math.hypot(ix, iy));
      if (mag > 0.12) {
        const fx = Math.cos(camA), fy = Math.sin(camA), rx = -Math.sin(camA), ry = Math.cos(camA);
        let wx = fx * -iy + rx * ix, wy = fy * -iy + ry * ix;
        const l = Math.hypot(wx, wy) || 1;
        wx /= l;
        wy /= l;
        mx = wx * sp * mag;
        my = wy * sp * mag;
        let d = Math.atan2(wy, wx) - P.a;
        d = Math.atan2(Math.sin(d), Math.cos(d));
        P.a += d * 0.2;
        let dc = P.a - camA;
        dc = Math.atan2(Math.sin(dc), Math.cos(dc));
        if (Math.abs(dc) < 2.6) camA += dc * 0.012;
      }
    }
    const r = 0.22;
    const g0 = FLOORS[P.f].g, tileAt = (x, y) => g0[Math.floor(y)] && g0[Math.floor(y)][Math.floor(x)];
    const nx = P.x + mx + Math.sign(mx) * r, ny = P.y + my + Math.sign(my) * r;
    let bump = [tileAt(nx, P.y), tileAt(P.x, ny)].find((t) => t === "U" || t === "N");
    if (bump === "U" && !floorPass[P.f]) {
      bump = null;
      if (gateT <= 0) {
        say(P.f === 0 ? "BOUNCER ON THE STAIRS: \u201CNOT YET. GET ONE OF THE GOTH GIRLS\u2019 QUESTIONS RIGHT FIRST.\u201D" : "BOUNCER: \u201CLOFT\u2019S FULL. WIN A CHAT WITH ONE OF THE GIRLS UP HERE AND I\u2019LL LET YOU THROUGH.\u201D", 150);
        sfx("no");
        gateT = 160;
      }
    }
    gateT--;
    if (walkable(nx, P.y)) P.x += mx;
    if (walkable(P.x, ny)) P.y += my;
    if (!gotStar && P.f === star.f && Math.hypot(P.x - star.x, P.y - star.y) < 0.6) {
      gotStar = true;
      GL3D.setStar(null);
      finish("star");
      return;
    }
    radarA += 0.06;
    radarBeep--;
    const sd = P.f === star.f ? Math.hypot(P.x - star.x, P.y - star.y) : 12;
    if (radarBeep <= 0) {
      radarBeep = 14 + sd * 7;
      blip(P.f === star.f ? 880 + Math.max(0, 8 - sd) * 90 : 330);
    }
    if (bump) {
      const nf = P.f + (bump === "U" ? 1 : -1), target = bump === "U" ? "N" : "U", g = FLOORS[nf].g;
      for (let y = 0; y < g.length; y++) for (let x = 0; x < g[0].length; x++) if (g[y][x] === target) {
        for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
          const t = g[y + dy] && g[y + dy][x + dx];
          if (t && !SOLID(t)) {
            P.f = nf;
            P.x = x + dx + 0.5;
            P.y = y + dy + 0.5;
            P.a = Math.atan2(dy, dx);
            camA = P.a;
            break;
          }
        }
      }
      say((bump === "U" ? "UP THE STAIRS TO THE " : "DOWN THE STAIRS TO THE ") + ["GROUND FLOOR: METAL", "MIDDLE FLOOR: SYNTHS", "LOFT: TRAD GOTH"][P.f], 120);
    }
    beat();
  }, render2 = function() {
    const z = zone(P.f, P.x, P.y);
    GL3D.render();
    cx.clearRect(0, 0, W2, VH);
    if (z === "METAL FLOOR" && frame % 40 < 3) {
      cx.fillStyle = "rgba(255,255,255,0.18)";
      cx.fillRect(0, 0, W2, VH);
    }
    if (z === "SYNTH FLOOR") {
      cx.globalAlpha = 0.45;
      cx.lineWidth = 1;
      for (let i = 0; i < 6; i++) {
        const a = frame / 30 + i;
        cx.strokeStyle = ["#39ffb6", "#ff3fa4", "#8a5cff"][i % 3];
        cx.beginPath();
        cx.moveTo(W2 / 2 + Math.sin(i * 2) * 60, 0);
        cx.lineTo(W2 / 2 + Math.sin(a) * 200, VH);
        cx.stroke();
      }
      cx.globalAlpha = 1;
    }
  }, txt = function(s, x, y, col = "#f3e9ff", size = 8, align = "left") {
    cx.font = size + 'px "Press Start 2P"';
    cx.textAlign = align;
    cx.fillStyle = "#000";
    cx.fillText(s, x + 1, y + 1);
    cx.fillStyle = col;
    cx.fillText(s, x, y);
    cx.textAlign = "left";
  }, wrap = function(s, max) {
    const out = [];
    let line = "";
    s.split(" ").forEach((w) => {
      if ((line + " " + w).trim().length > max) {
        out.push(line.trim());
        line = w;
      } else line += " " + w;
    });
    if (line.trim()) out.push(line.trim());
    return out;
  }, drawFace = function(w, x, y, ex, s = 1) {
    const f = (c, a, b, ww, hh) => {
      cx.fillStyle = c;
      cx.fillRect(x + a * s, y + b * s, ww * s, hh * s);
    };
    f("#eab48f", 4, 6, 16, 18);
    f("#eab48f", 8, 24, 8, 3);
    const hair = { adam: "#3b2314", adz: "#9a6a35", nathan: "#2b1b10" }[w];
    if (w === "adam") {
      for (let i = 0; i < 7; i++) f(hair, 2 + i * 3, 1 + i % 2 * 2, 4, 6);
      f(hair, 2, 5, 3, 8);
      f(hair, 19, 5, 3, 8);
    }
    if (w === "adz") {
      f(hair, 3, 1, 18, 6);
      f(hair, 1, 4, 4, 22);
      f(hair, 19, 4, 4, 22);
    }
    if (w === "nathan") {
      for (let i = 0; i < 6; i++) f(hair, 4 + i * 3, i % 2 ? 0 : 2, 2, 6);
      f(hair, 4, 4, 16, 3);
    }
    const look = Math.floor(frame / 90) % 3 === 1 ? -1 : Math.floor(frame / 90) % 3 === 2 ? 1 : 0;
    f("#000", 7, 11, 4, 1);
    f("#000", 13, 11, 4, 1);
    f("#fff", 8, 12, 3, 2);
    f("#fff", 14, 12, 3, 2);
    f("#000", 9 + look, 12, 1, 2);
    f("#000", 15 + look, 12, 1, 2);
    if (ex === "g") {
      f("#5a1a12", 8, 19, 8, 2);
      f("#fff", 9, 19, 6, 1);
    } else if (ex === "s") {
      f("#5a1a12", 9, 20, 6, 1);
      f("#5a1a12", 8, 21, 1, 1);
      f("#5a1a12", 15, 21, 1, 1);
      f("#7ab8ff", 6, 15, 1, 3);
    } else f("#5a1a12", 9, 20, 6, 1);
  }, goalLine = function() {
    if (gotStar) return "GOT THE MIDNIGHT MASS! GET OUT";
    if (!hadBeer) return "GET A BEER FROM THE BARMAN FIRST";
    if (!floorPass[P.f] && P.f < 2) return "WIN A CHAT WITH A GOTH GIRL TO OPEN THE STAIRS";
    if (P.f < 2) return "STAIRS ARE OPEN: GO UP";
    return "FIND THE MIDNIGHT MASS: FOLLOW THE RADAR";
  }, hud = function() {
    if (conf !== lastConf || cash !== lastCash) {
      if (lastConf >= 0) confShowT = 150;
      lastConf = conf;
      lastCash = cash;
    }
    if (confShowT > 0) confShowT--;
    const sec = Math.ceil(tLeft / 60), tStr = Math.floor(sec / 60) + ":" + String(sec % 60).padStart(2, "0");
    const low = sec <= 20, blink = low && (frame >> 3) % 2;
    {
      const el = document.getElementById("clock64");
      if (el) el.style.display = state === "play" ? "" : "none";
    }
    if (state !== "play" || talk || showMap) {
      const z = document.getElementById("zone64");
      if (z) z.style.opacity = 0;
    }
    if (state !== "play") return;
    {
      const el = domEl("clock64");
      const t = '\u23F1 <b style="color:' + (bonusT > 0 ? "#39ff7a" : blink ? "#ffffff" : low ? "#ff3f3f" : "#ffe14a") + '">' + tStr + "</b>" + (EGG_D.lives ? ' \xB7 <b style="color:#ff4f6a">' + "\u2665".repeat(Math.max(0, lives)) + '</b><b style="opacity:.3">' + "\u2665".repeat(Math.max(0, EGG_D.lives - lives)) + "</b>" : "");
      if (el._t !== t) {
        el._t = t;
        el.innerHTML = t;
      }
    }
    if (confShowT > 0 && !EGG_D.lives) txt("CONFIDENCE " + Math.max(0, conf) + "%", W2 / 2, 16, conf > 30 ? "#ffe14a" : "#ff3f3f", 6, "center");
  }, dialog = function() {
    const g = talk.id ? GIRLS[talk.id] : null;
    if (talk.step === 0 && ansEl.classList.contains("show")) return;
    cx.fillStyle = "rgba(5,11,24,0.92)";
    cx.fillRect(6, 6, W2 - 12, VH - 12);
    cx.strokeStyle = "#0a4a7a";
    cx.strokeRect(5.5, 5.5, W2 - 11, VH - 11);
    cx.strokeStyle = "#5ef0ff";
    cx.strokeRect(6.5, 6.5, W2 - 13, VH - 13);
    cx.strokeStyle = "#bff8ff";
    cx.strokeRect(7.5, 7.5, W2 - 15, 0.1);
    const name = g ? g.name : talk.name, s = g ? SPR[talk.id] : null;
    cx.fillStyle = "#020812";
    cx.fillRect(10, 12, 58, 66);
    cx.fillStyle = "#5ef0ff";
    cx.fillRect(10, 12, 58, 1);
    cx.fillRect(10, 77, 58, 1);
    cx.imageSmoothingEnabled = false;
    const pw = Object.keys(NAMES).find((k) => NAMES[k] === talk.name);
    const big = s || talk.spr || (talk.name === "DOORMAN" || talk.name === "BIG GOTH" ? SPR.bf : null);
    if (big) cx.drawImage(big.cnv, 7, 2, 18, 21, 12, 14, 54, 63);
    else if (pw) drawFace(pw, 15, 16, "g", 2);
    txt(name, 74, 24, "#ff3fa4", 8);
    const line = talk.step === 0 ? g.open : talk.reply;
    wrap(line, 29).forEach((l, i) => txt(l, 74, 40 + i * 12, "#f3e9ff", 7));
    if (talk.step === 0 && ansEl.classList.contains("show")) {
      talk.opts = g.opts.map(() => ({ y0: -1, y1: -1 }));
      txt("PICK AN ANSWER BELOW", W2 / 2, VH - 16, "#5ef0ff", 6, "center");
    } else if (talk.step === 0) {
      let y = 92;
      talk.opts = [];
      g.opts.forEach((o, i) => {
        const ls = wrap(i + 1 + ". " + o[0], 40);
        const y0 = y - 8;
        ls.forEach((l, k) => txt(l, 14, y + k * 9, "#39ffb6", 6));
        y += ls.length * 9 + 5;
        talk.opts.push({ y0, y1: y - 3 });
      });
    } else txt(talk.pal ? "PRESS " + TALKKEY() : numbers.includes(name) ? "CLUE FOUND! PRESS " + TALKKEY() : "OUCH. PRESS " + TALKKEY(), W2 / 2, VH - 16, "#5ef0ff", 6, "center");
  }, selectScreen = function() {
  }, endScreen = function() {
    const W3 = 320, H2 = 200;
    cx.fillStyle = "#07060c";
    cx.fillRect(0, 0, W3, H2);
    const n = numbers.length;
    const won = endWhy === "star";
    txt(won ? "GOT THE MIDNIGHT MASS!" : endWhy === "conf" ? snubbed ? "NOBODY WILL TALK TO YOU" : EGG_D.lives ? "OUT OF LIVES" : "CONFIDENCE GONE" : endWhy === "door" ? "OUT ONTO YORK WAY" : "OUT OF TIME!", W3 / 2, 30, won ? "#ffd23f" : "#ff3fa4", 9, "center");
    txt(won ? "MIDNIGHT MASS STOUT. THE TREE GETS ITS STAR. RUN HOME!" : endWhy === "time" ? "TOO LATE TO MAKE IT HOME. GARETH IS GOING TO BIN THE CANS." : "NO MIDNIGHT MASS. GARETH IS GOING TO BIN THE CANS.", W3 / 2, 46, "#9a8ab0", 5, "center");
    drawFace(who, 136, 58, won ? "g" : "s", 2);
    txt("CLUES COLLECTED: " + n, W3 / 2, 126, "#39ffb6", 8, "center");
    if (n) wrap(numbers.join(", "), 34).forEach((l, i) => txt(l, W3 / 2, 140 + i * 10, "#f3e9ff", 6, "center"));
    const rank = !won ? "TRY AGAIN. FOLLOW THE BLEEPS" : n >= 7 ? "STAR AND A LEGEND OF YORK WAY" : n >= GOAL ? "MIDNIGHT MASS AND A HEAD FULL OF CLUES" : n >= 1 ? "MIDNIGHT MASS AND A CLUE OR TWO" : "MIDNIGHT MASS. NO CLUES. CLASSIC";
    txt(rank, W3 / 2, 166, "#ffd23f", 7, "center");
    if ((frame >> 5) % 2) txt("PRESS " + TALKKEY() + " TO GO AGAIN", W3 / 2, 188, "#ff3fa4", 6, "center");
  }, stairGlyph = function(x, y, s, up) {
    cx.fillStyle = up ? "#ffd23f" : "#39ffb6";
    cx.fillRect(x, y, s, s);
    cx.fillStyle = "#000";
    cx.beginPath();
    const m = x + s / 2;
    if (up) {
      cx.moveTo(m, y + 1);
      cx.lineTo(x + s - 1, y + s - 1);
      cx.lineTo(x + 1, y + s - 1);
    } else {
      cx.moveTo(m, y + s - 1);
      cx.lineTo(x + s - 1, y + 1);
      cx.lineTo(x + 1, y + 1);
    }
    cx.fill();
  }, drawFloor = function(f, ox, oy, s, labels) {
    const F = FLOORS[f];
    for (let y = 0; y < F.g.length; y++) for (let x = 0; x < F.g[0].length; x++) {
      const t = F.g[y][x];
      if (t === "#") continue;
      if (t === "U" || t === "N") {
        stairGlyph(ox + x * s, oy + y * s, s, t === "U");
        continue;
      }
      cx.fillStyle = MAPCOL[t] || "#333";
      cx.fillRect(ox + x * s, oy + y * s, s, s);
    }
    if (labels) MAPLABELS[f].forEach(([l, x, y, c]) => {
      const w = l.length * 4 + 2;
      cx.fillStyle = "rgba(0,0,0,0.75)";
      cx.fillRect(ox + x * s - w / 2, oy + y * s - 5, w, 6);
      txt(l, ox + x * s, oy + y * s, c, 4, "center");
    });
    if (f === P.f) {
      cx.fillStyle = "#ff3fa4";
      cx.beginPath();
      cx.arc(ox + P.x * s, oy + P.y * s, Math.max(1.8, s * 0.5), 0, 7);
      cx.fill();
      cx.strokeStyle = "#ff3fa4";
      cx.beginPath();
      cx.moveTo(ox + P.x * s, oy + P.y * s);
      cx.lineTo(ox + (P.x + Math.cos(P.a) * 2) * s, oy + (P.y + Math.sin(P.a) * 2) * s);
      cx.stroke();
    }
  }, miniMap = function() {
    const F = FLOORS[P.f], s = 2.4, w = F.g[0].length * s, h = F.g.length * s, ox = W2 - w - 4, oy = VH - h - 4;
    const name = FLOORNAME[P.f], bw = name.length * 5 + 10;
    cx.fillStyle = "rgba(6,4,12,0.85)";
    cx.fillRect(4, 4, bw, 13);
    cx.fillStyle = ["#ff5a3a", "#39ffb6", "#8a5cff"][P.f];
    cx.fillRect(4, 4, 3, 13);
    txt(name, 11, 13, "#f3e9ff", 5);
    const z = zone(P.f, P.x, P.y);
    if (/GARDEN|TERRACE/.test(z)) txt("OUTSIDE: " + z, 11, 24, "#7ad07a", 4);
    let row = 0;
    for (const [t, label, col] of floorPass[P.f] && P.f < 2 && !gotStar ? [["U", "STAIRS UP", "#ffd23f"]] : []) {
      let best = null;
      F.g.forEach((r, y) => r.forEach((c, x) => {
        if (c === t) {
          const d = Math.hypot(x + 0.5 - P.x, y + 0.5 - P.y);
          if (!best || d < best.d) best = { x: x + 0.5, y: y + 0.5, d };
        }
      }));
      if (!best) continue;
      const rel = Math.atan2(best.y - P.y, best.x - P.x) - P.a, cxp = 18, cyp = (matchMedia("(hover:hover) and (pointer:fine)").matches ? 38 : 76) + row * 26;
      cx.fillStyle = "rgba(6,4,12,0.85)";
      cx.fillRect(4, cyp - 12, 74, 24);
      cx.strokeStyle = col;
      cx.strokeRect(4.5, cyp - 11.5, 73, 23);
      cx.save();
      cx.translate(cxp, cyp);
      cx.rotate(rel);
      cx.scale(1.7, 1.7);
      cx.fillStyle = col;
      cx.beginPath();
      cx.moveTo(0, -6);
      cx.lineTo(5, 3);
      cx.lineTo(1.5, 1);
      cx.lineTo(1.5, 6);
      cx.lineTo(-1.5, 6);
      cx.lineTo(-1.5, 1);
      cx.lineTo(-5, 3);
      cx.fill();
      cx.restore();
      txt(t === "U" ? "UP" : "DOWN", 34, cyp - 1, col, 6);
      txt(Math.round(best.d) + "M", 34, cyp + 8, "#f3e9ff", 5);
      row++;
    }
  }, mapView = function() {
    cx.fillStyle = "rgba(6,4,12,0.94)";
    cx.fillRect(0, 0, W2, VH);
    const labels = [["GROUND: METAL", "heavy metal"], ["MIDDLE: SYNTHS", "synth"], ["LOFT: TRAD GOTH", "trad goth"]];
    FLOORS.forEach((F, f) => {
      const ox = 8 + f * 104, oy = 24, s = 4.6;
      txt(labels[f][0], ox + 2, 14, f === P.f ? "#ff3fa4" : "#9a8ab0", 5);
      if (f === P.f) txt("YOU ARE HERE", ox + 2, 21, "#ff3fa4", 4);
      drawFloor(f, ox, oy, s, true);
      ENTS.filter((e) => e.f === f && e.girl).forEach((e) => {
        cx.fillStyle = numbers.includes(GIRLS[e.girl].name) ? "#39ffb6" : "#fff";
        cx.fillRect(ox + e.x * s - 1, oy + e.y * s - 1, 3, 3);
      });
    });
    txt("PINK DOT: YOU  PINK: DANCE FLOOR  GOLD: BAR  WHITE DOT: GIRL", W2 / 2, 124, "#9a8ab0", 4, "center");
    txt("YELLOW ARROW: UP  GREEN ARROW: DOWN  GREEN/BROWN: OUTSIDE", W2 / 2, 134, "#9a8ab0", 4, "center");
    txt("TAP OR M TO CLOSE", W2 / 2, 150, "#ff3fa4", 5, "center");
  }, syncAnswers = function() {
    const want = talk && talk.step === 0 && talk.id ? talk : null;
    if (want === ansFor) return;
    ansFor = want;
    ansEl.innerHTML = "";
    document.body.classList.toggle("answering", !!want);
    ansEl.classList.toggle("show", !!want);
    if (!want) return;
    const box = document.createElement("div");
    box.className = "qbox";
    const nm = document.createElement("div");
    nm.className = "who";
    nm.textContent = GIRLS[want.id].name;
    const q = document.createElement("div");
    q.className = "q";
    q.textContent = GIRLS[want.id].open;
    box.append(nm, q);
    ansEl.appendChild(box);
    const row = document.createElement("div");
    row.className = "row";
    ansEl.appendChild(row);
    GIRLS[want.id].opts.forEach((o, i) => {
      const b = document.createElement("button");
      b.innerHTML = "<b>" + (i + 1) + "</b>";
      b.appendChild(document.createTextNode(o[0]));
      b.addEventListener("click", (e) => {
        e.preventDefault();
        choose2(i);
      });
      row.appendChild(b);
    });
  }, canIcon = function(x, y, k, glow) {
    x = Math.round(x);
    y = Math.round(y);
    if (glow) {
      cx.fillStyle = `rgba(255,210,63,${0.25 * glow})`;
      cx.beginPath();
      cx.arc(x, y, 7 * k, 0, 7);
      cx.fill();
    }
    const w = Math.round(5 * k), h = Math.round(8 * k);
    cx.fillStyle = "#ffd23f";
    cx.fillRect(x - w / 2 - 1, y - h / 2 - 1, w + 2, h + 2);
    cx.fillStyle = "#111";
    cx.fillRect(x - w / 2, y - h / 2, w, h);
    cx.fillStyle = "#c8c8d0";
    cx.fillRect(x - w / 2, y - h / 2, w, 1);
    cx.fillRect(x - w / 2, y + h / 2 - 1, w, 1);
    const sr = 1.9 * k;
    cx.fillStyle = "#ffd23f";
    cx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? sr * 0.45 : sr;
      cx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    cx.fill();
  }, radar = function() {
    const cx0 = 22, cy0 = matchMedia("(hover:hover) and (pointer:fine)").matches ? VH - 22 : 42, r = 17;
    cx.save();
    cx.fillStyle = "rgba(4,20,10,0.85)";
    cx.beginPath();
    cx.arc(cx0, cy0, r + 3, 0, 7);
    cx.fill();
    cx.strokeStyle = "#39ff7a";
    cx.lineWidth = 1;
    cx.globalAlpha = 0.5;
    for (const rr of [r, r * 0.66, r * 0.33]) {
      cx.beginPath();
      cx.arc(cx0, cy0, rr, 0, 7);
      cx.stroke();
    }
    cx.beginPath();
    cx.moveTo(cx0 - r, cy0);
    cx.lineTo(cx0 + r, cy0);
    cx.moveTo(cx0, cy0 - r);
    cx.lineTo(cx0, cy0 + r);
    cx.stroke();
    const g = cx.createConicGradient ? cx.createConicGradient(radarA, cx0, cy0) : null;
    if (g) {
      g.addColorStop(0, "rgba(57,255,122,0.45)");
      g.addColorStop(0.15, "rgba(57,255,122,0)");
      g.addColorStop(1, "rgba(57,255,122,0)");
      cx.globalAlpha = 1;
      cx.fillStyle = g;
      cx.beginPath();
      cx.arc(cx0, cy0, r, 0, 7);
      cx.fill();
    }
    cx.globalAlpha = 1;
    if (P.f === star.f) {
      const d = Math.hypot(star.x - P.x, star.y - P.y), rel = Math.atan2(star.y - P.y, star.x - P.x) - P.a;
      const rr = Math.min(d / 8, 1) * r, bx = cx0 + Math.sin(rel) * rr, by = cy0 - Math.cos(rel) * rr;
      const pulse = 0.5 + 0.5 * Math.sin(frame / 4);
      canIcon(bx, by, 1 + pulse * 0.15, 0.6 + pulse * 0.4);
      txt(Math.round(d) + "M", cx0, cy0 - r - 3, "#ffd23f", 4, "center");
    } else {
      const up = star.f > P.f;
      canIcon(cx0, cy0 + (up ? 5 : -5), 1, 0.5);
      if ((frame >> 4) % 2) txt(up ? "\u25B2" : "\u25BC", cx0, cy0 + (up ? -6 : 13), "#ffd23f", 7, "center");
    }
    cx.fillStyle = "#39ff7a";
    cx.beginPath();
    cx.moveTo(cx0, cy0 - 3);
    cx.lineTo(cx0 + 2, cy0 + 2);
    cx.lineTo(cx0 - 2, cy0 + 2);
    cx.fill();
    cx.restore();
  }, draw = function() {
    syncAnswers();
    if (state === "select" || state === "end") {
      cx.fillStyle = "#07060c";
      cx.fillRect(0, 0, W2, H);
      const [ox, oy] = cardOff();
      cx.save();
      cx.translate(ox, oy);
      state === "select" ? selectScreen() : endScreen();
      cx.restore();
      return;
    }
    render2();
    if (talk) dialog();
    else if (showMap) mapView();
    else {
      const e = facing(1.8);
      if (false) {
        const t = TALKKEY() + ": TALK TO " + (e.who ? NAMES[e.who] : e.girl ? GIRLS[e.girl].name : e.door ? "DOORMAN" : e.kind.startsWith("goth") ? "GOTH" : "BIG GOTH");
        const w = t.length * 6 + 12;
        cx.fillStyle = "rgba(6,4,12,0.85)";
        cx.fillRect(W2 / 2 - w / 2 - 30, VH - 22, w, 14);
        cx.strokeStyle = "#39ffb6";
        cx.strokeRect(W2 / 2 - w / 2 - 29.5, VH - 21.5, w - 1, 13);
        txt(t, W2 / 2 - 30, VH - 11, (frame >> 4) % 2 ? "#39ffb6" : "#ffffff", 6, "center");
      }
      if (P.f === 2) radar();
      const zz = zone(P.f, P.x, P.y);
      if (zz !== lastZone) {
        lastZone = zz;
        zoneT = 110;
      }
      if (zoneT > 0 && state === "play") {
        zoneT--;
        const a = Math.min(1, zoneT / 30);
        cx.globalAlpha = a;
        const name = zz === "TRAD GOTH LOFT" ? "THE LOFT" : zz;
        const sub2 = { "METAL FLOOR": "HEAVY METAL", "SYNTH FLOOR": "SYNTHS AND EBM", "TRAD GOTH LOFT": "TRAD GOTH", "THE GARDEN": "OUTSIDE", "THE TERRACE": "OUTSIDE", "ROOF TERRACE": "OUTSIDE", "ENTRANCE": "WAY OUT", "STAIRS": "BETWEEN FLOORS", "CLOAKROOM": "CORRIDOR" }[zz] || "";
        cx.globalAlpha = 1;
        const el = domEl("zone64");
        const h = "<b>" + name + "</b><i>" + sub2 + "</i>";
        if (el._h !== h) {
          el._h = h;
          el.innerHTML = h;
        }
        el.style.opacity = a;
      } else {
        const el = document.getElementById("zone64");
        if (el && el.style.opacity !== "0") el.style.opacity = 0;
      }
      if (msgT > 0) {
        wrap(msg, 40).slice(0, 2).forEach((l, i) => txt(l, W2 / 2, 40 + i * 10, "#ffd23f", 6, "center"));
      }
    }
    if (hold && state === "play") {
      const ls = wrap(hold, Math.max(22, Math.floor((W2 - 40) / 8))), bw = Math.min(W2 - 12, Math.max(...ls.map((l) => l.length)) * 8 + 30), bh = ls.length * 13 + 44, bx = (W2 - bw) / 2, by = Math.max(20, (VH - bh) / 2);
      cx.fillStyle = "rgba(14,22,60,0.95)";
      cx.fillRect(bx, by, bw, bh);
      cx.strokeStyle = "#ffd23f";
      cx.lineWidth = 2;
      cx.strokeRect(bx + 1, by + 1, bw - 2, bh - 2);
      cx.lineWidth = 1;
      cx.strokeStyle = "#6b4300";
      cx.strokeRect(bx + 2.5, by + 2.5, bw - 5, bh - 5);
      ls.forEach((l, i) => txt(l, W2 / 2, by + 18 + i * 13, "#f4f0ff", 7, "center"));
      const ok = "OK \u25B6\uFE0E  (" + TALKKEY() + ")";
      const ow = ok.length * 6 + 16;
      cx.fillStyle = "#6b4300";
      cx.fillRect(W2 / 2 - ow / 2 - 1, by + bh - 23, ow + 2, 18);
      cx.fillStyle = (frame >> 4) % 2 ? "#ffd23f" : "#f0c030";
      cx.fillRect(W2 / 2 - ow / 2, by + bh - 22, ow, 16);
      cx.fillStyle = "#fff3a8";
      cx.fillRect(W2 / 2 - ow / 2, by + bh - 22, ow, 2);
      txt(ok, W2 / 2, by + bh - 11, "#2a1700", 7, "center");
    }
    hud();
  }, loop = function(t) {
    acc += Math.min(100, t - last);
    last = t;
    while (acc >= 1e3 / 60) {
      if (!watch.open) update();
      acc -= 1e3 / 60;
    }
    draw();
    requestAnimationFrame(loop);
  };
  const cv = document.getElementById("c"), cx = cv.getContext("2d");
  let W2 = 320, H = 200, VH = 160;
  cx.imageSmoothingEnabled = false;
  const img = cx.createImageData(W2, VH), buf = new Uint32Array(img.data.buffer);
  const zbuf = new Float32Array(W2);
  let seed = 7;
  const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const RGB = (r, g, b) => 255 << 24 | b << 16 | g << 8 | r;
  const hex = (h) => {
    const n = parseInt(h.slice(1), 16);
    return RGB(n >> 16, n >> 8 & 255, n & 255);
  };
  const shade = (c, f) => {
    if (f >= 1) return c;
    const r = (c & 255) * f, g = (c >> 8 & 255) * f, b = (c >> 16 & 255) * f;
    return 255 << 24 | b << 16 | g << 8 | r;
  };
  const cardOff = () => [Math.round((W2 - 320) / 2), Math.round((H - 200) / 2)];
  addEventListener("resize", fit);
  addEventListener("orientationchange", () => setTimeout(fit, 200));
  if (window.visualViewport) visualViewport.addEventListener("resize", fit);
  fit();
  addEventListener("pageshow", () => setTimeout(fit, 120));
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) setTimeout(fit, 120);
  });
  {
    let lw = innerWidth, lh = innerHeight;
    setInterval(() => {
      if (innerWidth !== lw || innerHeight !== lh) {
        lw = innerWidth;
        lh = innerHeight;
        fit();
      }
    }, 500);
  }
  const T = 32;
  seed = 11;
  const TEX = {
    "#": tex((x, y) => {
      const row = y >> 2, off = row % 2 * 4, mortar = y % 4 === 3 || (x + off) % 8 === 7;
      const n = rnd() * 18;
      return mortar ? RGB(70, 64, 60) : RGB(110 + n, 70 + n * 0.6, 52 + n * 0.5);
    }),
    "B": (() => {
      const a = tex((x, y) => {
        const n = rnd() * 8, mortar = y % 4 === 3 || (x + (y >> 2) % 2 * 4) % 8 === 7;
        return mortar ? RGB(8, 8, 10) : RGB(22 + n, 20 + n, 26 + n);
      });
      const cols = ["#ff3fa4", "#39ffb6", "#ffd23f", "#8a5cff", "#f3e9ff"];
      for (let k = 0; k < 4; k++) {
        const fx = Math.floor(rnd() * 24), fy = 4 + Math.floor(rnd() * 18), c = hex(cols[k % 5]);
        for (let y = fy; y < fy + 8; y++) for (let x = fx; x < fx + 6; x++) a[y * T + x] = x === fx || y === fy || rnd() < 0.25 ? c : RGB(30, 26, 36);
      }
      return a;
    })(),
    "K": tex((x, y) => {
      if (y >= 14 && y < 16) return RGB(80, 240, 255);
      if (y >= 16 && y < 18) return RGB(40, 120, 140);
      if (y < 14) {
        const bottle = x % 4 === 1 && y > 4;
        return bottle ? y < 7 ? RGB(200, 200, 210) : [RGB(40, 140, 60), RGB(160, 90, 30), RGB(60, 60, 160)][(x >> 2) % 3] : RGB(40, 24, 50);
      }
      if (y < 17) return RGB(200, 160, 90);
      return RGB(70 + (x % 6 === 0 ? -20 : 0), 40, 24);
    }),
    "G": tex((x, y) => {
      const n = rnd() * 40;
      return rnd() < 0.08 ? RGB(255, 120, 180) : RGB(30 + n * 0.4, 110 + n, 40 + n * 0.4);
    }),
    "L": tex((x, y) => {
      const slat = x % 6 < 4 && y % 8 !== 7;
      return slat ? RGB(90 + x % 6 * 6, 58, 36) : RGB(16, 12, 10);
    }),
    "U": tex((x, y) => {
      const step2 = Math.floor(y / 4);
      const edge = y % 4 === 0;
      if (x < 2 || x > 29) return RGB(200, 180, 60);
      if (y < 10 && x > 10 && x < 22) {
        const tri = y - 1 > Math.abs(x - 16) * 1.1;
        return tri ? RGB(255, 210, 60) : RGB(20, 18, 24);
      }
      return edge ? RGB(255, 210, 60) : RGB(60 + step2 * 8, 56 + step2 * 8, 64 + step2 * 8);
    }),
    "N": tex((x, y) => {
      const step2 = Math.floor(y / 4);
      const edge = y % 4 === 3;
      if (x < 2 || x > 29) return RGB(60, 220, 170);
      if (y < 10 && x > 10 && x < 22) {
        const tri = 9 - y > Math.abs(x - 16) * 1.1;
        return tri ? RGB(60, 255, 180) : RGB(20, 18, 24);
      }
      return edge ? RGB(60, 255, 180) : RGB(120 - step2 * 10, 110 - step2 * 10, 120 - step2 * 10);
    }),
    "P": tex((x, y) => {
      const c1 = Math.hypot(x - 16, y - 9), c2 = Math.hypot(x - 16, y - 23);
      if (c1 < 6 || c2 < 6) return c1 < 2 || c2 < 2 ? RGB(90, 90, 100) : RGB(35, 35, 40);
      return x === 0 || x === 31 ? RGB(60, 60, 66) : RGB(14, 14, 16);
    }),
    "D": tex((x, y) => {
      if (y > 18) return RGB(20, 10, 30);
      if (y > 14) return RGB(140, 60, 220);
      const d1 = Math.hypot(x - 9, y - 8), d2 = Math.hypot(x - 23, y - 8);
      if (d1 < 5 || d2 < 5) return d1 < 1.5 || d2 < 1.5 ? RGB(200, 200, 200) : RGB(30, 30, 30);
      return RGB(50, 40, 60);
    }),
    "F": tex((x, y) => {
      const n = rnd() * 16;
      const ivy = rnd() < (y > 10 ? 0.45 : 0.15);
      if (ivy) return RGB(30, 80 + n * 2, 34);
      const mortar = y % 4 === 3 || (x + (y >> 2) % 2 * 4) % 8 === 7;
      return mortar ? RGB(60, 58, 56) : RGB(90 + n, 82 + n, 74 + n);
    }),
    "W": tex((x, y) => {
      if (x < 2 || x > 29 || y < 2 || y > 29 || x === 15 || y === 15) return RGB(60, 50, 50);
      return rnd() < 0.06 ? RGB(255, 200, 120) : RGB(10, 14, 34);
    }),
    "E": tex((x, y) => {
      if (y < 8 && x > 6 && x < 26) return y > 1 && y < 7 && x > 8 && x < 24 ? RGB(40, 220, 90) : RGB(20, 60, 30);
      if (x < 4 || x > 27) return RGB(40, 40, 44);
      return x === 22 && y > 16 && y < 20 ? RGB(220, 200, 90) : RGB(150, 24, 30);
    })
  };
  TEX.k = TEX.K.slice();
  for (let y = 2; y < 14; y++) for (let x = 10; x < 22; x++) {
    const head = Math.hypot(x - 16, y - 5) < 3.2, body = y > 8 && x > 11 && x < 21;
    if (head) TEX.k[y * T + x] = RGB(234, 180, 143);
    else if (body) TEX.k[y * T + x] = RGB(12, 12, 14);
    if (y === 4 && (x === 15 || x === 17)) TEX.k[y * T + x] = RGB(0, 0, 0);
  }
  TEX.U = stairTex(true);
  TEX.N = stairTex(false);
  seed = 5;
  const FLOORS = [];
  {
    const g = grid(20, 16);
    carve(g, 2, 2, 9, 6, ".", "B");
    carve(g, 4, 3, 5, 3, "d");
    for (const x of [5, 6, 7]) set(g, x, 1, "D");
    set(g, 1, 3, "P");
    set(g, 11, 3, "P");
    set(g, 1, 6, "P");
    for (const x of [2, 3, 4, 5, 6, 7, 8]) set(g, x, 8, x === 5 ? "k" : "K");
    carve(g, 13, 2, 5, 6, "g", "G");
    set(g, 17, 4, "C");
    set(g, 17, 5, "C");
    carve(g, 11, 4, 2, 1, ".");
    carve(g, 9, 8, 2, 3, ".", "B");
    carve(g, 6, 11, 6, 2, ".", "B");
    set(g, 5, 11, "K");
    carve(g, 6, 13, 5, 2, "q", "B");
    set(g, 7, 15, "E");
    set(g, 8, 15, "E");
    set(g, 12, 11, "U");
    FLOORS.push({ name: "GROUND", g });
  }
  {
    const g = grid(20, 14);
    carve(g, 2, 2, 7, 5, ".", "B");
    carve(g, 3, 3, 5, 3, "d");
    for (const x of [4, 5, 6]) set(g, x, 1, "D");
    set(g, 9, 2, "P");
    set(g, 1, 2, "P");
    carve(g, 9, 4, 2, 1, ".");
    carve(g, 11, 2, 5, 5, "w", "L");
    for (const x of [2, 3, 4]) set(g, x, 7, x === 3 ? "k" : "K");
    carve(g, 6, 7, 1, 3, ".", "B");
    carve(g, 6, 10, 6, 2, ".", "B");
    set(g, 12, 10, "N");
    set(g, 5, 10, "U");
    FLOORS.push({ name: "MIDDLE", g });
  }
  {
    const g = grid(18, 12);
    carve(g, 2, 2, 12, 5, "o", "B");
    carve(g, 6, 3, 4, 3, "d");
    for (const y of [3, 4, 5]) set(g, 1, y, y === 4 ? "k" : "K");
    for (const x of [4, 7, 10, 12]) set(g, x, 1, "W");
    carve(g, 15, 2, 2, 5, "w", "L");
    carve(g, 14, 3, 1, 1, "o");
    carve(g, 11, 7, 1, 1, "o");
    carve(g, 10, 8, 4, 2, "o", "B");
    set(g, 14, 8, "N");
    for (const x of [5, 6, 7, 8, 9]) set(g, x, 7, "V");
    for (const x of [4, 5, 6, 7, 8]) {
      set(g, x, 8, "V");
      set(g, x, 9, "B");
    }
    set(g, 4, 7, "B");
    FLOORS.push({ name: "LOFT", g });
  }
  const SOLID = (ch) => "#BKkPDGLWEUNVC".includes(ch);
  const OUTSIDE = (ch) => ch === "g" || ch === "w";
  buildTrails();
  const R = (g, c, x, y, w, h) => {
    g.fillStyle = c;
    g.fillRect(x, y, w, h);
  };
  seed = 9;
  const SPR = {
    raven: person({ hairStyle: "long", top: "#140a18", skirt: "#1a0c1e", corset: "#3a0a18", lips: "#6a0018", legs: "#1a1a1a", fish: true }),
    neon: person({ hairStyle: "falls", falls: "#ff3fa4", goggles: "#39ffb6", top: "#0b0b0b", skirt: "#141414", fluffy: "#ff3fa4", lips: "#1a1a1a" }),
    vex: person({ hairStyle: "bob", hair: "#c4001c", top: "#1b1b1b", bottom: "#202020", boots: "#050505", lips: "#000", tee: "#2a2a2a" }),
    lydia: person({ hairStyle: "back", hair: "#18111a", top: "#2a0c3a", skirt: "#2a0c3a", badge: true, lips: "#7a1040", fish: true }),
    lilith: person({ hairStyle: "long", hair: "#e8e8f0", top: "#0e0e0e", skirt: "#0e0e0e", corset: "#5a0a2a", lips: "#2a0010" }),
    ivy: person({ hairStyle: "back", hair: "#0b0b0d", top: "#101010", bottom: "#101010", fish: true, lips: "#000", coat: "#1d1d22" }),
    morticia: person({ hairStyle: "long", top: "#3a1050", skirt: "#2a0838", corset: "#6a2a8a", lips: "#7a0030" }),
    belle: person({ hairStyle: "bob", hair: "#3a1a4a", top: "#0d0d0d", skirt: "#1d0d2d", lips: "#5a0f24" }),
    morgan: person({ hairStyle: "long", hair: "#3a2a1a", top: "#151515", bottom: "#2a3a5a", tee: "#555", lips: "#6a2020", boots: "#111" }),
    clara: person({ hairStyle: "back", hair: "#0a0a0a", top: "#0c0c0c", skirt: "#141414", corset: "#2a2a2a", lips: "#8a0018", fish: true }),
    robyn: person({ hairStyle: "back", hair: "#1a0a14", top: "#1a1a1a", bottom: "#1a1a1a", coat: "#222", lips: "#a0102a" }),
    bf: person({ hairStyle: "spiky", hair: "#111", top: "#0a0a0a", bottom: "#0a0a0a", coat: "#141414", skin: "#e0c8b8", lips: "#4a3a3a" }),
    nathan: person({ hairStyle: "spiky", hair: "#2b1b10", top: "#151519", bottom: "#151519", coat: "#0e0e12", shirt: "#e6e6e6", skin: "#eab48f", lips: "#a3412e" }),
    adz: person({ hairStyle: "long", hair: "#9a6a35", top: "#1d1d1d", bottom: "#3a5a92", tee: "#3a3a3a", skin: "#eab48f", lips: "#a3412e" }),
    adam: person({ hairStyle: "curly", hair: "#3b2314", top: "#151519", bottom: "#151519", shirt: "#f2c81e", skin: "#eab48f", lips: "#a3412e" }),
    goth1: person({ hairStyle: "spiky", hair: "#0a0a0a", top: "#0a0a0a", bottom: "#0a0a0a", coat: "#121212", hat: true }),
    goth2: person({ hairStyle: "falls", falls: "#39ffb6", goggles: "#ff3fa4", top: "#0b0b0b", bottom: "#0b0b0b", fluffy: "#39ffb6" }),
    stall: sprite(32, 64, (g) => {
      R(g, "#3a2a4a", 0, 34, 32, 6);
      R(g, "#222", 2, 40, 3, 24);
      R(g, "#222", 27, 40, 3, 24);
      for (let i = 0; i < 5; i++) R(g, ["#111", "#3a0a18", "#2a0c3a", "#111", "#5a0a2a"][i], 3 + i * 5.5, 18, 5, 16);
      R(g, "#555", 0, 16, 32, 2);
      R(g, "#ff3fa4", 4, 42, 24, 6);
    }),
    bbq: sprite(32, 64, (g) => {
      R(g, "#333", 6, 40, 20, 8);
      R(g, "#222", 9, 48, 2, 16);
      R(g, "#222", 21, 48, 2, 16);
      R(g, "#ff7a20", 8, 38, 16, 3);
      for (let i = 0; i < 6; i++) R(g, "#aaa8", 10 + i * 2, 18 + i % 3 * 5, 2, 16);
    }),
    sofa: sprite(32, 64, (g) => {
      R(g, "#3a1a1a", 1, 44, 30, 12);
      R(g, "#4a2020", 1, 36, 30, 10);
      R(g, "#3a1a1a", 0, 40, 4, 16);
      R(g, "#3a1a1a", 28, 40, 4, 16);
    }),
    column: sprite(32, 64, (g) => {
      R(g, "#2a2a30", 13, 0, 6, 64);
      R(g, "#45454f", 14, 0, 1, 64);
      R(g, "#15151a", 12, 0, 1, 64);
      R(g, "#15151a", 19, 0, 1, 64);
    }),
    bench: sprite(32, 64, (g) => {
      R(g, "#4a2c1a", 0, 46, 32, 5);
      R(g, "#2a180e", 2, 51, 3, 13);
      R(g, "#2a180e", 27, 51, 3, 13);
      R(g, "#3a2214", 0, 34, 32, 4);
    }),
    barsign: sprite(32, 64, (g) => {
      R(g, "#0a0a0a", 4, 2, 24, 9);
      g.font = "7px monospace";
      g.fillStyle = "#5ff0ff";
      g.fillText("BAR", 8, 9);
      R(g, "#333", 15, 11, 1, 6);
    }),
    discoball: sprite(32, 64, (g) => {
      R(g, "#666", 15, 0, 1, 6);
      g.fillStyle = "#ccc";
      g.beginPath();
      g.arc(16, 11, 6, 0, 7);
      g.fill();
      for (let i = 0; i < 12; i++) R(g, i % 2 ? "#fff" : "#8af", 11 + i % 4 * 3, 7 + Math.floor(i / 4) * 3, 2, 2);
    }),
    hightable: sprite(32, 64, (g) => {
      R(g, "#111", 8, 36, 16, 3);
      R(g, "#222", 15, 39, 2, 22);
      R(g, "#222", 10, 61, 12, 3);
      R(g, "#c0a040", 12, 31, 3, 5);
    }),
    bunting: sprite(32, 64, (g) => {
      g.strokeStyle = "#ddd";
      g.beginPath();
      g.moveTo(0, 4);
      g.quadraticCurveTo(16, 12, 32, 4);
      g.stroke();
      ["#ff3fa4", "#ffd23f", "#39ffb6", "#8a5cff", "#ff7a20"].forEach((c, i) => {
        g.fillStyle = c;
        g.beginPath();
        const x = 2 + i * 6, y = 5 + (i === 2 ? 3 : i % 2 ? 2 : 0);
        g.moveTo(x, y);
        g.lineTo(x + 5, y);
        g.lineTo(x + 2.5, y + 6);
        g.fill();
      });
    }),
    up: sprite(32, 64, (g) => {
      R(g, "#ffd23f", 1, 2, 30, 20);
      R(g, "#111", 3, 4, 26, 16);
      g.fillStyle = "#ffd23f";
      g.beginPath();
      g.moveTo(16, 5);
      g.lineTo(23, 12);
      g.lineTo(9, 12);
      g.fill();
      g.font = "6px monospace";
      g.fillText("UP", 11, 19);
      R(g, "#555", 15, 22, 2, 42);
    }),
    down: sprite(32, 64, (g) => {
      R(g, "#39ffb6", 1, 2, 30, 20);
      R(g, "#111", 3, 4, 26, 16);
      g.fillStyle = "#39ffb6";
      g.beginPath();
      g.moveTo(16, 12);
      g.lineTo(23, 5);
      g.lineTo(9, 5);
      g.fill();
      g.font = "6px monospace";
      g.fillText("DOWN", 9, 19);
      R(g, "#555", 15, 22, 2, 42);
    })
  };
  const GIRLS = {
    vex: { name: "VEX", clue: "the Midnight Mass isn\u2019t on this floor. Go up." },
    raven: { name: "RAVEN", clue: "the barman at the very top hides the good stuff." },
    morgan: { name: "MORGAN", clue: "Midnight Mass comes in a black can." },
    lydia: { name: "LYDIA", clue: "look for the can with the glowing star." },
    lilith: { name: "LILITH", clue: "it\u2019s near the top, like all good things." },
    neon: { name: "NEON", clue: "THE MIDNIGHT MASS\u2019S ON THE TOP FLOOR!", shout: true },
    ivy: { name: "IVY", clue: "follow the bleeps. They get faster when you\u2019re close." },
    morticia: { name: "MORTICIA", clue: "the Mass is kept behind a bar." },
    clara: { name: "CLARA", clue: "ask the bouncers nothing. Just keep climbing." },
    robyn: { name: "ROBYN", clue: "8.8 percent. You can\u2019t miss it." },
    belle: { name: "BELLE", clue: "top floor, behind the bar. Quick, before my boyfriend turns round." }
  };
  const QB = {
    easy: [
      ["Which Nirvana album has a baby swimming on the cover?", [["Nevermind", "Nevermind. Obviously.", 1], ["In Utero", "That one\u2019s got an angel on it.", 0], ["Bleach", "Bleach is the first one. No baby.", 0]]],
      ["Who sings for Iron Maiden?", [["Bruce Dickinson", "Up the Irons!", 1], ["Bruce Forsyth", "Nice to see you. Wrong.", 0], ["Bruce Springsteen", "Born in the wrong band.", 0]]],
      ["Who was Black Sabbath\u2019s original singer?", [["Ozzy Osbourne", "The Prince of Darkness. Correct.", 1], ["Ronnie James Dio", "He came later. 1979.", 0], ["Gareth, after six Stellas", "He does sing after six Stellas. Not for Sabbath.", 0]]],
      ["What\u2019s Iron Maiden\u2019s skeleton mascot called?", [["Eddie", "Eddie! Correct.", 1], ["Vic Rattlehead", "That\u2019s Megadeth. Get out of my pit.", 0], ["Snaggletooth", "That\u2019s Mot\xF6rhead\u2019s. So close, so far.", 0]]],
      ["What year does Marty McFly go back to?", [["1955", "Great Scott, correct.", 1], ["1985", "That\u2019s where he starts, genius.", 0], ["2015", "That\u2019s the sequel. Hoverboards. No.", 0]]],
      ["Which band made the Black Album in 1991?", [["Metallica", "Metallica. Correct.", 1], ["Megadeth", "Close, but no.", 0], ["Slayer", "Slayer would never do a ballad.", 0]]],
      ["Robert Smith sings for which band?", [["The Cure", "The Cure. Lipstick and all.", 1], ["The Damned", "Wrong. And damned.", 0], ["The Cult", "That\u2019s Ian Astbury.", 0]]],
      ["Slash played guitar in which band?", [["Guns N\u2019 Roses", "Top hat says yes.", 1], ["Aerosmith", "That\u2019s Joe Perry.", 0], ["M\xF6tley Cr\xFCe", "That\u2019s Mick Mars.", 0]]],
      ["What does Lars Ulrich play in Metallica?", [["Drums", "Drums. Loudly.", 1], ["Bass", "That\u2019s the other guy.", 0], ["Keyboards", "Metallica? Keyboards? No.", 0]]],
      ["Billy Corgan sings for which band?", [["The Smashing Pumpkins", "Zero shirt. Correct.", 1], ["Placebo", "That\u2019s Brian Molko.", 0], ["Garbage", "That\u2019s Shirley Manson.", 0]]],
      ["Which film has Doc Brown and a time-travelling DeLorean?", [["Back to the Future", "Where we\u2019re going, we don\u2019t need roads.", 1], ["Ghostbusters", "Wrong car.", 0], ["Gremlins", "No. Don\u2019t feed it after midnight.", 0]]],
      ["Which band did Dave Grohl start after Nirvana?", [["Foo Fighters", "Foo Fighters. Correct.", 1], ["Queens of the Stone Age", "He only drummed for them.", 0], ["Pearl Jam", "Wrong side of Seattle.", 0]]]
    ],
    medium: [
      ["Who played drums on Nirvana\u2019s Nevermind?", [["Dave Grohl", "Dave Grohl. Correct.", 1], ["Kurt Cobain", "He was a bit busy singing.", 0], ["Krist Novoselic", "Bass. Very tall bass.", 0]]],
      ["Nirvana played The Man Who Sold the World on MTV Unplugged. Whose song is it?", [["David Bowie", "Bowie, 1970. Correct.", 1], ["Neil Young", "Good guess. Wrong.", 0], ["Lou Reed", "Nope. Walk on the wild side.", 0]]],
      ["Depeche Mode come from which town?", [["Basildon", "Basildon. Essex! Correct.", 1], ["Chelmsford", "That\u2019s Nitzer Ebb.", 0], ["D\xFCsseldorf", "That\u2019s Kraftwerk.", 0]]],
      ["Which AC/DC album was Brian Johnson\u2019s first?", [["Back in Black", "Yes! 1980.", 1], ["Highway to Hell", "That was Bon Scott\u2019s last. Respect the dead.", 0], ["Let There Be Rock", "Way too early.", 0]]],
      ["Which Smashing Pumpkins album was the double?", [["Mellon Collie and the Infinite Sadness", "Correct, 1995.", 1], ["Siamese Dream", "Single disc. Great album though.", 0], ["Gish", "Their first. Not a double.", 0]]],
      ["Which Cure album has Lovesong and Pictures of You?", [["Disintegration", "Disintegration, 1989. Perfect.", 1], ["Pornography", "Too bleak, even for me.", 0], ["Seventeen Seconds", "Earlier. No.", 0]]],
      ["Which Joy Division album has white lines on a black cover?", [["Unknown Pleasures", "Joy Division, 1979. Lovely.", 1], ["Closer", "Closer has the tomb on the cover.", 0], ["Substance", "That\u2019s a compilation. Sad.", 0]]],
      ["Rooster is on which Alice in Chains album?", [["Dirt", "Dirt, 1992. Correct.", 1], ["Facelift", "Facelift was the first one.", 0], ["Jar of Flies", "That\u2019s the acoustic EP.", 0]]],
      ["Who sang for Alice in Chains?", [["Layne Staley", "Layne. Correct.", 1], ["Chris Cornell", "That\u2019s Soundgarden.", 0], ["Scott Weiland", "That\u2019s Stone Temple Pilots.", 0]]],
      ["Marilyn Manson\u2019s real name is Brian what?", [["Warner", "Brian Warner. Correct.", 1], ["Molko", "That\u2019s the Placebo one.", 0], ["Johnson", "That\u2019s the AC/DC one.", 0]]],
      ["Which city are Black Sabbath from?", [["Birmingham", "Brum. Correct.", 1], ["Manchester", "Wrong city.", 0], ["Sheffield", "That\u2019s Def Leppard.", 0]]],
      ["How fast does the DeLorean have to go to time travel?", [["88 miles per hour", "Eighty-eight. Correct.", 1], ["77 miles per hour", "You\u2019d still be in 1985.", 0], ["121 miles per hour", "That\u2019s the gigawatts, not the speed.", 0]]]
    ],
    hard: [
      ["Who produced Nirvana\u2019s In Utero?", [["Steve Albini", "Albini. Correct.", 1], ["Butch Vig", "He did Nevermind.", 0], ["Rick Rubin", "Wrong beard.", 0]]],
      ["What was Bauhaus\u2019s first single?", [["Bela Lugosi\u2019s Dead", "1979. The undead salute you.", 1], ["Dark Entries", "Close. Second.", 0], ["She\u2019s in Parties", "Far too late.", 0]]],
      ["What was Siouxsie and the Banshees\u2019 first single?", [["Hong Kong Garden", "1978. You know your stuff.", 1], ["Spellbound", "Brilliant song. Not the first.", 0], ["Cities in Dust", "That\u2019s 1985. No.", 0]]],
      ["Which Sisters of Mercy album came out in 1985?", [["First and Last and Always", "Right!", 1], ["Floodland", "That\u2019s 1987.", 0], ["Vision Thing", "No. 1990.", 0]]],
      ["Which label put out Nirvana\u2019s first album, Bleach?", [["Sub Pop", "Sub Pop, Seattle. Correct.", 1], ["Geffen", "That was later.", 0], ["SST", "Wrong label.", 0]]],
      ["Who sang for Iron Maiden before Bruce Dickinson?", [["Paul Di\u2019Anno", "Di\u2019Anno. Correct.", 1], ["Blaze Bayley", "He came after Bruce.", 0], ["Rob Halford", "That\u2019s Judas Priest.", 0]]],
      ["Who replaced Ozzy in Black Sabbath in 1979?", [["Ronnie James Dio", "Dio. Horns up.", 1], ["Ian Gillan", "That was 1983.", 0], ["Tony Martin", "That was later still.", 0]]],
      ["Which Depeche Mode album has Personal Jesus and Enjoy the Silence?", [["Violator", "Violator, 1990. Correct.", 1], ["Music for the Masses", "Earlier. No.", 0], ["Songs of Faith and Devotion", "That came after.", 0]]],
      ["Which Smashing Pumpkins album came first?", [["Gish", "Gish, 1991. Correct.", 1], ["Siamese Dream", "That was 1993.", 0], ["Pisces Iscariot", "B-sides. Later.", 0]]],
      ["Who sang for Bauhaus?", [["Peter Murphy", "Peter Murphy. Correct.", 1], ["Andrew Eldritch", "That\u2019s the Sisters.", 0], ["Ian Astbury", "That\u2019s The Cult.", 0]]],
      ["Which Alice in Chains EP has No Excuses on it?", [["Jar of Flies", "Jar of Flies, 1994. Correct.", 1], ["Sap", "The other acoustic one.", 0], ["We Die Young", "That\u2019s a single.", 0]]],
      ["At the start of Back to the Future, what\u2019s the mall called?", [["Twin Pines Mall", "Twin Pines. Correct.", 1], ["Lone Pine Mall", "That\u2019s after Marty runs over a pine.", 0], ["Hill Valley Mall", "Nice try.", 0]]]
    ]
  };
  let qBank = [], qNext = 0;
  dealQuestions();
  const ENTS = [
    // ground floor: metal
    { f: 0, x: 4, y: 7.4, kind: "raven", girl: "raven" },
    { f: 0, x: 6.5, y: 4.5, kind: "vex", girl: "vex" },
    { f: 0, x: 9.6, y: 3, kind: "morgan", girl: "morgan" },
    { f: 0, x: 3.5, y: 4, kind: "column" },
    { f: 0, x: 9.5, y: 6, kind: "column" },
    { f: 0, x: 3.5, y: 6.5, kind: "column" },
    { f: 0, x: 5.2, y: 3.6, kind: "goth1" },
    { f: 0, x: 8, y: 5.4, kind: "goth1" },
    { f: 0, x: 6.5, y: 7.6, kind: "barsign" },
    // garden
    { f: 0, x: 14.5, y: 2.7, kind: "stall" },
    { f: 0, x: 16.8, y: 2.7, kind: "stall" },
    { f: 0, x: 15.5, y: 3.6, kind: "lydia", girl: "lydia" },
    { f: 0, x: 17, y: 6.8, kind: "bbq" },
    { f: 0, x: 15.8, y: 6.6, kind: "lilith", girl: "lilith" },
    { f: 0, x: 13.6, y: 5.2, kind: "bench" },
    { f: 0, x: 15.5, y: 5, kind: "bunting" },
    { f: 0, x: 11.4, y: 11.5, kind: "up" },
    { f: 0, x: 10.4, y: 13.6, kind: "stall" },
    { f: 0, x: 6.4, y: 13.5, kind: "bf", door: true },
    { f: 0, x: 6.4, y: 11.4, kind: "goth2" },
    // middle floor: synths
    { f: 1, x: 5.5, y: 4.5, kind: "neon", girl: "neon" },
    { f: 1, x: 4, y: 3.6, kind: "goth2" },
    { f: 1, x: 7.2, y: 5.4, kind: "goth2" },
    { f: 1, x: 3.5, y: 6.4, kind: "barsign" },
    // terrace
    { f: 1, x: 13.5, y: 4.5, kind: "discoball" },
    { f: 1, x: 12.2, y: 3, kind: "hightable" },
    { f: 1, x: 14.8, y: 6, kind: "hightable" },
    { f: 1, x: 14.5, y: 3.2, kind: "ivy", girl: "ivy" },
    { f: 1, x: 11.4, y: 10.5, kind: "down" },
    { f: 1, x: 6.6, y: 10.5, kind: "up" },
    // loft: trad goth
    { f: 2, x: 3.5, y: 2.3, kind: "bench" },
    { f: 2, x: 5.5, y: 2.3, kind: "bench" },
    { f: 2, x: 9.5, y: 2.3, kind: "bench" },
    { f: 2, x: 11.5, y: 2.3, kind: "bench" },
    { f: 2, x: 3.5, y: 6.7, kind: "bench" },
    { f: 2, x: 11.5, y: 6.7, kind: "bench" },
    { f: 2, x: 12.8, y: 6.7, kind: "bench" },
    { f: 2, x: 3.6, y: 5.9, kind: "morticia", girl: "morticia" },
    { f: 2, x: 7.5, y: 4.4, kind: "clara", girl: "clara" },
    { f: 2, x: 11, y: 3, kind: "robyn", girl: "robyn" },
    { f: 2, x: 12.4, y: 5.6, kind: "belle", girl: "belle" },
    { f: 2, x: 13.2, y: 6.2, kind: "bf" },
    { f: 2, x: 2.4, y: 4, kind: "barsign" },
    { f: 2, x: 8.6, y: 3.6, kind: "goth1" },
    { f: 2, x: 6.6, y: 5.3, kind: "goth2" },
    { f: 2, x: 13.4, y: 8.5, kind: "down" },
    { f: 2, x: 15.5, y: 2.8, kind: "hightable" },
    { f: 2, x: 15.6, y: 5.6, kind: "bench" },
    { f: 2, x: 16.2, y: 4.4, kind: "goth1" }
  ];
  const PALS = [
    { f: 0, x: 8, y: 7.4, who: "adz", line: "Metal girls test you. Know your Eddie from your Vic Rattlehead. And Back in Black was Brian Johnson\u2019s first." },
    { f: 1, x: 8.5, y: 10.6, who: "nathan", line: "Rooster\u2019s on Dirt. Bauhaus started with Bela Lugosi\u2019s Dead. You\u2019re welcome." },
    { f: 2, x: 4.6, y: 3.2, who: "adam", line: "Mellon Collie was the double album. Also, Marty goes back to 1955. Obviously." }
  ];
  const GOTHLINES = [
    ["Slayer AND Sepultura in one night. My neck is finished.", "Metallica went soft after the Black Album. Fight me.", "I came for the riffs. Leave me alone."],
    ["VNV Nation next. Do NOT stand in front of me.", "Front 242 invented this. Look it up.", "Kraftwerk were first. Everyone else is a copy."],
    ["The Sisters were better before Floodland. Discuss.", "Bauhaus did it first. Always.", "Fields of the Nephilim. Dusty cowboy hats. Respect."]
  ];
  const NAMES = { adam: "ADAM", adz: "ADZ", nathan: "NATHAN" };
  const GOAL = 4;
  const STARSPOTS = [
    { f: 2, x: 2.6, y: 5.6, where: "the Loft bar" },
    { f: 0, x: 16.6, y: 3.4, where: "the garden stalls" },
    { f: 1, x: 5.5, y: 2.5, where: "the DJ booth on the synth floor" },
    { f: 2, x: 15.6, y: 3.4, where: "the roof terrace" },
    { f: 0, x: 6.4, y: 12.3, where: "the cloakroom" },
    { f: 1, x: 14.5, y: 5.8, where: "the terrace" }
  ];
  const FLOORWORD = ["ground floor", "middle floor", "Loft"];
  let star = STARSPOTS[0], gotStar = false, radarA = 0, radarBeep = 0;
  let state = "select", who = "adam", frame = 0;
  let P = { f: 0, x: 8, y: 14.4, a: -Math.PI / 2 };
  let floorPass = [false, false, false], gateT = 0, hadBeer = false, bumbled = false, serveX = 5.5, serveTo = 5.5, serveWait = 0, barMissT = 0, showMap = false, conf = 70, cash = 30, numbers = [], tried = {}, mins = 22 * 60, talk = null, msg = "", msgT = 0, face = "n", faceT = 0, endWhy = "", tLeft = 0, bonusT = 0;
  const EGG_D = { easy: { start: 60, bonus: 3, wrong: 22, hints: true, lives: 0 }, medium: { start: 50, bonus: 3, wrong: 26, hints: false, lives: 3 }, hard: { start: 45, bonus: 2, wrong: 32, hints: false, lives: 2 } }[(() => {
    try {
      return localStorage.getItem("henshaws_diff");
    } catch (_) {
      return null;
    }
  })()] || { start: 60, bonus: 3, wrong: 22, hints: false };
  let lastWrongT = 0, lives = 0, snubbed = false;
  const T_START = EGG_D.start * 60, T_BONUS = EGG_D.bonus * 60 * 60, T_FIRST = EGG_D.bonus * 60 * 60;
  const key = { f: 0, b: 0, l: 0, r: 0, sl: 0, sr: 0 };
  let hold = null;
  const holdQ = [];
  const domEl = (id, css) => {
    let el = document.getElementById(id);
    if (!el) {
      el = document.createElement("div");
      el.id = id;
      document.body.appendChild(el);
    }
    return el;
  };
  const SUBCOL = { ADAM: "#ffd23f", ADZ: "#7fe3ff", NATHAN: "#c9a2ff" };
  const subQ = [];
  let subOn = false, subBusy = 0, subT = 0, missionText = "";
  const subDur = (l) => Math.min(6.5, Math.max(2.2, 1.3 + l.split(/\s+/).length * 0.36));
  const unq = (l) => l.replace(/^\u201c([\s\S]*)\u201d$/, "$1");
  const bannerQ = [];
  let bannerOn = false;
  const map = { ArrowUp: "f", KeyW: "f", ArrowDown: "b", KeyS: "b", ArrowLeft: "l", ArrowRight: "r", KeyA: "l", KeyD: "r" };
  addEventListener("keydown", (e) => {
    if (map[e.code]) {
      key[map[e.code]] = 1;
      e.preventDefault();
    }
    if (e.code === "Space" || e.code === "Enter" || e.code === "KeyE") {
      e.preventDefault();
      use();
    }
    if ((e.code === "KeyQ" || e.code === "ShiftLeft") && !e.repeat) turnRound();
    const n = { Digit1: 0, Digit2: 1, Digit3: 2, Numpad1: 0, Numpad2: 1, Numpad3: 2 }[e.code];
    if (n !== void 0) choose2(n);
  });
  let camMode = "fp";
  try {
    camMode = localStorage.getItem("henshaws_cam") || "fp";
  } catch (e) {
  }
  const viewBtn = document.createElement("button");
  viewBtn.id = "viewBtn";
  viewBtn.style.cssText = 'position:fixed;z-index:9;top:calc(50px + env(safe-area-inset-top));right:8px;font:9px "Press Start 2P",monospace;color:#f3e9ff;background:#07060ccc;border:2px solid #ffffff50;border-radius:10px;padding:8px 10px;touch-action:manipulation';
  const viewLab = () => {
    viewBtn.textContent = "\u{1F441} VIEW: " + (camMode === "fp" ? "EYES" : "ABOVE");
  };
  let camA = 0, jx = 0, jy = 0;
  if (matchMedia("(pointer: coarse)").matches) viewBtn.style.display = "none";
  viewBtn.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    e.stopPropagation();
    toggleView();
  });
  viewBtn.addEventListener("click", (e) => e.stopPropagation());
  viewLab();
  document.body.appendChild(viewBtn);
  setInterval(() => {
    viewBtn.style.display = state === "play" && !talk && !matchMedia("(pointer: coarse)").matches ? "block" : "none";
  }, 250);
  addEventListener("keydown", (e) => {
    if (e.code === "KeyC" && !e.repeat && state === "play") toggleView();
  });
  addEventListener("pointerdown", (e) => {
    if (showMap && !(e.target.closest && e.target.closest("#watch64,#watchBtn64"))) showMap = false;
  }, true);
  addEventListener("keydown", (e) => {
    if (e.code === "KeyM" || e.code === "Tab") {
      e.preventDefault();
      if (state === "play") showMap = !showMap;
    }
  });
  addEventListener("keyup", (e) => {
    if (map[e.code]) key[map[e.code]] = 0;
  });
  document.querySelectorAll(".b").forEach((b) => {
    const k = b.dataset.k;
    const on = (e) => {
      e.preventDefault();
      b.classList.add("on");
      if (k === "u") use();
      else if (k === "t") turnRound();
      else if (k === "m") {
        if (state === "play") showMap = !showMap;
      } else key[k] = 1;
    };
    const off = (e) => {
      e.preventDefault();
      b.classList.remove("on");
      if (k !== "u" && k !== "m" && k !== "t") key[k] = 0;
    };
    b.addEventListener("pointerdown", on);
    b.addEventListener("pointerup", off);
    b.addEventListener("pointercancel", off);
    b.addEventListener("pointerleave", off);
  });
  {
    const joy = document.getElementById("joy"), knob = document.getElementById("knob");
    let id = null, cx0 = 0, cy0 = 0;
    const mv = (e) => {
      let dx = (e.clientX - cx0) / 42, dy = (e.clientY - cy0) / 42;
      const l = Math.hypot(dx, dy);
      if (l > 1) {
        dx /= l;
        dy /= l;
      }
      jx = dx;
      jy = dy;
      knob.style.transform = `translate(${dx * 32}px,${dy * 32}px)`;
    };
    if (joy) {
      joy.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        id = e.pointerId;
        joy.setPointerCapture(id);
        const r = joy.getBoundingClientRect();
        cx0 = r.left + r.width / 2;
        cy0 = r.top + r.height / 2;
        mv(e);
      });
      joy.addEventListener("pointermove", (e) => {
        if (e.pointerId === id) mv(e);
      });
      const end = (e) => {
        if (e.pointerId !== id) return;
        id = null;
        jx = jy = 0;
        knob.style.transform = "";
      };
      joy.addEventListener("pointerup", end);
      joy.addEventListener("pointercancel", end);
    }
  }
  cv.addEventListener("pointerdown", (e) => {
    if (hold && state === "play") {
      hold = holdQ.shift() || null;
      return;
    }
    const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * W2, y = (e.clientY - r.top) / r.height * H;
    if (state === "select") {
      choose2(Math.max(0, Math.min(2, Math.floor((x - cardOff()[0] - 40) / 80))));
      return;
    }
    if (state === "end") {
      state = "select";
      choose2(2);
      return;
    }
    if (talk && talk.step === 0) {
      talk.opts.forEach((o, i) => {
        if (y >= o.y0 && y < o.y1) choose2(i);
      });
      return;
    }
    if (talk) {
      use();
      return;
    }
  });
  addEventListener("message", (e) => {
    if (e.data && e.data.chase === "won") endChase();
  });
  let ac = null;
  let beatT = 0, step = 0;
  let hintEl = null, hintNow = "";
  let autoE = null, hintSince = 0, outfitSaid = false;
  let missionTip = "";
  const FOV = 0.66;
  const GL3D = (() => {
    const isPhone = matchMedia("(pointer:coarse)").matches;
    const renderer = new THREE.WebGLRenderer({ antialias: !isPhone, powerPreference: "high-performance" });
    const wallClip = new THREE.Plane(new THREE.Vector3(0, -1, 0), 999);
    let PR = Math.min(devicePixelRatio || 1, isPhone ? 1.25 : 1.5);
    renderer.setPixelRatio(PR);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.9;
    renderer.shadowMap.enabled = !isPhone;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    const glc = renderer.domElement;
    glc.id = "gl";
    document.getElementById("stage").prepend(glc);
    const camera = new THREE.PerspectiveCamera(65, 2, 0.03, 40);
    const HEIGHT = [1.15, 1.3, 1.25];
    const EYE = 0.66;
    let composer, bloom, useBloom = true;
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    let s3 = 21;
    const r3 = () => (s3 = s3 * 16807 % 2147483647) / 2147483647;
    function canvas(n, draw2) {
      const c = document.createElement("canvas");
      c.width = c.height = n;
      const g = c.getContext("2d");
      draw2(g, n);
      return c;
    }
    function tex2(c, srgb = true, rep = 1) {
      const t = new THREE.CanvasTexture(c);
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(rep, rep);
      t.anisotropy = 4;
      if (srgb) t.colorSpace = THREE.SRGBColorSpace;
      return t;
    }
    function normalFrom(hc, strength = 3) {
      const n = hc.width, g = hc.getContext("2d"), d = g.getImageData(0, 0, n, n).data, out = g.createImageData(n, n), o = out.data;
      const H2 = (x, y) => d[((y + n) % n * n + (x + n) % n) * 4] / 255;
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        const dx = (H2(x + 1, y) - H2(x - 1, y)) * strength, dy = (H2(x, y + 1) - H2(x, y - 1)) * strength;
        const l = Math.hypot(dx, dy, 1), i = (y * n + x) * 4;
        o[i] = (-dx / l * 0.5 + 0.5) * 255;
        o[i + 1] = (dy / l * 0.5 + 0.5) * 255;
        o[i + 2] = (1 / l * 0.5 + 0.5) * 255;
        o[i + 3] = 255;
      }
      const c = document.createElement("canvas");
      c.width = c.height = n;
      c.getContext("2d").putImageData(out, 0, 0);
      return c;
    }
    function speckle(g, n, amt, count) {
      for (let i = 0; i < count; i++) {
        const v = (r3() - 0.5) * amt;
        g.fillStyle = v > 0 ? `rgba(255,255,255,${v})` : `rgba(0,0,0,${-v})`;
        g.fillRect(r3() * n | 0, r3() * n | 0, 1 + (r3() * 3 | 0), 1 + (r3() * 2 | 0));
      }
    }
    function brickSet(colorFn, flyers) {
      const N = 256, rows = 8, bw = 64;
      const col = canvas(N, (g) => {
        g.fillStyle = flyers ? "#09080b" : "#3a302c";
        g.fillRect(0, 0, N, N);
        for (let r = 0; r < rows; r++) for (let c = -1; c < 5; c++) {
          const x = c * bw + r % 2 * bw / 2, y = r * N / rows;
          g.fillStyle = colorFn();
          g.fillRect(x + 3, y + 3, bw - 6, N / rows - 6);
        }
        speckle(g, N, 0.22, 4e3);
        if (flyers) {
          const fl = [["#ff3fa4", "#111"], ["#39ffb6", "#0a0a0a"], ["#f3e9ff", "#5a0f24"], ["#ffd23f", "#1a1024"]];
          const [bg, ink] = fl[r3() * 4 | 0], x = 150, y = 70;
          g.fillStyle = bg;
          g.fillRect(x, y, 52, 74);
          g.fillStyle = ink;
          g.fillRect(x + 6, y + 6, 40, 20);
          for (let l = 0; l < 6; l++) g.fillRect(x + 6, y + 32 + l * 6, 24 + (r3() * 14 | 0), 3);
        }
      });
      const hgt = canvas(N, (g) => {
        g.fillStyle = "#000";
        g.fillRect(0, 0, N, N);
        for (let r = 0; r < rows; r++) for (let c = -1; c < 5; c++) {
          const x = c * bw + r % 2 * bw / 2, y = r * N / rows;
          g.fillStyle = "#ddd";
          g.fillRect(x + 3, y + 3, bw - 6, N / rows - 6);
        }
        speckle(g, N, 0.3, 3e3);
        g.filter = "blur(1px)";
        g.drawImage(g.canvas, 0, 0);
      });
      return { map: tex2(col), normalMap: tex2(normalFrom(hgt, 4), false) };
    }
    function planks(base, gap, w, rough) {
      const N = 256;
      const col = canvas(N, (g) => {
        g.fillStyle = base;
        g.fillRect(0, 0, N, N);
        for (let x = 0; x < N; x += w) {
          g.fillStyle = `rgba(${r3() > 0.5 ? "255,255,255" : "0,0,0"},${r3() * 0.12})`;
          g.fillRect(x, 0, w, N);
          for (let k = 0; k < 30; k++) {
            g.fillStyle = "rgba(0,0,0,0.08)";
            g.fillRect(x + r3() * w, 0, 1, N);
          }
          g.fillStyle = gap;
          g.fillRect(x, 0, 2, N);
          g.fillRect(x, x * 37 % N, w, 2);
        }
        speckle(g, N, 0.12, 1500);
      });
      const hgt = canvas(N, (g) => {
        g.fillStyle = "#ccc";
        g.fillRect(0, 0, N, N);
        g.fillStyle = "#000";
        for (let x = 0; x < N; x += w) {
          g.fillRect(x, 0, 2, N);
          g.fillRect(x, x * 37 % N, w, 2);
        }
      });
      return { map: tex2(col), normalMap: tex2(normalFrom(hgt, 2), false), roughness: rough };
    }
    function noisy(base, amt, count, bumps, rough) {
      const N = 256;
      const col = canvas(N, (g) => {
        g.fillStyle = base;
        g.fillRect(0, 0, N, N);
        speckle(g, N, amt, count);
      });
      const hgt = canvas(N, (g) => {
        g.fillStyle = "#808080";
        g.fillRect(0, 0, N, N);
        speckle(g, N, bumps, count);
        g.filter = "blur(1px)";
        g.drawImage(g.canvas, 0, 0);
      });
      return { map: tex2(col), normalMap: tex2(normalFrom(hgt, 2), false), roughness: rough };
    }
    const hedge = (() => {
      const N = 256;
      const col = canvas(N, (g) => {
        g.fillStyle = "#10280f";
        g.fillRect(0, 0, N, N);
        for (let i = 0; i < 2600; i++) {
          const v = r3();
          g.fillStyle = v < 0.02 ? "#ff8ac0" : `rgb(${24 + v * 40 | 0},${70 + v * 100 | 0},${24 + v * 40 | 0})`;
          g.beginPath();
          g.ellipse(r3() * N, r3() * N, 2 + r3() * 5, 1.5 + r3() * 3, r3() * 3, 0, 7);
          g.fill();
        }
      });
      const hgt = canvas(N, (g) => {
        g.fillStyle = "#000";
        g.fillRect(0, 0, N, N);
        for (let i = 0; i < 2e3; i++) {
          g.fillStyle = `rgba(255,255,255,${0.2 + r3() * 0.5})`;
          g.beginPath();
          g.arc(r3() * N, r3() * N, 2 + r3() * 5, 0, 7);
          g.fill();
        }
      });
      return { map: tex2(col), normalMap: tex2(normalFrom(hgt, 3), false), roughness: 0.9 };
    })();
    const fromArr = (a) => {
      const c = canvas(T, (g) => {
        const id = g.createImageData(T, T);
        new Uint32Array(id.data.buffer).set(a);
        g.putImageData(id, 0, 0);
      });
      const big = canvas(128, (g) => {
        g.imageSmoothingEnabled = false;
        g.drawImage(c, 0, 0, 128, 128);
      });
      return tex2(big);
    };
    const STD = (o) => new THREE.MeshStandardMaterial(Object.assign({ envMap: envTex, envMapIntensity: 0.12 }, o));
    const BRICK = brickSet(() => `rgb(${96 + r3() * 40 | 0},${42 + r3() * 16 | 0},${32 + r3() * 14 | 0})`, false);
    const BLACK = brickSet(() => {
      const v = 22 + r3() * 12 | 0;
      return `rgb(${v},${v - 2},${v + 4})`;
    }, true);
    const FLOORT = {
      ".": noisy("#2c2a30", 0.18, 6e3, 0.2, 0.7),
      "q": noisy("#5e0c18", 0.15, 6e3, 0.4, 0.95),
      "g": noisy("#2c5f28", 0.35, 9e3, 0.6, 0.95),
      "w": planks("#6a4a2c", "#1a1008", 32, 0.8),
      "o": planks("#3c2416", "#120a06", 21, 0.32)
    };
    const curtain = (() => {
      const N = 256;
      const col = canvas(N, (g) => {
        for (let x = 0; x < N; x++) {
          const v = 0.55 + 0.45 * Math.sin(x / N * Math.PI * 16);
          g.fillStyle = `rgb(${90 * v + 20 | 0},${8 * v | 0},${14 * v | 0})`;
          g.fillRect(x, 0, 1, N);
        }
        speckle(g, N, 0.08, 1500);
      });
      const hgt = canvas(N, (g) => {
        for (let x = 0; x < N; x++) {
          const v = 0.5 + 0.5 * Math.sin(x / N * Math.PI * 16);
          g.fillStyle = `rgb(${v * 255 | 0},${v * 255 | 0},${v * 255 | 0})`;
          g.fillRect(x, 0, 1, N);
        }
      });
      return { map: tex2(col), normalMap: tex2(normalFrom(hgt, 6), false), roughness: 0.75 };
    })();
    const REDBRICK = brickSet(() => `rgb(${110 + r3() * 40 | 0},${38 + r3() * 14 | 0},${30 + r3() * 12 | 0})`, false);
    const MAT = {
      wall: {
        "#": STD({ ...BRICK, roughness: 0.85 }),
        "B": STD({ ...BLACK, roughness: 0.7 }),
        "G": STD({ ...hedge }),
        "L": STD({ ...planks("#5a3a22", "#000", 18, 0.8) }),
        "F": STD({ ...hedge }),
        "W": STD({ map: fromArr(TEX.W), emissive: "#4a6aa0", emissiveIntensity: 0.4, roughness: 0.2 }),
        "E": STD({ map: fromArr(TEX.E), roughness: 0.5 }),
        "P": STD({ map: fromArr(TEX.P), roughness: 0.6 }),
        "K": STD({ ...BLACK, roughness: 0.7 }),
        "D": STD({ ...BLACK, roughness: 0.7 }),
        "U": STD({ ...BLACK, roughness: 0.7 }),
        "N": STD({ ...BLACK, roughness: 0.7 }),
        shelf: null
      },
      floorWall: [STD({ ...REDBRICK, roughness: 0.9 }), STD({ ...curtain, side: THREE.DoubleSide }), STD({ ...curtain, side: THREE.DoubleSide })],
      floor: {},
      ceil: STD({ ...noisy("#1a181e", 0.15, 3e3, 0.2, 0.9) }),
      ceilWood: STD({ ...planks("#3a2416", "#140c06", 16, 0.8) }),
      wood: STD({ ...planks("#5a3420", "#1a0c06", 12, 0.3) }),
      steel: STD({ color: "#202024", metalness: 0.8, roughness: 0.35 }),
      chrome: STD({ color: "#dcdce4", metalness: 1, roughness: 0.15, envMapIntensity: 1 }),
      black: STD({ color: "#0c0b0e", roughness: 0.5 })
    };
    for (const k in FLOORT) MAT.floor[k] = STD({ ...FLOORT[k] });
    MAT.wall.shelf = STD({
      map: tex2(canvas(128, (g) => {
        g.fillStyle = "#120c0c";
        g.fillRect(0, 0, 128, 128);
        const cols = ["#2a6a2a", "#7a3a14", "#9a9a20", "#2a2a6a", "#8a1a1a", "#cccccc", "#3a8a8a"];
        for (let s = 0; s < 3; s++) {
          g.fillStyle = "#3a2618";
          g.fillRect(0, 38 + s * 36, 128, 5);
          for (let x = 3; x < 124; x += 9) {
            g.fillStyle = cols[(x * 7 + s * 3) % cols.length];
            g.fillRect(x, 14 + s * 36, 6, 24);
            g.fillRect(x + 2, 6 + s * 36, 2, 8);
            g.fillStyle = "rgba(255,255,255,0.35)";
            g.fillRect(x + 1, 16 + s * 36, 1, 18);
          }
        }
      })),
      emissiveMap: tex2(canvas(128, (g) => {
        g.fillStyle = "#000";
        g.fillRect(0, 0, 128, 128);
        for (let s = 0; s < 3; s++) {
          const gr = g.createLinearGradient(0, 38 + s * 36, 0, 4 + s * 36);
          gr.addColorStop(0, "rgba(255,170,80,0.55)");
          gr.addColorStop(1, "rgba(255,170,80,0)");
          g.fillStyle = gr;
          g.fillRect(0, 4 + s * 36, 128, 34);
        }
      })),
      emissive: "#ffffff",
      emissiveIntensity: 0.5,
      roughness: 0.4
    });
    const DANCE = ["#ff2aa0", "#3cffb4", "#8c50ff", "#ffd23c"].map((c) => new THREE.Color(c));
    const danceMats = DANCE.map((c) => STD({ color: "#111", emissive: c.clone(), emissiveIntensity: 0.4, roughness: 0.18, metalness: 0.1, envMapIntensity: 0.4 }));
    const danceFloor = [
      STD({ ...noisy("#211d20", 0.22, 9e3, 0.35, 0.55), envMapIntensity: 0.3 }),
      STD({ ...noisy("#4a070c", 0.12, 5e3, 0.15, 0.14), metalness: 0.05, envMapIntensity: 0.9 }),
      STD({ ...planks("#3a2214", "#100804", 21, 0.22), envMapIntensity: 0.6 })
    ];
    const glowTex = tex2(canvas(64, (g) => {
      const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      gr.addColorStop(0, "rgba(255,255,255,1)");
      gr.addColorStop(0.3, "rgba(255,255,255,0.45)");
      gr.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = gr;
      g.fillRect(0, 0, 64, 64);
    }));
    const glow = (col, size, op = 0.6) => {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: col, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
      sp.scale.set(size, size, 1);
      return sp;
    };
    const beamTex = tex2(canvas(64, (g) => {
      const gr = g.createLinearGradient(0, 0, 0, 64);
      gr.addColorStop(0, "rgba(255,255,255,0)");
      gr.addColorStop(1, "rgba(255,255,255,1)");
      g.fillStyle = gr;
      g.fillRect(0, 0, 64, 64);
    }));
    function neon(text, col, w, h) {
      const c = document.createElement("canvas");
      c.width = 512;
      c.height = 80;
      const g = c.getContext("2d");
      g.font = 'bold 40px "Press Start 2P", monospace';
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillStyle = col;
      g.fillText(text, 256, 44);
      const t = tex2(c);
      return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, color: new THREE.Color(col).multiplyScalar(2.2), depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
    }
    function batcher() {
      const B = {};
      return {
        quad(key2, pts, uvs) {
          const o = B[key2] || (B[key2] = { p: [], u: [] });
          for (const i of [0, 1, 2, 0, 2, 3]) {
            const p = pts[i];
            o.p.push(p[0], p[1], p[2]);
            o.u.push(uvs[i][0], uvs[i][1]);
          }
        },
        build(group, mats) {
          for (const k in B) {
            const g = new THREE.BufferGeometry();
            g.setAttribute("position", new THREE.Float32BufferAttribute(B[k].p, 3));
            g.setAttribute("uv", new THREE.Float32BufferAttribute(B[k].u, 2));
            g.computeVertexNormals();
            const mt = mats(k);
            mt.side = THREE.DoubleSide;
            const m = new THREE.Mesh(g, mt);
            m.receiveShadow = true;
            group.add(m);
          }
        }
      };
    }
    const faceCache = {};
    function faceTex(o) {
      const key2 = (o.lips || "") + (o.skin || "");
      if (faceCache[key2]) return faceCache[key2];
      const c = canvas(128, (g) => {
        g.clearRect(0, 0, 128, 128);
        for (const ex of [40, 88]) {
          g.fillStyle = "#fff";
          g.beginPath();
          g.ellipse(ex, 58, 12, 8, 0, 0, 7);
          g.fill();
          g.fillStyle = "#2a1a1a";
          g.beginPath();
          g.arc(ex, 59, 6, 0, 7);
          g.fill();
          g.fillStyle = "#000";
          g.lineWidth = 5;
          g.strokeStyle = "#050505";
          g.beginPath();
          g.ellipse(ex, 58, 14, 9, 0, Math.PI * 1.05, Math.PI * 1.95);
          g.stroke();
          g.beginPath();
          g.moveTo(ex + (ex < 64 ? -14 : 14), 56);
          g.lineTo(ex + (ex < 64 ? -22 : 22), 50);
          g.stroke();
          g.fillStyle = "#fff";
          g.fillRect(ex + 2, 55, 3, 3);
        }
        g.fillStyle = "rgba(0,0,0,0.25)";
        g.fillRect(61, 66, 6, 14);
        g.fillStyle = o.lips || "#5a0f24";
        g.beginPath();
        g.ellipse(64, 94, 13, 6, 0, 0, 7);
        g.fill();
        g.fillStyle = "rgba(255,255,255,0.3)";
        g.fillRect(58, 91, 8, 2);
      });
      return faceCache[key2] = tex2(c);
    }
    const GEO = {
      head: new THREE.SphereGeometry(0.062, 20, 16),
      face: new THREE.PlaneGeometry(0.1, 0.1),
      neck: new THREE.CylinderGeometry(0.02, 0.022, 0.04, 10),
      torso: new THREE.CapsuleGeometry(0.06, 0.12, 6, 14),
      arm: new THREE.CapsuleGeometry(0.018, 0.17, 4, 8),
      hand: new THREE.SphereGeometry(0.02, 8, 6),
      leg: new THREE.CapsuleGeometry(0.024, 0.24, 4, 8),
      boot: new THREE.CapsuleGeometry(0.03, 0.05, 4, 8),
      skirt: new THREE.CylinderGeometry(0.07, 0.13, 0.14, 18, 1, true),
      coat: new THREE.CylinderGeometry(0.085, 0.12, 0.42, 18, 1, true, Math.PI * 0.25, Math.PI * 1.5),
      capHair: new THREE.SphereGeometry(0.068, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
      longHair: new THREE.CapsuleGeometry(0.055, 0.14, 4, 10),
      spike: new THREE.ConeGeometry(0.012, 0.06, 5),
      fall: new THREE.CapsuleGeometry(0.018, 0.16, 4, 8),
      shadow: new THREE.CircleGeometry(0.16, 16)
    };
    const shadowMat = new THREE.MeshBasicMaterial({ color: "#000", transparent: true, opacity: 0.5, depthWrite: false });
    function makeClubber(kind, scale = 1) {
      const o = SPR[kind] && SPR[kind].o || {}, g = new THREE.Group();
      const skin = STD({ color: o.skin || "#ecd2c4", roughness: 0.55 }), top = STD({ color: o.top || "#121214", roughness: 0.7 }), legs = STD({ color: o.legs || (o.fish ? "#2a2026" : "#151518"), roughness: 0.6 });
      const boots = STD({ color: o.boots || "#0b0b0c", roughness: 0.2, metalness: 0.3 }), hair = STD({ color: o.hair || "#0c0c0e", roughness: 0.45 });
      const add = (geo, m, x, y, z, parent = g) => {
        const me = new THREE.Mesh(geo, m);
        me.position.set(x, y, z);
        me.castShadow = true;
        parent.add(me);
        return me;
      };
      const legL = add(GEO.leg, legs, -0.035, 0.17, 0), legR = add(GEO.leg, legs, 0.035, 0.17, 0);
      for (const sx of [-0.035, 0.035]) {
        const b = add(GEO.boot, boots, sx, 0.035, 0.012);
        b.rotation.x = Math.PI / 2;
        b.scale.set(1.1, 1, 1.25);
      }
      if (o.skirt) add(GEO.skirt, STD({ color: o.skirt, roughness: 0.5, side: THREE.DoubleSide }), 0, 0.33, 0);
      else add(new THREE.CylinderGeometry(0.065, 0.06, 0.08, 14), STD({ color: o.bottom || "#151518", roughness: 0.7 }), 0, 0.34, 0);
      const torso = add(GEO.torso, top, 0, 0.47, 0);
      torso.scale.set(1.15, 1, 0.75);
      if (o.corset) {
        const c = add(GEO.torso, STD({ color: o.corset, roughness: 0.25, metalness: 0.2 }), 0, 0.44, 3e-3);
        c.scale.set(1.2, 0.55, 0.8);
      }
      if (o.coat) add(GEO.coat, STD({ color: o.coat, roughness: 0.6, side: THREE.DoubleSide }), 0, 0.4, 0);
      const arms = [];
      for (const sx of [-1, 1]) {
        const piv = new THREE.Group();
        piv.position.set(sx * 0.085, 0.555, 0);
        g.add(piv);
        add(GEO.arm, o.coat ? STD({ color: o.coat, roughness: 0.6 }) : top, 0, -0.1, 0, piv);
        add(GEO.hand, skin, 0, -0.21, 0, piv);
        piv.rotation.z = sx * 0.12;
        arms.push(piv);
      }
      add(GEO.neck, skin, 0, 0.6, 0);
      const head = new THREE.Group();
      head.position.set(0, 0.665, 0);
      g.add(head);
      add(GEO.head, skin, 0, 0, 0, head).scale.set(0.95, 1.08, 1);
      const face2 = new THREE.Mesh(GEO.face, new THREE.MeshStandardMaterial({ map: faceTex(o), transparent: true, roughness: 0.5 }));
      face2.position.set(0, -4e-3, 0.0585);
      head.add(face2);
      const hs = o.hairStyle || "back";
      const cap = add(GEO.capHair, hair, 0, 6e-3, -4e-3, head);
      cap.scale.set(1, 1.05, 1.05);
      if (hs === "long" || hs === "back" || hs === "falls") {
        const lh = add(GEO.longHair, hair, 0, -0.07, -0.03, head);
        lh.scale.set(1.15, 1, 0.55);
      }
      if (hs === "bob") {
        for (const sx of [-1, 1]) {
          const b = add(GEO.longHair, hair, sx * 0.05, -0.03, 0, head);
          b.scale.set(0.45, 0.45, 0.9);
        }
      }
      if (hs === "spiky") for (let i = 0; i < 7; i++) {
        const sp = add(GEO.spike, hair, Math.cos(i) * 0.035, 0.06, Math.sin(i * 1.7) * 0.03, head);
        sp.rotation.set(Math.sin(i) * 0.4, 0, Math.cos(i) * 0.4);
      }
      if (o.falls) for (const sx of [-1, 1]) add(GEO.fall, STD({ color: o.falls, emissive: o.falls, emissiveIntensity: 0.5, roughness: 0.4 }), sx * 0.06, -0.06, -0.01, head);
      const sh = new THREE.Mesh(GEO.shadow, shadowMat);
      sh.rotation.x = -Math.PI / 2;
      sh.position.y = 4e-3;
      g.add(sh);
      g.scale.setScalar(scale);
      g.userData = { arms, head, torso, legL, legR, phase: Math.random() * 6 };
      return g;
    }
    const loader = patchLoader(new GLTFLoader());
    const henshawSrc = {};
    const henshawWaiting = [];
    for (const [who2, file] of [["adam", "models/AdamGoth.glb"], ["adz", "models/AdzGoth.glb"], ["nathan", "models/NathanGoth.glb"]]) {
      const done = (gltf) => {
        henshawSrc[who2] = gltf;
        henshawWaiting.filter((w) => w.who === who2).forEach((w) => w.place());
      };
      loader.load(file, done, void 0, () => loader.load(file.replace("Goth", ""), done, void 0, () => {
      }));
    }
    const GOTH_W = ["BlueTubes", "MagentaStreak", "TealBob", "RedBob"], GOTH_M = ["Harness", "Deathhawk", "MilitaryCoat"];
    for (const n of [...GOTH_W, ...GOTH_M]) {
      const key2 = "g_" + n;
      loader.load("models/Goth_" + n + ".glb", (gltf) => {
        henshawSrc[key2] = gltf;
        henshawWaiting.filter((w) => w.who === key2).forEach((w) => w.place());
      }, void 0, () => {
      });
    }
    let gW = 0, gM = 0;
    const gothFor = (e) => e.girl ? "g_" + GOTH_W[gW++ % GOTH_W.length] : e.kind === "bf" ? "g_MilitaryCoat" : "g_" + GOTH_M[gM++ % GOTH_M.length];
    function placeHenshaw(scene, who2, x, z, rec) {
      const place = () => {
        const src = henshawSrc[who2];
        const m = SkeletonUtils.clone(src.scene);
        const skinBox = () => {
          m.updateMatrixWorld(true);
          const bb = new THREE.Box3(), v = new THREE.Vector3();
          m.traverse((n) => {
            if (n.isSkinnedMesh) {
              n.skeleton.update();
              const pos = n.geometry.attributes.position;
              for (let i = 0; i < pos.count; i += 7) {
                v.fromBufferAttribute(pos, i);
                n.applyBoneTransform(i, v);
                v.applyMatrix4(n.matrixWorld);
                bb.expandByPoint(v);
              }
            } else if (n.isMesh) bb.expandByObject(n);
          });
          return bb;
        };
        const box = skinBox(), h = box.max.y - box.min.y;
        m.scale.multiplyScalar(0.75 / h);
        const box2 = skinBox();
        m.position.y -= box2.min.y;
        m.position.x -= (box2.min.x + box2.max.x) / 2 - 0;
        m.position.z -= (box2.min.z + box2.max.z) / 2;
        window.__hbox = window.__hbox || {};
        window.__hbox[who2] = [h, box2.min.y, box2.max.y];
        m.traverse((n) => {
          if (n.isMesh) {
            n.castShadow = true;
            n.frustumCulled = false;
            if (n.material) {
              n.material.envMap = envTex;
              n.material.envMapIntensity = 0.3;
            }
          }
        });
        const holder = new THREE.Group();
        holder.add(m);
        holder.position.set(x, 0, z);
        scene.add(holder);
        const bones = {};
        m.traverse((n) => {
          if (n.isBone) bones[n.name] = n;
        });
        const mixer = new THREE.AnimationMixer(m);
        const clip = src.animations.find((c) => /^walk/i.test(c.name)) || src.animations.find((c) => /run/i.test(c.name)) || src.animations[0];
        if (clip) {
          const act = mixer.clipAction(clip);
          act.play();
          act.timeScale = 0;
          mixer.setTime(rec.t0 != null ? rec.t0 : 0.12);
        }
        if (rec.scaleMul) holder.scale.setScalar(rec.scaleMul);
        rec.obj = holder;
        rec.bones = bones;
        rec.mixer = mixer;
        rec.henshaw = true;
        if (rec.placeholder) {
          scene.remove(rec.placeholder);
          rec.placeholder = null;
        }
      };
      if (henshawSrc[who2]) place();
      else {
        rec.placeholder = makeClubber(rec.phKind || who2, rec.scaleMul || 1);
        rec.placeholder.position.set(x, 0, z);
        scene.add(rec.placeholder);
        rec.obj = rec.placeholder;
        henshawWaiting.push({ who: who2, place });
      }
    }
    const stairFx = [], overhead = [], scenes = [], people = [], spinners = [], decals = [], beams = [], ledScreens = [], halos = [];
    const starObjs = [];
    FLOORS.forEach((F, f) => {
      const scene = new THREE.Scene();
      scene.background = new THREE.Color("#06040c");
      scene.fog = new THREE.FogExp2(["#120a16", "#0c0a1c", "#140c08"][f], 0.11);
      scene.add(new THREE.HemisphereLight("#6a5a8a", "#20141a", 0.55));
      const g = F.g, h = g.length, w = g[0].length, H0 = HEIGHT[f], bt = batcher();
      const isOpen = (t) => t && (!SOLID(t) || "KkDPUNVC".includes(t));
      const walk = (t) => t && !SOLID(t);
      const nearBar = (x, y) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => "Kk".includes((g[y + dy] || [])[x + dx] || "#"));
      const stars = [];
      for (let i = 0; i < 300; i++) stars.push(Math.random() * 24 - 2, 4 + Math.random() * 3, Math.random() * 20 - 2);
      const sg = new THREE.BufferGeometry();
      sg.setAttribute("position", new THREE.Float32BufferAttribute(stars, 3));
      scene.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: "#dde", size: 1.5, sizeAttenuation: false, fog: false })));
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const t = g[y][x];
        if (!isOpen(t)) continue;
        const out = OUTSIDE(t);
        if (!"UNV".includes(t)) {
          const ft = "KkDP".includes(t) ? "." : t;
          bt.quad(ft === "d" ? "dance" + (x * 3 + y * 5) % 4 : "f" + (FLOORT[ft] ? ft : "."), [[x, 0, y + 1], [x + 1, 0, y + 1], [x + 1, 0, y], [x, 0, y]], [[x, -y - 1], [x + 1, -y - 1], [x + 1, -y], [x, -y]]);
        }
        if (!out) bt.quad(f === 2 ? "cwood" : "ceil", [[x, H0, y], [x + 1, H0, y], [x + 1, H0, y + 1], [x, H0, y + 1]], [[x, y], [x + 1, y], [x + 1, y + 1], [x, y + 1]]);
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const n = (g[y + dy] || [])[x + dx];
          if (isOpen(n)) continue;
          let wk = n || "#";
          if ("Kk".includes(t) && nearBar(x, y) && wk !== "W") wk = "shelf";
          const top = out ? "GLF".includes(wk) ? 1 : H0 : H0, bot = t === "N" ? -1.2 : t === "V" ? -1 : 0;
          let p0, p1;
          if (dx === 1) {
            p0 = [x + 1, y + 1];
            p1 = [x + 1, y];
          } else if (dx === -1) {
            p0 = [x, y];
            p1 = [x, y + 1];
          } else if (dy === 1) {
            p0 = [x, y + 1];
            p1 = [x + 1, y + 1];
          } else {
            p0 = [x + 1, y];
            p1 = [x, y];
          }
          bt.quad("w" + wk, [[p1[0], bot, p1[1]], [p0[0], bot, p0[1]], [p0[0], top, p0[1]], [p1[0], top, p1[1]]], [[1, bot], [0, bot], [0, top], [1, top]]);
          if (!out && bot === 0 && wk !== "shelf") bt.quad("skirt", [[p1[0] + dx * -0.01, 0, p1[1] + dy * -0.01], [p0[0] + dx * -0.01, 0, p0[1] + dy * -0.01], [p0[0] + dx * -0.01, 0.05, p0[1] + dy * -0.01], [p1[0] + dx * -0.01, 0.05, p1[1] + dy * -0.01]], [[1, 0], [0, 0], [0, 1], [1, 1]]);
        }
        const entry = [[1, 0], [-1, 0], [0, 1], [0, -1]].find(([dx, dy]) => walk((g[y + dy] || [])[x + dx])) || [0, 1];
        const ex = entry[0], ey = entry[1];
        const rect = (d0, d1) => {
          const xs = ex ? [x + 0.5 + ex * (0.5 - d0), x + 0.5 + ex * (0.5 - d1)] : [x, x + 1], zs = ey ? [y + 0.5 + ey * (0.5 - d0), y + 0.5 + ey * (0.5 - d1)] : [y, y + 1];
          return [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
        };
        const boxAt = (r, y0, y1, mat, cast = true) => {
          const [x0, x1, z0, z1] = r;
          const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), mat);
          m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
          m.castShadow = cast;
          m.receiveShadow = true;
          scene.add(m);
          return m;
        };
        if (t === "K" || t === "k") {
          boxAt(rect(0.08, 0.5), 0, 0.46, f === 0 ? MAT.black : MAT.wood);
          boxAt(rect(0.03, 0.55), 0.46, 0.49, MAT.wood);
          if (f === 0) boxAt(rect(0.075, 0.085), 0.36, 0.38, new THREE.MeshBasicMaterial({ color: new THREE.Color("#5ff0ff").multiplyScalar(2), toneMapped: false }), false);
          else boxAt(rect(0.07, 0.08), 0.02, 0.44, STD({ color: "#2a140a", roughness: 0.3 }));
          {
            const [x0, x1, z0, z1] = rect(-0.28, -0.22);
            const st = new THREE.Group();
            const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.03, 14), f === 2 ? STD({ color: "#6a0a14", roughness: 0.5 }) : STD({ color: "#111", roughness: 0.3 }));
            seat.position.y = 0.3;
            st.add(seat);
            const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.3, 6), MAT.chrome);
            leg.position.y = 0.15;
            st.add(leg);
            const ft = new THREE.Mesh(new THREE.TorusGeometry(0.045, 6e-3, 4, 12), MAT.chrome);
            ft.rotation.x = Math.PI / 2;
            ft.position.y = 0.1;
            st.add(ft);
            st.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2);
            st.traverse((o) => o.castShadow = true);
            scene.add(st);
          }
          if ((x + y) % 2 === 0) {
            const [x0, x1, z0, z1] = rect(0.3, 0.35);
            const tap = new THREE.Mesh(new THREE.CylinderGeometry(8e-3, 8e-3, 0.12, 8), MAT.chrome);
            tap.position.set((x0 + x1) / 2, 0.55, (z0 + z1) / 2);
            scene.add(tap);
          } else {
            const [x0, x1, z0, z1] = rect(0.2, 0.25);
            const pint = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.015, 0.07, 12), STD({ color: "#d89020", transparent: true, opacity: 0.85, roughness: 0.1, emissive: "#3a2000" }));
            pint.position.set((x0 + x1) / 2 + 0.12, 0.525, (z0 + z1) / 2);
            scene.add(pint);
          }
          if (t === "k") {
            const [x0, x1, z0, z1] = rect(0.62, 0.9);
            const p = makeClubber("goth1");
            p.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2);
            p.rotation.y = Math.atan2(ex, ey);
            scene.add(p);
            people.push({ obj: p, e: { x: (x0 + x1) / 2, y: (z0 + z1) / 2 }, bar: true, f });
          }
        } else if (t === "C") {
          bt.quad("fg", [[x, 0, y + 1], [x + 1, 0, y + 1], [x + 1, 0, y], [x, 0, y]], [[x, -y - 1], [x + 1, -y - 1], [x + 1, -y], [x, -y]]);
        } else if (t === "D") {
          boxAt(rect(0, 0.8), 0, 0.55, MAT.black);
          boxAt(rect(0, 0.02), 0.5, 0.53, new THREE.MeshBasicMaterial({ color: new THREE.Color("#8a5cff").multiplyScalar(2), toneMapped: false }), false);
          for (let i = 0; i < 2; i++) {
            const [x0, x1, z0, z1] = rect(0.35, 0.45);
            const deck = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.01, 20), MAT.steel);
            deck.position.set((x0 + x1) / 2 + (ex ? 0 : (i - 0.5) * 0.4), 0.56, (z0 + z1) / 2 + (ey ? 0 : (i - 0.5) * 0.4));
            scene.add(deck);
            spinners.push({ obj: deck });
          }
        } else if (t === "P") {
          const sp = boxAt(rect(0.1, 0.9), 0, 0.95, STD({ map: fromArr(TEX.P), roughness: 0.6 }));
        } else if (t === "V") {
          const hasEdge = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => walk((g[y + dy] || [])[x + dx]));
          if (hasEdge) {
            boxAt(rect(0, 0.05), 0.42, 0.46, MAT.wood);
            const [px0, , pz0] = rect(0, 0.04);
            const post = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.42, 0.035), MAT.wood);
            post.position.set(px0 + 0.02, 0.21, pz0 + 0.02);
            scene.add(post);
          }
          const below = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), danceFloor[1]);
          below.rotation.x = -Math.PI / 2;
          below.position.set(x + 0.5, -0.95, y + 0.5);
          scene.add(below);
        } else if (t === "U" || t === "N") {
          const up = t === "U", col = up ? "#ffd23f" : "#39ffb6";
          const nose = new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(1.8), toneMapped: false });
          for (let i = 0; i < 6; i++) {
            const yTop = up ? (i + 1) * 0.17 : -(i + 1) * 0.17;
            boxAt(rect(i / 6, 1), up ? 0 : yTop - 0.17, yTop, MAT.floor["."]);
            boxAt(rect(i / 6, i / 6 + 0.03), yTop - 0.01, yTop + 3e-3, nose, false);
          }
          const shape = new THREE.Shape();
          shape.moveTo(0, 0.2);
          shape.lineTo(0.16, 0.02);
          shape.lineTo(0.06, 0.02);
          shape.lineTo(0.06, -0.18);
          shape.lineTo(-0.06, -0.18);
          shape.lineTo(-0.06, 0.02);
          shape.lineTo(-0.16, 0.02);
          shape.closePath();
          const arrow = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.04, bevelEnabled: true, bevelSize: 0.01, bevelThickness: 0.01, bevelSegments: 2 }), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(2), toneMapped: false }));
          arrow.geometry.center();
          if (!up) arrow.rotation.z = Math.PI;
          const holder = new THREE.Group();
          holder.add(arrow);
          holder.position.set(x + 0.5 + ex * 0.1, 0.62, y + 0.5 + ey * 0.1);
          scene.add(holder);
          spinners.push({ obj: holder, bob: true });
          const pl = new THREE.PointLight(col, 1.2, 2.2, 2);
          pl.position.set(x + 0.5 + ex * 0.4, 0.7, y + 0.5 + ey * 0.4);
          scene.add(pl);
          if (up) {
            const fx = stairFx[f] || (stairFx[f] = { rope: [], open: [], signed: false });
            const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 3, 20, 1, true), new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffd23f").multiplyScalar(1.4), transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
            beam.position.set(x + 0.5, 1.5, y + 0.5);
            scene.add(beam);
            fx.open.push(beam);
            const ring = new THREE.Mesh(new THREE.RingGeometry(0.36, 0.48, 32), new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffd23f").multiplyScalar(2), transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false }));
            ring.rotation.x = -Math.PI / 2;
            ring.position.set(x + 0.5 + ex * 1.1, 0.012, y + 0.5 + ey * 1.1);
            scene.add(ring);
            fx.open.push(ring);
            spinners.push({ obj: ring, gobo: true });
            if (!fx.signed) {
              fx.signed = true;
              const sg2 = neon("STAIRS OPEN \u25B2", "#ffd23f", 0.5, 0.11);
              sg2.position.set(x + 0.5 + ex * 0.2, 0.98, y + 0.5 + ey * 0.2);
              sg2.rotation.y = Math.atan2(ex, ey);
              scene.add(sg2);
              fx.open.push(sg2);
              spinners.push({ obj: sg2, bob: true });
            }
            const rope = new THREE.Group();
            const rm = new THREE.MeshStandardMaterial({ color: "#b01020", roughness: 0.5 }), pm = MAT.steel;
            for (const s2 of [-0.42, 0.42]) {
              const post = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.04, 0.5, 10), pm);
              post.position.set(ey ? s2 : 0, 0.25, ex ? s2 : 0);
              rope.add(post);
            }
            const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.84, 8), rm);
            cord.rotation.z = Math.PI / 2;
            if (ex) cord.rotation.set(Math.PI / 2, 0, 0);
            cord.position.y = 0.42;
            rope.add(cord);
            rope.position.set(x + 0.5 + ex * 0.55, 0, y + 0.5 + ey * 0.55);
            scene.add(rope);
            fx.rope.push(rope);
          }
        }
        const tr = F.trail && F.trail[y][x];
        if (tr) {
          const c = canvas(64, (gg) => {
            gg.strokeStyle = tr.kind === "U" ? "#ffd23f" : "#39ffb6";
            gg.lineWidth = 9;
            gg.lineCap = "round";
            gg.beginPath();
            gg.moveTo(12, 44);
            gg.lineTo(32, 20);
            gg.lineTo(52, 44);
            gg.stroke();
          });
          const m = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.6), new THREE.MeshBasicMaterial({ map: tex2(c), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
          m.rotation.x = -Math.PI / 2;
          const hd = new THREE.Group();
          hd.add(m);
          hd.rotation.y = Math.atan2(-tr.dx, -tr.dy);
          hd.position.set(x + 0.5, 6e-3, y + 0.5);
          scene.add(hd);
          decals.push({ m, d: tr.d, up: tr.kind === "U", f });
        }
      }
      if (!MAT._clipped) {
        MAT._clipped = true;
        renderer.localClippingEnabled = true;
        const mats = [...Object.values(MAT.wall), ...MAT.floorWall];
        for (const m of mats) if (m && m.isMaterial) m.clippingPlanes = [wallClip];
      }
      bt.build(scene, (k) => k === "wB" && MAT.floorWall[f] ? MAT.floorWall[f] : k.startsWith("dance") ? danceFloor[f] : k[0] === "f" && MAT.floor[k.slice(1)] ? MAT.floor[k.slice(1)] : k === "ceil" ? MAT.ceil : k === "cwood" ? MAT.ceilWood : k === "skirt" ? MAT.black : MAT.wall[k.slice(1)] || MAT.wall["#"]);
      const LAMPS = [
        [[6.5, 4.5, "#ff3060", 3.5], [5.5, 9, "#40e0ff", 2.5], [15.5, 4.5, "#ffb070", 3], [8, 13.8, "#ff3030", 2.2], [9.5, 11.5, "#ffd060", 2], [6.5, 1.8, "#a060ff", 2.5]],
        [[5.5, 4.5, "#8050ff", 3.5], [3.5, 7.8, "#40e0ff", 2.5], [13.5, 4.5, "#ffb070", 3], [9, 10.8, "#ffd060", 2]],
        [[2.3, 4, "#ffa040", 3], [7.5, 4.2, "#b040ff", 3], [11.5, 4.5, "#ff5030", 2.4], [15.7, 4.5, "#ffb070", 2.5], [12, 8.7, "#40ffb0", 2]]
      ][f];
      for (const [lx, lz, col, rng] of LAMPS) {
        const pl = new THREE.PointLight(col, 1.5, rng * 1.2, 1.7);
        pl.position.set(lx, H0 - 0.12, lz);
        scene.add(pl);
        const fit2 = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(2.5), toneMapped: false }));
        fit2.position.copy(pl.position);
        scene.add(fit2);
        const hl = glow(col, 0.45, 0.35);
        hl.position.copy(pl.position);
        scene.add(hl);
      }
      const dance = [[6.5, 4.5], [5.5, 4.5], [7.5, 4.5]][f];
      const cols = [["#ff2a40", "#ffffff", "#ff7a20"], ["#39ffb6", "#ff3fa4", "#5ff0ff"], ["#8a5cff", "#c0102a", "#ffb060"]][f];
      const truss = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.05, 0.05), MAT.steel);
      truss.position.set(dance[0], H0 - 0.07, dance[1]);
      scene.add(truss);
      for (let i = 0; i < 3; i++) {
        const piv = new THREE.Group();
        piv.position.set(dance[0] - 1.2 + i * 1.2, H0 - 0.1, dance[1]);
        scene.add(piv);
        const head = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.09, 10), MAT.black);
        piv.add(head);
        const spot = new THREE.SpotLight(cols[i], 6, 3.2, 0.32, 0.5, 1.4);
        spot.position.set(0, 0, 0);
        const tgt = new THREE.Object3D();
        tgt.position.set(0, -1, 0);
        piv.add(tgt);
        spot.target = tgt;
        piv.add(spot);
        if (i === 1 && renderer.shadowMap.enabled) {
          spot.castShadow = true;
          spot.shadow.mapSize.set(512, 512);
          spot.shadow.bias = -2e-3;
        }
        const cone = new THREE.Mesh(new THREE.ConeGeometry(0.34, H0, 16, 1, true), new THREE.MeshBasicMaterial({ map: beamTex, color: cols[i], transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }));
        cone.position.y = -H0 / 2;
        piv.add(cone);
        const lens = new THREE.Mesh(new THREE.CircleGeometry(0.03, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(cols[i]).multiplyScalar(3), toneMapped: false }));
        lens.rotation.x = Math.PI / 2;
        lens.position.y = -0.046;
        piv.add(lens);
        beams.push({ piv, i, f });
      }
      const moon = new THREE.DirectionalLight("#8090c0", 0.35);
      moon.position.set(20, 10, -5);
      scene.add(moon);
      const fest = [[13, 2, 18, 8], [11, 2, 16, 7], [15, 2, 17, 7]][f];
      for (let k = 0; k < 3; k++) {
        const z = fest[1] + 0.5 + k * (fest[3] - fest[1] - 1) / 2, n = 14, pts = [];
        for (let i = 0; i <= n; i++) {
          const t2 = i / n, x = fest[0] + 0.1 + t2 * (fest[2] - fest[0] - 0.2), y = 0.95 - Math.sin(t2 * Math.PI) * 0.14;
          pts.push(new THREE.Vector3(x, y, z));
          if (i % 2 === 0) {
            const b = new THREE.Mesh(new THREE.SphereGeometry(0.012, 6, 4), new THREE.MeshBasicMaterial({ color: new THREE.Color(["#ffd890", "#ffb060", "#ff9ad0"][i % 3]).multiplyScalar(3), toneMapped: false }));
            b.position.set(x, y - 0.02, z);
            scene.add(b);
          }
        }
        scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: "#444" })));
      }
      const festL = new THREE.PointLight("#ffb070", 1.5, 4, 1.5);
      festL.position.set((fest[0] + fest[2]) / 2, 0.9, (fest[1] + fest[3]) / 2);
      scene.add(festL);
      const moonDisc = glow("#e8e8ff", 2, 0.7);
      moonDisc.position.set(fest[2] + 3, 6, fest[1] - 3);
      scene.add(moonDisc);
      if (f === 1) {
        for (let x = 11; x <= 15; x++) {
          const b = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 5), MAT.wood);
          b.position.set(x + 0.5, H0, 4.5);
          scene.add(b);
        }
        const roof = new THREE.Mesh(new THREE.PlaneGeometry(5, 5), new THREE.MeshStandardMaterial({ color: "#a0c0e0", transparent: true, opacity: 0.12, roughness: 0.05, side: THREE.DoubleSide, depthWrite: false }));
        roof.rotation.x = Math.PI / 2;
        roof.position.set(13.5, H0 + 0.04, 4.5);
        scene.add(roof);
      }
      if (f === 2) {
        for (let x = 2.5; x <= 13.5; x += 1.5) {
          const b = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 5), MAT.wood);
          b.position.set(x, 0.98, 4.5);
          b.castShadow = true;
          scene.add(b);
          for (const sgn of [-1, 1]) {
            const r = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 1.7), MAT.wood);
            r.position.set(x, 1.12, 4.5 + sgn * 1.6);
            r.rotation.x = sgn * 0.28;
            scene.add(r);
          }
          const kp = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.27, 0.06), MAT.wood);
          kp.position.set(x, 1.11, 4.5);
          scene.add(kp);
        }
        const ridge = new THREE.Mesh(new THREE.BoxGeometry(11.5, 0.09, 0.09), MAT.wood);
        ridge.position.set(8, 1.22, 4.5);
        scene.add(ridge);
      }
      if (f === 0) {
        const c = document.createElement("canvas");
        c.width = 128;
        c.height = 32;
        const led = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.55), new THREE.MeshBasicMaterial({ map: tex2(c), toneMapped: false }));
        led.position.set(6.5, 0.82, 1.015);
        scene.add(led);
        ledScreens.push({ c, m: led });
        for (const [cx2, cz2] of [[3.5, 4], [9.5, 6], [3.5, 6.5]]) {
        }
      }
      const sign = [["SYNTHETIC CULTURE", "#ff3fa4", 6.5, 1.8], ["SYNTH FLOOR", "#39ffb6", 5.5, 1.5], ["THE LOFT", "#ffb060", 7.5, 1.4]][f];
      const ns = neon(sign[0], sign[1], sign[3], sign[3] * 0.16);
      ns.position.set(sign[2], H0 - 0.2, 1.02);
      scene.add(ns);
      {
        const groups = {};
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
          if (!walk(g[y][x])) continue;
          const za = zone(f, x + 0.5, y + 0.5);
          for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            if (!walk((g[y + dy] || [])[x + dx])) continue;
            const zb = zone(f, x + dx + 0.5, y + dy + 0.5);
            if (zb === za) continue;
            const k = za + ">" + zb + dx + "," + dy;
            (groups[k] = groups[k] || { zb, dx, dy, pts: [] }).pts.push([x + 0.5 + dx * 0.5, y + 0.5 + dy * 0.5]);
          }
        }
        const SC = { "METAL FLOOR": "#ff5a3a", "THE GARDEN": "#7ad07a", "ENTRANCE": "#ff5050", "CLOAKROOM": "#c8c8d0", "SYNTH FLOOR": "#39ffb6", "THE TERRACE": "#e0b080", "STAIRS": "#ffd23f", "TRAD GOTH LOFT": "#c8a0ff", "ROOF TERRACE": "#e0b080" };
        for (const k in groups) {
          const G2 = groups[k], n = G2.pts.length, cx2 = G2.pts.reduce((a, p) => a + p[0], 0) / n, cz2 = G2.pts.reduce((a, p) => a + p[1], 0) / n;
          const s2 = neon(G2.zb === "TRAD GOTH LOFT" ? "THE LOFT" : G2.zb, SC[G2.zb] || "#fff", 0.8, 0.125);
          s2.position.set(cx2 - G2.dx * 0.02, Math.min(H0, 1) - 0.1, cz2 - G2.dy * 0.02);
          s2.rotation.y = Math.atan2(-G2.dx, -G2.dy);
          const back = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 0.16), MAT.black);
          back.position.copy(s2.position);
          back.position.x += G2.dx * 0.01;
          back.position.z += G2.dy * 0.01;
          back.rotation.y = s2.rotation.y;
          scene.add(back);
          scene.add(s2);
        }
      }
      if (f === 0) {
        for (let x = 2; x <= 11; x += 0.5) {
          const j = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.07, 6), MAT.black);
          j.position.set(x, H0 - 0.035, 4.8);
          scene.add(j);
        }
        for (const z of [2.6, 6.8]) {
          const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 9, 8), MAT.steel);
          pipe.rotation.z = Math.PI / 2;
          pipe.position.set(6.5, H0 - 0.1, z);
          scene.add(pipe);
        }
        const dots = canvas(256, (gg) => {
          gg.clearRect(0, 0, 256, 256);
          for (let i = 0; i < 90; i++) {
            const r = 4 + r3() * 7;
            gg.fillStyle = `rgba(255,${40 + r3() * 60 | 0},30,${0.5 + r3() * 0.5})`;
            gg.beginPath();
            gg.ellipse(r3() * 256, r3() * 256, r, r * 0.8, r3() * 3, 0, 7);
            gg.fill();
          }
        });
        const gobo = new THREE.Mesh(new THREE.CircleGeometry(3, 32), new THREE.MeshBasicMaterial({ map: tex2(dots), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
        gobo.rotation.x = -Math.PI / 2;
        gobo.position.set(6.5, 8e-3, 5);
        scene.add(gobo);
        spinners.push({ obj: gobo, gobo: true });
        const arc = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.46, 28, 1, true, Math.PI * 1.2, Math.PI * 0.6), STD({ ...REDBRICK, side: THREE.DoubleSide, roughness: 0.9 }));
        arc.position.set(18.3, 0.23, 5);
        scene.add(arc);
        const top = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.92, 0.035, 28, 1, false, Math.PI * 1.2, Math.PI * 0.6), MAT.wood);
        top.position.set(18.3, 0.475, 5);
        scene.add(top);
        const under = new THREE.Mesh(new THREE.CylinderGeometry(0.87, 0.87, 0.02, 28, 1, true, Math.PI * 1.2, Math.PI * 0.6), new THREE.MeshBasicMaterial({ color: new THREE.Color("#40c0ff").multiplyScalar(2.2), toneMapped: false, side: THREE.DoubleSide }));
        under.position.set(18.3, 0.02, 5);
        scene.add(under);
        const blue = new THREE.PointLight("#40a0ff", 1.6, 2, 1.6);
        blue.position.set(17.3, 0.15, 5);
        scene.add(blue);
        const back = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.6), MAT.wall.shelf);
        back.position.set(17.98, 0.65, 5);
        back.rotation.y = -Math.PI / 2;
        scene.add(back);
        const sign2 = neon("BAR", "#ffffff", 0.5, 0.16);
        sign2.position.set(17.97, 1.05, 5);
        sign2.rotation.y = -Math.PI / 2;
        scene.add(sign2);
        const box = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.24, 0.56), MAT.black);
        box.position.set(17.99, 1.05, 5);
        scene.add(box);
        for (const [tx, tz] of [[13.4, 2.4], [13.5, 7.5], [17.4, 2.3]]) {
          const tr = new THREE.Group();
          const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 0.8, 7), STD({ color: "#3a2618", roughness: 0.9 }));
          trunk.position.y = 0.4;
          tr.add(trunk);
          for (let k = 0; k < 4; k++) {
            const c = new THREE.Mesh(new THREE.IcosahedronGeometry(0.22 + r3() * 0.1, 1), STD({ color: ["#2a5a24", "#336a2a", "#244e20"][k % 3], roughness: 0.85, flatShading: true }));
            c.position.set((r3() - 0.5) * 0.3, 0.9 + r3() * 0.2, (r3() - 0.5) * 0.3);
            tr.add(c);
          }
          const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.08, 0.14, 12), STD({ color: "#8a7a6a", roughness: 0.9 }));
          pot.position.y = 0.07;
          tr.add(pot);
          tr.position.set(tx, 0, tz);
          tr.traverse((o) => o.castShadow = true);
          scene.add(tr);
        }
      }
      if (f === 1) {
        const ball = new THREE.Mesh(new THREE.IcosahedronGeometry(0.2, 3), STD({ color: "#fff", metalness: 1, roughness: 0.04, flatShading: true, envMapIntensity: 2.5 }));
        ball.position.set(5.5, H0 - 0.35, 4.5);
        scene.add(ball);
        spinners.push({ obj: ball });
        const pts = [];
        for (let i = 0; i < 260; i++) {
          const u = Math.random() * Math.PI * 2, v = Math.acos(Math.random() * 1.6 - 0.8);
          pts.push(Math.cos(u) * Math.sin(v) * 3.2, Math.cos(v) * 1.2, Math.sin(u) * Math.sin(v) * 2.3);
        }
        const fg = new THREE.BufferGeometry();
        fg.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
        const flecks = new THREE.Points(fg, new THREE.PointsMaterial({ color: "#ffffff", size: 3, sizeAttenuation: false, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
        flecks.position.copy(ball.position);
        scene.add(flecks);
        spinners.push({ obj: flecks, slow: true });
        const lasers = new THREE.Group();
        lasers.position.set(5.5, 0.9, 1.3);
        scene.add(lasers);
        for (let i = 0; i < 7; i++) {
          const l = new THREE.Mesh(new THREE.CylinderGeometry(4e-3, 4e-3, 7, 4), new THREE.MeshBasicMaterial({ color: new THREE.Color(i % 2 ? "#40ff70" : "#40e0ff").multiplyScalar(2.5), toneMapped: false, transparent: true, opacity: 0.32, blending: THREE.AdditiveBlending, depthWrite: false }));
          l.geometry.translate(0, 3.5, 0);
          l.rotation.x = Math.PI / 2 - 0.12;
          l.rotation.z = (i - 3) * 0.22;
          lasers.add(l);
        }
        beams.push({ lasers, f });
        const bfly = canvas(128, (gg) => {
          gg.clearRect(0, 0, 128, 128);
          const cl = ["#ff6ab8", "#7a5cff", "#ffd23f", "#39ffb6"][r3() * 4 | 0];
          gg.fillStyle = cl;
          for (const sx of [-1, 1]) {
            gg.beginPath();
            gg.ellipse(64 + sx * 28, 48, 30, 26, sx * 0.5, 0, 7);
            gg.fill();
            gg.beginPath();
            gg.ellipse(64 + sx * 22, 88, 20, 18, -sx * 0.4, 0, 7);
            gg.fill();
          }
          gg.fillStyle = "#111";
          gg.fillRect(61, 30, 6, 76);
        });
        for (const [bx, bz, ry] of [[2.02, 3.5, Math.PI / 2], [2.02, 5.5, Math.PI / 2], [8.98, 3.2, -Math.PI / 2], [4, 1.02, 0], [7.5, 1.02, 0]]) {
          const m = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.4), new THREE.MeshStandardMaterial({ map: tex2(bfly), transparent: true, emissive: "#ffffff", emissiveMap: tex2(bfly), emissiveIntensity: 0.6, side: THREE.DoubleSide }));
          m.position.set(bx, 0.9, bz);
          m.rotation.y = ry;
          scene.add(m);
        }
      }
      if (f === 2) {
        for (const [cx2, cz2] of [[4.5, 4.5], [10.5, 4.5]]) {
          const ch = new THREE.Group();
          ch.position.set(cx2, H0 - 0.38, cz2);
          const ring = new THREE.Mesh(new THREE.TorusGeometry(0.16, 8e-3, 6, 24), STD({ color: "#c8a040", metalness: 1, roughness: 0.25 }));
          ring.rotation.x = Math.PI / 2;
          ch.add(ring);
          const ring2 = ring.clone();
          ring2.scale.setScalar(0.55);
          ring2.position.y = 0.08;
          ch.add(ring2);
          const rod = new THREE.Mesh(new THREE.CylinderGeometry(4e-3, 4e-3, 0.4, 4), ring.material);
          rod.position.y = 0.2;
          ch.add(rod);
          for (let i = 0; i < 8; i++) {
            const a = i / 8 * Math.PI * 2;
            const cdl = new THREE.Mesh(new THREE.CylinderGeometry(6e-3, 6e-3, 0.04, 5), STD({ color: "#f0e8d0" }));
            cdl.position.set(Math.cos(a) * 0.16, 0.02, Math.sin(a) * 0.16);
            ch.add(cdl);
            const fl = new THREE.Mesh(new THREE.SphereGeometry(8e-3, 5, 4), new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffc060").multiplyScalar(3), toneMapped: false }));
            fl.position.set(Math.cos(a) * 0.16, 0.05, Math.sin(a) * 0.16);
            ch.add(fl);
          }
          for (let i = 0; i < 6; i++) {
            const cr = new THREE.Mesh(new THREE.OctahedronGeometry(0.012), STD({ color: "#fff", metalness: 1, roughness: 0.05, envMapIntensity: 2 }));
            const a = i / 6 * Math.PI * 2;
            cr.position.set(Math.cos(a) * 0.12, -0.04, Math.sin(a) * 0.12);
            ch.add(cr);
          }
          const pl = new THREE.PointLight("#ffb060", 1.6, 3, 1.6);
          pl.position.y = 0.02;
          ch.add(pl);
          scene.add(ch);
        }
        for (let z = 3; z <= 6; z += 0.25) {
          const fl = new THREE.Mesh(new THREE.SphereGeometry(7e-3, 5, 4), new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffc060").multiplyScalar(3), toneMapped: false }));
          fl.position.set(1.04, 0.55 + Math.round(z * 4) % 3 * 0.18, z);
          scene.add(fl);
        }
      }
      {
        const haze = (x, z, y, sz, col, op) => {
          const sp = glow(col, sz, op);
          sp.position.set(x, y, z);
          scene.add(sp);
        };
        if (f === 0) {
          const ironM = STD({ color: "#3a1412", metalness: 0.55, roughness: 0.5 });
          for (const [cx2, cz2] of [[4, 3], [9, 3], [4, 6.6], [9, 6.6]]) {
            const c = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, H0, 10), ironM);
            c.position.set(cx2, H0 / 2, cz2);
            c.castShadow = true;
            scene.add(c);
            const cap = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.05, 0.16), ironM);
            cap.position.set(cx2, H0 - 0.025, cz2);
            scene.add(cap);
            const base = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.06, 0.13), ironM);
            base.position.set(cx2, 0.03, cz2);
            scene.add(base);
          }
          const duct = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 9.6, 14), STD({ color: "#8a8a90", metalness: 0.9, roughness: 0.45, envMapIntensity: 0.5 }));
          duct.rotation.z = Math.PI / 2;
          duct.position.set(6.5, H0 - 0.16, 4.6);
          scene.add(duct);
          for (let x = 2.4; x < 11; x += 1.2) {
            const band = new THREE.Mesh(new THREE.TorusGeometry(0.092, 6e-3, 4, 14), MAT.steel);
            band.rotation.y = Math.PI / 2;
            band.position.set(x, H0 - 0.16, 4.6);
            scene.add(band);
          }
          for (const [wx, wz] of [[4.5, 4.5], [8.5, 4.5]]) {
            const wl = new THREE.PointLight("#ff2a30", 1.3, 5, 1.2);
            wl.position.set(wx, H0 - 0.25, wz);
            scene.add(wl);
          }
          for (const [hx, hz] of [[5, 4], [8, 5], [6.5, 6]]) haze(hx, hz, 0.75, 2.6, "#ff3040", 0.07);
        }
        if (f === 1) {
          const tw = [];
          for (let i = 0; i < 220; i++) tw.push(2.1 + r3() * 6.8, H0 - 0.015, 2.1 + r3() * 4.8);
          const twg = new THREE.BufferGeometry();
          twg.setAttribute("position", new THREE.Float32BufferAttribute(tw, 3));
          const twm = new THREE.Points(twg, new THREE.PointsMaterial({ color: new THREE.Color("#fff2c8").multiplyScalar(1.6), size: 2, sizeAttenuation: false, transparent: true, opacity: 0.9, toneMapped: false }));
          scene.add(twm);
          spinners.push({ obj: twm, twinkle: true });
          const banq = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.44, 0.2, 24), STD({ ...curtain, roughness: 0.8 }));
          banq.position.set(8.3, 0.1, 6.2);
          scene.add(banq);
          const back = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.42, 16), STD({ ...curtain, roughness: 0.8 }));
          back.position.set(8.3, 0.3, 6.2);
          scene.add(back);
          const mirM = STD({ color: "#d8c8c8", metalness: 1, roughness: 0.06, envMapIntensity: 1.4 }), gold = STD({ color: "#b08a3a", metalness: 1, roughness: 0.3 });
          for (const mx of [2.6, 4.4]) {
            const fr = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.42, 0.02), gold);
            fr.position.set(mx, 0.82, 7.98);
            scene.add(fr);
            const mr = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.34), mirM);
            mr.position.set(mx, 0.82, 7.965);
            mr.rotation.y = Math.PI;
            scene.add(mr);
          }
          for (const [wx, wz] of [[3.5, 4.5], [7.5, 4.5]]) {
            const wl = new THREE.PointLight("#ff3048", 1.2, 4.5, 1.2);
            wl.position.set(wx, H0 - 0.3, wz);
            scene.add(wl);
          }
          for (const [hx, hz] of [[4, 4], [6.5, 4.5]]) haze(hx, hz, 0.8, 2.4, "#8a50ff", 0.06);
        }
        if (f === 2) {
          const rafter = MAT.wood;
          for (let x = 2.5; x <= 13.5; x += 1.5) for (const sgn of [-1, 1]) {
            const r = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 1.3), rafter);
            r.position.set(x, H0 - 0.18, 4.5 + sgn * 1.9);
            r.rotation.x = sgn * 0.45;
            scene.add(r);
          }
          const sky = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.6), new THREE.MeshBasicMaterial({ color: "#1c2a4a", toneMapped: false }));
          sky.rotation.x = Math.PI / 2;
          sky.position.set(7.5, H0 - 5e-3, 4.5);
          scene.add(sky);
          const frame2 = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.03, 0.7), MAT.black);
          frame2.position.set(7.5, H0 - 0.02, 4.5);
          frame2.material = MAT.black;
          const fe = new THREE.EdgesGeometry(new THREE.BoxGeometry(1.5, 0.03, 0.7));
          scene.add(new THREE.LineSegments(fe, new THREE.LineBasicMaterial({ color: "#2a1a10" })));
          for (const [hx, hz] of [[5, 4.5], [10, 4.5]]) haze(hx, hz, 0.8, 2.4, "#ffa040", 0.05);
        }
      }
      {
        const CARDS = [
          [[2.6, 2.6, "Dance_01"], [3, 6.4, "Dance_02"], [10.4, 2.6, "Dance_03"], [10.4, 6.4, "Dance_04"], [7.8, 2.3, "Dance_05"], [3, 8.5, "Bar_01"], [7.6, 9.4, "Bar_02"]],
          [[2.5, 2.5, "Dance_06"], [2.6, 6.4, "Dance_07"], [8.5, 2.5, "Dance_08"], [8.6, 5, "Dance_01"], [4.6, 6.6, "Bar_03"]],
          [[2.6, 2.6, "Dance_02"], [12.8, 2.6, "Dance_05"], [12.9, 6.3, "Dance_03"], [5, 2.4, "Bar_04"], [2.6, 6.2, "Bar_05"], [10, 2.4, "Dance_07"]]
        ][f];
        if (f === 0) {
          const NAMES2 = ["Bar_01", "Bar_02", "Bar_03", "Bar_04", "Bar_05", "Dance_01", "Dance_02", "Dance_03", "Dance_04", "Dance_05", "Dance_06", "Dance_07", "Dance_08"];
          let k = 0;
          for (const [row, z] of [[0, 7.5], [1, 7]]) for (let x = 2.35 + row * 0.22; x <= 8.75; x += 0.44) {
            const j = Math.sin(k * 12.9898) * 43758.5453, r = j - Math.floor(j);
            CARDS.push([x + (r - 0.5) * 0.12, z + (r - 0.5) * 0.1, NAMES2[(k * 5 + row * 3) % NAMES2.length]]);
            k++;
          }
        }
        const tl = new THREE.TextureLoader();
        for (const [cx2, cz2, name] of CARDS) {
          const t2 = tl.load("models/cards/" + name + ".webp", (tt) => {
            const im = tt.image;
            sp.scale.set(0.74 * im.width / im.height, 0.74, 1);
            sp.position.y = 0.37;
          });
          t2.colorSpace = THREE.SRGBColorSpace;
          const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t2, transparent: true, alphaTest: 0.4, color: "#b8a8b8" }));
          sp.position.set(cx2, 0.37, cz2);
          sp.scale.set(0.4, 0.74, 1);
          scene.add(sp);
        }
      }
      for (const e of ENTS.filter((e2) => e2.f === f)) {
        if (e.girl || e.kind.startsWith("goth") || e.kind === "bf") {
          const rec = { e, f, phKind: e.kind, scaleMul: e.kind === "bf" ? 1.15 : 1, t0: 0.1 + (e.x * 13 + e.y * 7) % 5 * 0.17 };
          placeHenshaw(scene, gothFor(e), e.x, e.y, rec);
          people.push(rec);
        } else {
          const p = makeProp(e, f, H0);
          if (p) {
            p.position.set(e.x, 0, e.y);
            scene.add(p);
            if (p.userData.spin) spinners.push({ obj: p.userData.spin });
          }
        }
      }
      for (const p of PALS.filter((p2) => p2.f === f)) {
        const rec = { e: p, f, pal: true };
        placeHenshaw(scene, p.who, p.x, p.y, rec);
        people.push(rec);
      }
      {
        const H02 = HEIGHT[f], list = [], bb = new THREE.Box3();
        scene.updateMatrixWorld(true);
        scene.traverse((o) => {
          if (o.isMesh || o.isPoints || o.isSprite) {
            bb.setFromObject(o);
            if (!bb.isEmpty() && bb.min.y >= H02 * 0.82) list.push(o);
          }
        });
        const hemi = new THREE.HemisphereLight("#b0a0ff", "#402030", 0);
        scene.add(hemi);
        overhead[f] = { list, shown: true, hemi };
      }
      scenes.push(scene);
    });
    function makeProp(e, f, H0) {
      const g = new THREE.Group();
      const add = (geo, m, x, y, z) => {
        const o = new THREE.Mesh(geo, m);
        o.position.set(x, y, z);
        o.castShadow = true;
        o.receiveShadow = true;
        g.add(o);
        return o;
      };
      switch (e.kind) {
        case "column":
          add(new THREE.CylinderGeometry(0.05, 0.05, H0, 12), MAT.steel, 0, H0 / 2, 0);
          add(new THREE.CylinderGeometry(0.07, 0.07, 0.04, 12), MAT.steel, 0, 0.02, 0);
          break;
        case "bench":
          add(new THREE.BoxGeometry(0.62, 0.04, 0.24), MAT.wood, 0, 0.2, 0);
          add(new THREE.BoxGeometry(0.56, 0.18, 0.18), MAT.black, 0, 0.09, 0);
          break;
        case "stall": {
          add(new THREE.BoxGeometry(0.7, 0.32, 0.36), STD({ color: "#2a1a3a", roughness: 0.8 }), 0, 0.16, 0);
          const c = canvas(64, (gg) => {
            for (let i = 0; i < 64; i += 16) {
              gg.fillStyle = "#ff3fa4";
              gg.fillRect(i, 0, 8, 64);
              gg.fillStyle = "#111";
              gg.fillRect(i + 8, 0, 8, 64);
            }
          });
          add(new THREE.BoxGeometry(0.76, 0.02, 0.44), STD({ map: tex2(c), roughness: 0.8 }), 0, 0.78, 0);
          for (const sx of [-0.35, 0.35]) add(new THREE.CylinderGeometry(0.01, 0.01, 0.78, 6), MAT.steel, sx, 0.39, 0.18);
          for (let i = 0; i < 4; i++) add(new THREE.BoxGeometry(0.1, 0.03, 0.12), STD({ color: ["#111", "#8a1030", "#3a1050", "#ddd"][i], roughness: 0.5 }), -0.24 + i * 0.16, 0.335, 0);
          break;
        }
        case "bbq": {
          add(new THREE.CylinderGeometry(0.17, 0.14, 0.12, 16), MAT.black, 0, 0.32, 0);
          for (const a of [0, 2.1, 4.2]) add(new THREE.CylinderGeometry(0.01, 0.01, 0.3, 5), MAT.black, Math.cos(a) * 0.1, 0.15, Math.sin(a) * 0.1);
          add(new THREE.CylinderGeometry(0.15, 0.15, 0.01, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color("#ff6a10").multiplyScalar(2), toneMapped: false }), 0, 0.38, 0);
          const pl = new THREE.PointLight("#ff7020", 1.2, 1.4, 2);
          pl.position.set(0, 0.5, 0);
          g.add(pl);
          break;
        }
        case "hightable":
          add(new THREE.CylinderGeometry(0.015, 0.015, 0.5, 8), MAT.steel, 0, 0.25, 0);
          add(new THREE.CylinderGeometry(0.15, 0.15, 0.02, 20), MAT.black, 0, 0.51, 0);
          add(new THREE.CylinderGeometry(0.018, 0.015, 0.07, 12), STD({ color: "#d89020", transparent: true, opacity: 0.85, roughness: 0.1 }), 0.05, 0.555, 0);
          break;
        case "discoball": {
          add(new THREE.CylinderGeometry(3e-3, 3e-3, 0.3, 4), MAT.steel, 0, H0 - 0.15, 0);
          const b = add(new THREE.IcosahedronGeometry(0.1, 2), STD({ color: "#ffffff", metalness: 1, roughness: 0.05, flatShading: true, envMapIntensity: 2 }), 0, H0 - 0.36, 0);
          g.userData.spin = b;
          break;
        }
        case "sofa":
          add(new THREE.BoxGeometry(0.7, 0.2, 0.32), STD({ color: "#3a1218", roughness: 0.6 }), 0, 0.1, 0);
          add(new THREE.BoxGeometry(0.7, 0.24, 0.08), STD({ color: "#4a1820", roughness: 0.6 }), 0, 0.28, -0.12);
          break;
        case "barsign": {
          const s = neon("BAR", "#5ff0ff", 0.4, 0.12);
          s.position.y = H0 - 0.18;
          g.add(s);
          g.userData.billboard = s;
          break;
        }
        case "bunting": {
          const c = canvas(128, (gg) => {
            ["#ff3fa4", "#ffd23f", "#39ffb6", "#8a5cff", "#ff7a20"].forEach((cl, i) => {
              gg.fillStyle = cl;
              gg.beginPath();
              const x = 6 + i * 24;
              gg.moveTo(x, 10);
              gg.lineTo(x + 20, 10);
              gg.lineTo(x + 10, 40);
              gg.fill();
            });
          });
          const m = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), new THREE.MeshStandardMaterial({ map: tex2(c), transparent: true, side: THREE.DoubleSide, roughness: 0.8 }));
          m.position.y = 0.6;
          g.add(m);
          break;
        }
        case "up":
        case "down":
          return null;
        default:
          return null;
      }
      return g;
    }
    function makeStar() {
      const g = new THREE.Group();
      const lab = canvas(256, (gg) => {
        gg.fillStyle = "#060608";
        gg.fillRect(0, 0, 256, 256);
        gg.fillStyle = "#c8c8d8";
        gg.font = "bold 26px serif";
        gg.textAlign = "center";
        gg.fillText("MIDNIGHT", 128, 70);
        gg.fillText("MASS", 128, 100);
        gg.font = "18px serif";
        gg.fillText("STOUT", 128, 210);
        gg.font = "bold 15px sans-serif";
        gg.fillText("8.8% FLUX", 128, 236);
        gg.beginPath();
        gg.moveTo(128, 120);
        gg.quadraticCurveTo(70, 110, 60, 160);
        gg.quadraticCurveTo(100, 150, 128, 175);
        gg.quadraticCurveTo(156, 150, 196, 160);
        gg.quadraticCurveTo(186, 110, 128, 120);
        gg.fill();
      });
      const can = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.11, 24), [STD({ map: tex2(lab), metalness: 0.7, roughness: 0.25, envMapIntensity: 1.2 }), MAT.chrome, MAT.chrome]);
      g.add(can);
      const sh = new THREE.Shape();
      for (let i = 0; i < 10; i++) {
        const r = i % 2 ? 0.022 : 0.05, a = i / 10 * Math.PI * 2 + Math.PI / 2;
        const px = Math.cos(a) * r, py = Math.sin(a) * r;
        i ? sh.lineTo(px, py) : sh.moveTo(px, py);
      }
      sh.closePath();
      const star2 = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.012, bevelEnabled: true, bevelSize: 4e-3, bevelThickness: 4e-3, bevelSegments: 1 }), new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffd23f").multiplyScalar(3), toneMapped: false }));
      star2.geometry.center();
      star2.position.y = 0.11;
      g.add(star2);
      const halo = glow("#ffd23f", 0.5, 0.8);
      halo.position.y = 0.11;
      g.add(halo);
      const pl = new THREE.PointLight("#ffd060", 2.5, 2.2, 1.6);
      pl.position.y = 0.15;
      g.add(pl);
      return g;
    }
    let starObj = null, starFloor = -1, serveObj = null;
    function setStar(s) {
      if (starObj && starObj.parent) starObj.parent.remove(starObj);
      if (!s) {
        starObj = null;
        return;
      }
      starObj = starObj || makeStar();
      starFloor = s.f;
      starObj.position.set(s.x, 0.32, s.y);
      scenes[s.f].add(starObj);
    }
    const hand = new THREE.Group();
    const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.018, 0.075, 16), new THREE.MeshStandardMaterial({ color: "#e0a020", transparent: true, opacity: 0.88, roughness: 0.05, emissive: "#402000" }));
    const froth = new THREE.Mesh(new THREE.CylinderGeometry(0.0225, 0.0225, 0.012, 16), new THREE.MeshStandardMaterial({ color: "#f6efe0", roughness: 0.9 }));
    froth.position.y = 0.042;
    glass.add(froth);
    const fist = new THREE.Mesh(new THREE.SphereGeometry(0.022, 12, 8), new THREE.MeshStandardMaterial({ color: "#e8c0a0", roughness: 0.6 }));
    fist.scale.set(1, 0.9, 1.1);
    fist.position.set(0.015, -8e-3, 8e-3);
    hand.add(glass);
    hand.add(fist);
    hand.scale.setScalar(0.75);
    camera.add(hand);
    function setupComposer(w, h) {
      composer = new EffectComposer(renderer);
      composer.setPixelRatio(PR);
      composer.setSize(w, h);
      composer.addPass(renderPass = new RenderPass(scenes[0], camera));
      bloom = new UnrealBloomPass(new THREE.Vector2(w / 2, h / 2), 0.45, 0.4, 0.9);
      composer.addPass(bloom);
      composer.addPass(new OutputPass());
    }
    let renderPass, vw = 640, vh = 320;
    function resize(w, h) {
      vw = Math.max(64, Math.round(w));
      vh = Math.max(32, Math.round(h));
      renderer.setSize(vw, vh, false);
      glc.style.width = w + "px";
      glc.style.height = h + "px";
      camera.aspect = vw / vh;
      camera.updateProjectionMatrix();
      if (!composer) setupComposer(vw, vh);
      else {
        composer.setPixelRatio(PR);
        composer.setSize(vw, vh);
      }
    }
    let ftAcc = 0, ftN = 0, lastT = performance.now(), qualityStep = 0;
    function watchSpeed() {
      const now = performance.now(), dt = now - lastT;
      lastT = now;
      if (dt > 200) return;
      ftAcc += dt;
      ftN++;
      if (ftN >= 90) {
        const avg = ftAcc / ftN;
        ftAcc = 0;
        ftN = 0;
        if (avg > 26 && qualityStep < 3) {
          qualityStep++;
          if (qualityStep === 1) {
            renderer.shadowMap.enabled = false;
            scenes.forEach((s) => s.traverse((o) => {
              if (o.material) o.material.needsUpdate = true;
            }));
          }
          if (qualityStep === 2) {
            PR = Math.max(0.6, PR * 0.7);
            renderer.setPixelRatio(PR);
            resize(parseFloat(glc.style.width), parseFloat(glc.style.height));
          }
          if (qualityStep === 3) useBloom = false;
        }
      }
    }
    let lastFloor = -1, walkT = 0, lastX = 0, lastY = 0, closeK = 0, closeE = null;
    function render3() {
      watchSpeed();
      const scene = scenes[P.f];
      if (lastFloor !== P.f) {
        scene.add(camera);
        lastFloor = P.f;
        if (renderPass) renderPass.scene = scene;
      }
      const moved = Math.hypot(P.x - lastX, P.y - lastY);
      lastX = P.x;
      lastY = P.y;
      walkT += moved * 9;
      const bob = Math.sin(walkT) * 0.01;
      const follow = camMode === "follow";
      meRecs.forEach((r, f) => {
        if (r.obj) r.obj.visible = follow && f === P.f;
      });
      if (overhead[P.f] && overhead[P.f].shown !== !follow) {
        overhead[P.f].shown = !follow;
        for (const m of overhead[P.f].list) m.visible = !follow;
        overhead[P.f].hemi.intensity = follow ? 0.9 : 0;
      }
      if (!follow) render3._snap = false;
      const sfx_ = stairFx[P.f];
      if (sfx_) {
        const open = !!floorPass[P.f];
        if (sfx_.isOpen !== open) {
          sfx_.isOpen = open;
          sfx_.rope.forEach((o) => o.visible = !open);
          sfx_.open.forEach((o) => o.visible = open);
        }
        if (open) sfx_.open[0].material.opacity = 0.16 + Math.sin(frame * 0.08) * 0.08;
      }
      hand.visible = !follow && hadBeer;
      wallClip.constant = follow ? HEIGHT[P.f] * 0.5 : 999;
      if (follow) {
        const r = meRecs[P.f];
        if (r && r.obj) {
          r.obj.position.set(P.x, 0, P.y);
          r.obj.rotation.y = Math.atan2(Math.cos(P.a), Math.sin(P.a));
          if (r.mixer) {
            const act = r.mixer._actions[0];
            if (act) act.timeScale = 1;
            r.mixer.update(Math.min(0.04, moved / 0.055 / 60 * 1.3));
          }
        }
        const ca = Math.cos(camA), sa = Math.sin(camA);
        const want = new THREE.Vector3(P.x - ca * 0.95, 2.15, P.y - sa * 0.95);
        if (!render3._snap || render3._f !== P.f) {
          camera.position.copy(want);
          render3._snap = true;
          render3._f = P.f;
        } else camera.position.lerp(want, 0.15);
        camera.lookAt(P.x + ca * 0.35, 0.25, P.y + sa * 0.35);
      } else {
        camera.position.set(P.x, EYE + bob, P.y);
        camera.lookAt(P.x + Math.cos(P.a), EYE + bob - 0.02, P.y + Math.sin(P.a));
      }
      {
        const tg = talk && talk.e && talk.e.girl ? talk.e : null;
        if (tg) closeE = tg;
        closeK += ((tg ? 1 : 0) - closeK) * 0.09;
        if (closeK < 2e-3 && !tg) closeE = null;
        if (closeE && closeK > 2e-3) {
          const g = closeE, dx = P.x - g.x, dy = P.y - g.y, d = Math.hypot(dx, dy) || 1, k = closeK * closeK * (3 - 2 * closeK);
          const want = new THREE.Vector3(g.x + dx / d * 0.45, 0.64, g.y + dy / d * 0.45), look = new THREE.Vector3(g.x, 0.59, g.y);
          const curLook = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion).multiplyScalar(0.6).add(camera.position);
          camera.position.lerp(want, k);
          camera.lookAt(curLook.lerp(look, k));
          hand.visible = hand.visible && k < 0.3;
          const rec = people.find((r) => r.e === g);
          if (rec && rec.obj) {
            const ya = Math.atan2(dx, dy);
            let dr = ya - rec.obj.rotation.y;
            dr = Math.atan2(Math.sin(dr), Math.cos(dr));
            rec.obj.rotation.y += dr * 0.15;
          }
          meRecs.forEach((r) => {
            if (r.obj && k > 0.5) r.obj.visible = false;
          });
        }
      }
      for (const r of people) if (r.e && r.e.lookT > frame && r.obj) {
        const ya = Math.atan2(P.x - r.e.x, P.y - r.e.y);
        let dr = ya - r.obj.rotation.y;
        dr = Math.atan2(Math.sin(dr), Math.cos(dr));
        r.obj.rotation.y += dr * 0.12;
      }
      hand.position.set(0.085 + Math.cos(walkT * 0.5) * 5e-3, -0.1 + Math.abs(Math.sin(walkT * 0.5)) * 5e-3, -0.25);
      const level = Math.max(0.15, conf / 100);
      glass.scale.y = 0.4 + level * 0.6;
      froth.visible = level > 0.3;
      const sh = (frame >> 4) % 4;
      for (let k = 0; k < 4; k++) danceMats[k].emissive.copy(DANCE[(k + sh) % 4]);
      for (const s of spinners) {
        if (s.twinkle) {
          s.obj.material.opacity = 0.65 + Math.sin(frame * 0.21) * 0.25;
          s.obj.rotation.y = 0;
          continue;
        }
        if (s.gobo) {
          s.obj.rotation.z += 4e-3;
          continue;
        }
        if (s.slow) {
          s.obj.rotation.y += 6e-3;
          continue;
        }
        s.obj.rotation.y += 0.04;
        if (s.bob) s.obj.position.y = 0.62 + Math.sin(frame / 12) * 0.04;
      }
      for (const d of decals) {
        const lit = !d.up || floorPass[d.f];
        d.m.material.opacity = (((frame >> 3) + 6 - d.d) % 6 < 3 ? 1 : 0.3) * (lit ? 1 : 0.18);
      }
      for (const b of beams) {
        if (b.f !== P.f) continue;
        if (b.lasers) {
          b.lasers.rotation.y = Math.sin(frame / 60) * 0.5;
          b.lasers.rotation.x = Math.sin(frame / 37) * 0.12;
          continue;
        }
        const t = frame / 45 + b.i * 1.7;
        b.piv.rotation.x = Math.sin(t) * 0.5;
        b.piv.rotation.z = Math.cos(t * 0.8) * 0.5;
      }
      for (const L of ledScreens) {
        if (P.f !== 0 || frame % 3) continue;
        const g2 = L.c.getContext("2d");
        for (let x = 0; x < 128; x += 4) for (let y = 0; y < 32; y += 4) {
          const v = Math.sin(x * 0.08 + frame * 0.05) + Math.cos(y * 0.2 - frame * 0.07);
          g2.fillStyle = v > 0.9 ? "#ff2a40" : v > 0 ? "#3a0a14" : v > -0.8 ? "#1a1a22" : "#000";
          g2.fillRect(x, y, 3, 3);
        }
        g2.fillStyle = "#ffb090";
        g2.font = "bold 14px monospace";
        g2.fillText("SYNTHETIC CULTURE", 128 - frame % 300 * 0.9, 21);
        L.m.material.map.needsUpdate = true;
      }
      if (starObj) {
        starObj.rotation.y += 0.03;
        starObj.position.y = 0.32 + Math.sin(frame / 15) * 0.025;
      }
      for (const p of people) {
        if (p.f !== P.f || !p.obj) continue;
        const o = p.obj, e = p.e;
        if (e.hide) {
          o.visible = false;
          continue;
        }
        o.visible = true;
        const dx = P.x - o.position.x, dz = P.y - o.position.z, d = Math.hypot(dx, dz);
        if (d < 3.5 && !p.bar) {
          const want = Math.atan2(dx, dz);
          let da = want - o.rotation.y;
          while (da > Math.PI) da -= 2 * Math.PI;
          while (da < -Math.PI) da += 2 * Math.PI;
          o.rotation.y += da * 0.08;
        }
        const tile = FLOORS[P.f].g[Math.floor(e.y)] && FLOORS[P.f].g[Math.floor(e.y)][Math.floor(e.x)];
        if (p.henshaw) {
          const B = p.bones, t2 = frame / 30;
          if (B.LeftArm) {
            B.Spine && (B.Spine.rotation.y = Math.sin(t2 * 0.5) * 0.05);
          }
          p.mixer && p.mixer.update(0);
          if (tile === "d" && d > 1.2 && !p.pal) {
            const ph = (e.x * 3 + e.y) % 6;
            o.position.y = Math.abs(Math.sin(frame / 9 + ph)) * 0.018;
            if (B.Head) B.Head.rotation.x += Math.sin(frame / 4.5 + ph) * 0.18;
          } else o.position.y = 0;
          continue;
        }
        const u = o.userData;
        if (!u.arms) continue;
        const t = frame / 10 + u.phase;
        if (tile === "d" && d > 1.2) {
          u.arms[0].rotation.z = -2.6 - Math.sin(t * 1.3) * 0.4;
          u.arms[1].rotation.z = 2.6 + Math.cos(t * 1.3) * 0.4;
          o.position.y = Math.abs(Math.sin(t * 1.3)) * 0.02;
          u.head.rotation.x = Math.sin(t * 2.6) * 0.25;
        } else {
          u.arms[0].rotation.z = -0.12 - Math.sin(t * 0.4) * 0.04;
          u.arms[1].rotation.z = 0.12 + Math.sin(t * 0.4) * 0.04;
          o.position.y = 0;
          u.head.rotation.x = 0;
          u.torso.rotation.y = Math.sin(t * 0.3) * 0.06;
        }
      }
      if (useBloom && composer) composer.render();
      else renderer.render(scene, camera);
    }
    const meRecs = [];
    let meWho = null;
    function setPlayer(w) {
      if (w === meWho) return;
      meRecs.forEach((r) => {
        if (r.obj && r.obj.parent) r.obj.parent.remove(r.obj);
      });
      meRecs.length = 0;
      meWho = w;
      scenes.forEach((sc, f) => {
        const r = { e: { x: 0, y: 0, f }, f };
        placeHenshaw(sc, w, 0, 0, r);
        meRecs.push(r);
      });
    }
    return { render: render3, resize, setStar, setPlayer, glc, scenes };
  })();
  window.__hdResize = GL3D.resize;
  window.__exportEgg = () => new Promise((res, rej) => {
    const g = new THREE.Group();
    GL3D.scenes.forEach((sc, f) => {
      const c = new THREE.Group();
      sc.children.forEach((o) => {
        if (o.isLight || o.isPoints) return;
        let skin = false;
        o.traverse((n) => {
          if (n.isSkinnedMesh) skin = true;
        });
        if (!skin) c.add(o.clone());
      });
      c.position.y = [0, 1.25, 2.6][f];
      c.name = ["ground_floor_metal", "middle_floor_synth", "loft_trad_goth"][f];
      g.add(c);
    });
    new GLTFExporter().parse(g, (r) => {
      const u = new Uint8Array(r);
      let s = "";
      for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768));
      res(btoa(s));
    }, rej, { binary: true, onlyVisible: true });
  });
  fit();
  const TALKKEY = () => matchMedia("(pointer: coarse)").matches ? "J" : "SPACE";
  let confShowT = 0, lastConf = -1, lastCash = -1;
  const MAPCOL = { ".": "#3a3048", "d": "#ff3fa4", "g": "#2a7a30", "w": "#7a5a32", "o": "#4a2c1a", "q": "#3a3a3a", "G": "#1a4a1a", "L": "#4a3020", "k": "#ffd23f", "B": "#15101e", "K": "#ffd23f", "P": "#555", "D": "#8a5cff", "F": "#3a6a3a", "W": "#4a6aa0", "E": "#e03030", "U": "#ffffff", "N": "#ffffff", "V": "#8a5cff", "C": "#ffd23f" };
  const FLOORNAME = ["GROUND FLOOR \xB7 METAL", "MIDDLE FLOOR \xB7 SYNTHS", "THE LOFT \xB7 TRAD GOTH"];
  const MAPLABELS = [
    [["BAR", 5.5, 9.4, "#ffd23f"], ["UP", 12.5, 12.4, "#fff"], ["OUTSIDE", 15.5, 5.2, "#7ad07a"], ["ENTRANCE", 8, 16.6, "#ff5050"], ["DJ", 6.5, 1.3, "#c8a0ff"]],
    [["BAR", 3.5, 8.4, "#ffd23f"], ["UP", 5.5, 11.4, "#fff"], ["DOWN", 12.5, 11.4, "#fff"], ["OUTSIDE", 13.5, 4.8, "#e0b080"], ["DJ", 5.5, 1.3, "#c8a0ff"]],
    [["BAR", 1.5, 6.4, "#ffd23f"], ["DOWN", 14.5, 10.6, "#fff"], ["OUTSIDE", 16, 4.4, "#e0b080"], ["BALCONY", 7.5, 8.6, "#c8a0ff"]]
  ];
  const ansEl = document.getElementById("ans");
  let ansFor = null;
  let lastZone = "", zoneT = 0;
  {
    let build = "final";
    try {
      build = localStorage.getItem("henshaws_build") || "final";
    } catch (e) {
    }
    if (build !== "final") {
      const b = document.createElement("button");
      b.id = "testWin";
      b.textContent = "TEST: FINISH LEVEL";
      b.style.cssText = 'position:fixed;z-index:25;left:50%;top:calc(8px + env(safe-area-inset-top));transform:translateX(-50%);font:10px "Russo One",sans-serif;letter-spacing:.06em;color:#ffe14a;background:#050b18cc;border:1px dashed #ffe14a88;border-radius:8px;padding:6px 10px';
      document.body.appendChild(b);
      b.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (state === "play") {
          gotStar = true;
          finish("star");
          b.remove();
        }
      });
    }
  }
  window.__egg = { endChase, get hadBeer() {
    return hadBeer;
  }, tp(f, x, y, a) {
    P.f = f;
    P.x = x;
    P.y = y;
    P.a = a;
    camA = a;
  }, get talk() {
    return talk;
  }, story: () => clock(), viewName: () => camMode === "fp" ? "EYES" : "ABOVE", toggleView: () => toggleView(), map() {
    if (state === "play") showMap = true;
  }, mission() {
    const coarse = matchMedia("(pointer: coarse)").matches, esc = (t) => String(t).replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]);
    const ctl = coarse ? [["JOYSTICK", "MOVE AND TURN"], ["WALK UP", "TALK TO SOMEONE"], ["TAP", "PICK AN ANSWER"], ["MAP", "IN THIS MENU"], ["S", "PAUSE"]] : [["WASD / ARROWS", "MOVE AND TURN"], ["WALK UP", "TALK TO SOMEONE"], ["1 2 3 / CLICK", "PICK AN ANSWER"], ["M", "MAP"], ["C", "EYES / ABOVE VIEW"], ["ESC / P", "PAUSE"]];
    return "<h4>MISSION \xB7 LEVEL 3</h4><p>" + esc(missionText || "TALK TO THE GOTHS. FIND OUT WHERE THE MIDNIGHT MASS IS.") + '</p><div class="pg">' + esc(goalLine()) + "<br>TIME LEFT: " + ((s) => Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"))(Math.ceil(tLeft / 60)) + ". CLUES FOUND: " + numbers.length + ". CONFIDENCE " + Math.max(0, conf) + "%</div>" + (missionTip && EGG_D.hints ? '<div class="tp">TIP: ' + esc(missionTip) + "</div>" : "") + '<div class="ctl">' + ctl.map(([k, v]) => "<b>" + k + "</b> " + v).join("<br>") + "</div>";
  }, get floorPass() {
    return floorPass;
  }, get hadBeer() {
    return hadBeer;
  }, get serveX() {
    return serveX;
  }, get serveTo() {
    return serveTo;
  }, get endWhy() {
    return endWhy;
  }, get tLeft() {
    return tLeft;
  }, set tLeft(v) {
    tLeft = v;
  }, get conf() {
    return conf;
  }, use, ENTS, facing, get P() {
    return P;
  }, get state() {
    return state;
  }, choose: choose2, use, FLOORS, teleport(f, x, y, a) {
    P.f = f;
    P.x = x;
    P.y = y;
    P.a = a;
  }, get talk() {
    return talk;
  }, get numbers() {
    return numbers;
  }, get star() {
    return star;
  } };
  fit();
  let last = 0, acc = 0;
  (document.fonts ? document.fonts.load('8px "Press Start 2P"') : Promise.resolve()).catch(() => {
  }).then(() => requestAnimationFrame((t) => {
    last = t;
    loop(t);
  }));
}
n64(true);
setupWatch({
  items: () => [["RESUME", () => {
  }], ["VIEW: " + window.__egg.viewName() + " \u25B8", () => window.__egg.toggleView()], ["MAP", () => {
    window.__egg.map();
  }], ["RESTART", () => location.reload()], ["LEVEL SELECT", () => {
    location.href = "index.html";
  }]],
  mission: () => window.__egg.mission(),
  clock: () => window.__egg.story(),
  label: () => "LV3"
});
setInterval(() => setWatchable(window.__egg.state === "play"), 300);
{
  const q = new URLSearchParams(location.search), w = q.get("who");
  {
    const go = () => {
      if (window.__egg.state !== "select") return;
      try {
        window.__egg.choose(2);
      } catch (e) {
        setTimeout(go, 100);
      }
    };
    go();
  }
  if (q.get("from") === "hub") {
    const mk = (txt, css, href) => {
      const b = document.createElement("a");
      b.textContent = txt;
      b.href = href;
      b.style.cssText = 'position:fixed;z-index:9;font:9px "Press Start 2P",monospace;color:#f3e9ff;background:#07060ccc;border:2px solid #ffffff40;border-radius:10px;padding:8px 10px;text-decoration:none;' + css;
      document.body.appendChild(b);
      return b;
    };
    const nx = mk("NEXT LEVEL \u25B6\uFE0E", "left:50%;bottom:28%;transform:translateX(-50%);font-size:13px;padding:16px 20px;border-color:#39ffb6;display:none", "index.html?who=adam&after=3#level=4");
    setInterval(() => {
      nx.style.display = window.__egg.state === "end" && window.__egg.endWhy === "star" ? "block" : "none";
      if (window.__egg.state === "end" && window.__egg.endWhy === "star") {
        for (const k of ["henshaws", "henshaws_final"]) try {
          const sv = JSON.parse(localStorage.getItem(k) || "{}");
          sv.done3 = true;
          localStorage.setItem(k, JSON.stringify(sv));
        } catch (e) {
        }
      }
    }, 300);
  }
}
{
  const goFull = () => {
    const d = document, el = d.documentElement;
    if (d.fullscreenElement || d.webkitFullscreenElement) return;
    const rq = el.requestFullscreen || el.webkitRequestFullscreen;
    if (rq) try {
      const p = rq.call(el, { navigationUI: "hide" });
      if (p && p.catch) p.catch(() => {
      });
    } catch (_) {
    }
  };
  addEventListener("pointerup", goFull, true);
}
