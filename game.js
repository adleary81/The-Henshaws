// src/modelload.js
function patchLoader(loader3) {
  const orig = loader3.load.bind(loader3);
  loader3.load = (url, onLoad, onProgress, onError) => {
    if (!/\.glb$/.test(url)) return orig(url, onLoad, onProgress, onError);
    if (self.HENSHAWS_GLB) {
      meshopt(loader3).then(() => orig(url, onLoad, onProgress, onError), (e) => onError && onError(e));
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
      loader3.parse(out, base, onLoad, onError);
    }).catch((e) => {
      console.error(e);
      if (onError) onError(e);
    });
  };
  return loader3;
}
var mo = /* @__PURE__ */ new WeakMap();
function meshopt(loader3) {
  return mo.get(loader3) || (mo.set(loader3, import("three/examples/jsm/libs/meshopt_decoder.module.js").then((m) => m.MeshoptDecoder.ready.then(() => loader3.setMeshoptDecoder(m.MeshoptDecoder)))), mo.get(loader3));
}

// src/engine.js
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import * as SkeletonUtils from "three/examples/jsm/utils/SkeletonUtils.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
var isPhone = matchMedia("(pointer:coarse)").matches;
var renderer = new THREE.WebGLRenderer({ antialias: !isPhone, powerPreference: "high-performance" });
var PR = Math.min(devicePixelRatio || 1, isPhone ? 1.5 : 1.75);
renderer.setPixelRatio(PR);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.getElementById("view").appendChild(renderer.domElement);
var pmrem = new THREE.PMREMGenerator(renderer);
var envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
var seed = 7;
var rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
function canvas(n, draw2, h) {
  const c = document.createElement("canvas");
  c.width = n;
  c.height = h || n;
  draw2(c.getContext("2d"), n, h || n);
  return c;
}
function tex(c, srgb = true, rx = 1, ry = rx) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.anisotropy = 4;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function speckle(g, n, amt, count) {
  for (let i = 0; i < count; i++) {
    const v = (rnd() - 0.5) * amt;
    g.fillStyle = v > 0 ? `rgba(255,255,255,${v})` : `rgba(0,0,0,${-v})`;
    g.fillRect(rnd() * n, rnd() * n, 1 + rnd() * 2, 1 + rnd() * 2);
  }
}
function normalFrom(hc, strength = 3) {
  const n = hc.width, g = hc.getContext("2d"), d = g.getImageData(0, 0, n, n).data, out = g.createImageData(n, n), o = out.data;
  const H2 = (x, y) => d[((y + n) % n * n + (x + n) % n) * 4] / 255;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const dx = (H2(x + 1, y) - H2(x - 1, y)) * strength, dy = (H2(x, y + 1) - H2(x, y - 1)) * strength, l = Math.hypot(dx, dy, 1), i = (y * n + x) * 4;
    o[i] = (-dx / l * 0.5 + 0.5) * 255;
    o[i + 1] = (dy / l * 0.5 + 0.5) * 255;
    o[i + 2] = (1 / l * 0.5 + 0.5) * 255;
    o[i + 3] = 255;
  }
  return canvas(n, (gg) => gg.putImageData(out, 0, 0));
}
function brick(colFn, mortar = "#4a403a", rows = 8) {
  const N = 256, bw = 64;
  const col = canvas(N, (g) => {
    g.fillStyle = mortar;
    g.fillRect(0, 0, N, N);
    for (let r = 0; r < rows; r++) for (let c = -1; c < 5; c++) {
      const x = c * bw + r % 2 * bw / 2, y = r * N / rows;
      g.fillStyle = colFn();
      g.fillRect(x + 3, y + 3, bw - 6, N / rows - 6);
    }
    speckle(g, N, 0.25, 4e3);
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
  });
  return { map: tex(col), normalMap: tex(normalFrom(hgt, 4), false), roughness: 0.9 };
}
var STD = (o) => new THREE.MeshStandardMaterial(Object.assign({ envMap: envTex, envMapIntensity: 0.15 }, o));
var GLOW = (c, k = 2) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), toneMapped: false });
function box(w, h, d, mat, x = 0, y = 0, z = 0, parent) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  if (parent) parent.add(m);
  return m;
}
function cyl(rt, rb, h, mat, x = 0, y = 0, z = 0, parent, seg = 16) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  if (parent) parent.add(m);
  return m;
}
function sign(text, col, w, h, font = "bold 54px Arial", bg = null) {
  const c = canvas(512, (g) => {
    if (bg) {
      g.fillStyle = bg;
      g.fillRect(0, 0, 512, 96);
    }
    g.font = font;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.shadowColor = col;
    g.shadowBlur = 18;
    g.fillStyle = col;
    g.fillText(text, 256, 50);
    g.shadowBlur = 0;
    g.fillStyle = "#fff";
    g.globalAlpha = bg ? 0 : 0.6;
    g.fillText(text, 256, 50);
  }, 96);
  const t = tex(c);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false, depthWrite: false }));
  return m;
}
var canGeo = new THREE.CylinderGeometry(0.033, 0.033, 0.12, 14);
function can(body = "#c81a1a", label = "#f0f0f0") {
  const t = tex(canvas(64, (g) => {
    g.fillStyle = body;
    g.fillRect(0, 0, 64, 64);
    g.fillStyle = label;
    g.fillRect(0, 22, 64, 18);
    g.fillStyle = body;
    g.fillRect(10, 27, 44, 8);
    g.fillStyle = "#ddd";
    g.fillRect(0, 0, 64, 4);
    g.fillRect(0, 60, 64, 4);
  }));
  const m = new THREE.Mesh(canGeo, STD({ map: t, metalness: 0.7, roughness: 0.3, envMapIntensity: 0.8 }));
  m.castShadow = true;
  return m;
}
var CANS = [["#c81a1a", "#f4f0e0"], ["#f0d020", "#1a1a1a"], ["#1a3a9a", "#f0f0f0"], ["#2a8a3a", "#f0e0a0"], ["#e0e0e0", "#c81a1a"]];
function midnightMass() {
  const g = new THREE.Group();
  const t = tex(canvas(128, (c) => {
    c.fillStyle = "#0a0a0e";
    c.fillRect(0, 0, 128, 128);
    c.fillStyle = "#c8c8d0";
    c.fillRect(0, 0, 128, 6);
    c.fillRect(0, 122, 128, 6);
    c.fillStyle = "#ffd23f";
    c.font = "bold 15px Georgia";
    c.textAlign = "center";
    c.fillText("MIDNIGHT", 64, 52);
    c.fillText("MASS", 64, 72);
    c.fillStyle = "#c8c8d0";
    c.font = "10px Georgia";
    c.fillText("STOUT", 64, 92);
    c.font = "bold 9px Arial";
    c.fillText("8.8% FLUX", 64, 110);
  }));
  const body = new THREE.Mesh(canGeo, STD({ map: t, metalness: 0.6, roughness: 0.25, envMapIntensity: 1 }));
  g.add(body);
  const sh = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 0.022 : 0.05;
    i ? sh.lineTo(Math.cos(a) * r, Math.sin(a) * r) : sh.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  const star = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.01, bevelEnabled: false }), GLOW("#ffd23f", 2.5));
  star.position.y = 0.12;
  g.add(star);
  g.star = star;
  return g;
}
var loader = patchLoader(new GLTFLoader());
var srcCache = {};
var FILES = { adam: "models/Adam.glb", adz: "models/Adz.glb", nathan: "models/Nathan.glb", gareth: "models/Gareth.glb", adam_goth: "models/AdamGoth.glb", adz_goth: "models/AdzGoth.glb", nathan_goth: "models/NathanGoth.glb" };
function loadSrc(who2) {
  return srcCache[who2] || (srcCache[who2] = new Promise((res, rej) => loader.load(FILES[who2], res, void 0, rej)));
}
async function henshaw(who2, height = 1.75) {
  const src = await loadSrc(who2);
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
      }
    });
    return bb;
  };
  const mixer = new THREE.AnimationMixer(m);
  const A = src.animations, clip = A.find((a) => /^walk/i.test(a.name)) || A.find((a) => /run/i.test(a.name)) || A[0];
  let act = null;
  const jumpClip = A.find((a) => /jump/i.test(a.name));
  if (clip) {
    act = mixer.clipAction(clip);
    act.play();
    mixer.setTime(0.12);
  }
  const b1 = skinBox();
  m.scale.multiplyScalar(height / (b1.max.y - b1.min.y));
  const b2 = skinBox();
  m.position.y -= b2.min.y;
  m.position.x -= (b2.min.x + b2.max.x) / 2;
  m.position.z -= (b2.min.z + b2.max.z) / 2;
  m.traverse((n) => {
    if (n.isMesh) {
      n.castShadow = true;
      n.frustumCulled = false;
      if (n.material) {
        n.material.envMap = envTex;
        n.material.envMapIntensity = 0.3;
        if (who2 === "gareth") {
          n.material = n.material.clone();
          n.material.roughnessMap = null;
          n.material.roughness = 0.88;
          n.material.metalness = 0;
          n.material.envMapIntensity = 0.12;
          n.material.needsUpdate = true;
        }
      }
    }
  });
  const holder = new THREE.Group();
  holder.add(m);
  holder.userData = { mixer, act, model: m, real: /_goth$/.test(who2), jumpAct: jumpClip ? mixer.clipAction(jumpClip) : null };
  holder.refresh = () => {
    if (mixer) mixer.update(0);
  };
  holder.step = (dt, speed) => {
    if (!act) return;
    if (speed > 0.05) {
      act.timeScale = Math.min(3, speed * 0.75);
      mixer.update(dt);
    } else {
      act.timeScale = 0;
    }
  };
  return holder;
}
var clock = new THREE.Clock();
var composer;
var bloomPass;
var renderPass;
var W = 1;
var H = 1;
function makeComposer(scene2, camera2, strength = 0.5, radius = 0.4, threshold = 0.85) {
  composer = new EffectComposer(renderer);
  renderPass = new RenderPass(scene2, camera2);
  composer.addPass(renderPass);
  bloomPass = new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), strength, radius, threshold);
  composer.addPass(bloomPass);
  composer.addPass(new OutputPass());
  composer.setSize(W, H);
}
function resize(camera2) {
  W = innerWidth;
  H = innerHeight;
  renderer.setSize(W, H);
  if (composer) composer.setSize(W, H);
  if (camera2) {
    camera2.aspect = W / H;
    if (!camera2.userData.ownFov) camera2.fov = W / H < 0.8 ? 70 : 55;
    camera2.updateProjectionMatrix();
  }
}
var slowFrames = 0;
var quality = 2;
function draw(scene2, camera2, dt) {
  if (window.__camHook) window.__camHook(camera2);
  const f0 = camera2.fov, wide = camera2.isPerspectiveCamera;
  if (wide) {
    camera2.fov = Math.min(95, f0 * 1.12);
    camera2.updateProjectionMatrix();
  }
  if (composer && quality > 0) composer.render();
  else renderer.render(scene2, camera2);
  if (wide) {
    camera2.fov = f0;
    camera2.updateProjectionMatrix();
  }
  if (dt > 0.04) slowFrames++;
  else slowFrames = Math.max(0, slowFrames - 0.5);
  if (slowFrames > 60) {
    slowFrames = 0;
    if (quality === 2) {
      renderer.shadowMap.enabled = false;
      scene2.traverse((o) => {
        if (o.material) o.material.needsUpdate = true;
      });
      quality = 1;
    } else if (quality === 1) {
      PR = Math.max(0.75, PR * 0.75);
      renderer.setPixelRatio(PR);
      resize(camera2);
      if (PR <= 0.8) quality = 0;
    }
  }
}
var input = { x: 0, y: 0, a: false, b: false, aHit: false, bHit: false, left: false, right: false, up: false, down: false, swipe: null };
var keys = {};
addEventListener("keydown", (e) => {
  if (e.repeat) return;
  if (pause.on) {
    if (e.code === "Space" || e.code === "Enter" || e.code === "KeyE") {
      e.preventDefault();
      closeHold();
    }
    return;
  }
  keys[e.code] = true;
  if (e.code === "Space" || e.code === "KeyE" || e.code === "Enter") input.aHit = true;
  if (e.code === "ShiftLeft" || e.code === "KeyQ") input.bHit = true;
  if (e.code === "ArrowLeft" || e.code === "KeyA") input.swipe = "left";
  if (e.code === "ArrowRight" || e.code === "KeyD") input.swipe = "right";
  if (e.code === "ArrowUp" || e.code === "KeyW") input.swipe = "up";
  if (e.code === "ArrowDown" || e.code === "KeyS") input.swipe = "down";
  if (e.code.startsWith("Arrow") || e.code === "Space") e.preventDefault();
});
addEventListener("keyup", (e) => {
  keys[e.code] = false;
});
var joy = document.getElementById("joy");
var knob = document.getElementById("knob");
var joyId = null;
var jx = 0;
var jy = 0;
var jcx = 0;
var jcy = 0;
if (joy) {
  joy.addEventListener("pointerdown", (e) => {
    joyId = e.pointerId;
    joy.setPointerCapture(e.pointerId);
    const r = joy.getBoundingClientRect();
    jcx = r.left + r.width / 2;
    jcy = r.top + r.height / 2;
    moveJoy(e);
  });
  joy.addEventListener("pointermove", (e) => {
    if (e.pointerId === joyId) moveJoy(e);
  });
  const end = (e) => {
    if (e.pointerId !== joyId) return;
    joyId = null;
    jx = jy = 0;
    knob.style.transform = "";
  };
  joy.addEventListener("pointerup", end);
  joy.addEventListener("pointercancel", end);
}
function moveJoy(e) {
  let dx = (e.clientX - jcx) / 42, dy = (e.clientY - jcy) / 42;
  const l = Math.hypot(dx, dy);
  if (l > 1) {
    dx /= l;
    dy /= l;
  }
  jx = dx;
  jy = dy;
  knob.style.transform = `translate(${dx * 32}px,${dy * 32}px)`;
}
for (const id of ["btnA", "btnB"]) {
  const el = document.getElementById(id);
  if (!el) continue;
  const k = id === "btnA" ? "a" : "b";
  el.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    if (pause.on) {
      closeHold();
      return;
    }
    input[k] = true;
    input[k + "Hit"] = true;
    el.classList.add("on");
  });
  const up = () => {
    input[k] = false;
    el.classList.remove("on");
  };
  el.addEventListener("pointerup", up);
  el.addEventListener("pointercancel", up);
  el.addEventListener("pointerleave", up);
}
var sw = null;
document.getElementById("view").addEventListener("pointerdown", (e) => {
  sw = { x: e.clientX, y: e.clientY, t: performance.now() };
});
document.getElementById("view").addEventListener("pointerup", (e) => {
  if (!sw) return;
  const dx = e.clientX - sw.x, dy = e.clientY - sw.y;
  if (Math.max(Math.abs(dx), Math.abs(dy)) > 30) input.swipe = Math.abs(dx) > Math.abs(dy) ? dx > 0 ? "right" : "left" : dy > 0 ? "down" : "up";
  else input.tap = true;
  sw = null;
});
function pollInput() {
  let x = jx, y = jy;
  if (keys.ArrowLeft || keys.KeyA) x = -1;
  if (keys.ArrowRight || keys.KeyD) x = 1;
  if (keys.ArrowUp || keys.KeyW) y = -1;
  if (keys.ArrowDown || keys.KeyS) y = 1;
  const slow = keys.ShiftLeft || keys.ShiftRight;
  if (slow && (x || y)) {
    const l = Math.hypot(x, y);
    x *= 0.4 / l;
    y *= 0.4 / l;
  }
  input.x = x;
  input.y = y;
  input.a = input.a || !!(keys.Space || keys.KeyE);
  input.keyA = !!(keys.Space || keys.KeyE || keys.Enter);
}
function clearHits() {
  input.aHit = input.bHit = false;
  input.swipe = null;
  input.tap = false;
}
var $ = (id) => document.getElementById(id);
function clearHolds() {
  clearSubs();
  bannerQ.length = 0;
  bannerOn = false;
  mission.text = mission.tip = "";
  if ($("msg")) $("msg").classList.remove("show", "banner");
  holdQ.length = 0;
  if (pause.on) {
    $("msg").classList.remove("show", "hold");
    pause.on = false;
  }
}
function hud(html) {
  $("hud").innerHTML = html;
}
var msgTimer = 0;
var pause = { on: false };
var holdQ = [];
var heldBefore = /* @__PURE__ */ new Set();
function showHold() {
  const text = holdQ.shift();
  if (text === void 0) {
    pause.on = false;
    return;
  }
  pause.on = true;
  const m = $("msg");
  clearTimeout(msgTimer);
  const k = matchMedia("(pointer: coarse)").matches ? "TAP OK" : "SPACE";
  m.innerHTML = "";
  const t = document.createElement("div");
  t.textContent = text;
  m.appendChild(t);
  const ok = document.createElement("button");
  ok.className = "okBtn";
  ok.textContent = "OK \u25B6\uFE0E";
  ok.title = k;
  ok.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    e.stopPropagation();
    closeHold();
  });
  m.appendChild(ok);
  m.classList.add("show", "hold");
}
function closeHold() {
  if (subBlock) return;
  const m = $("msg");
  m.classList.remove("show", "hold");
  for (const k in keys) keys[k] = false;
  input.aHit = input.bHit = false;
  if (holdQ.length) setTimeout(showHold, 120);
  else setTimeout(() => {
    if (!holdQ.length) pause.on = false;
  }, 0);
}
var subQ = [];
var subBlock = 0;
var subT = 0;
var SUBCOL = { ADAM: "#ffd23f", ADZ: "#7fe3ff", NATHAN: "#c9a2ff", GARETH: "#ff9a8a" };
function subDur(line) {
  const w = line.split(/\s+/).length;
  return Math.min(6.5, Math.max(2.2, 1.3 + w * 0.36));
}
function subNext() {
  const el = $("sub");
  clearTimeout(subT);
  const it = subQ.shift();
  if (!it) {
    el.classList.remove("show");
    subNow = "";
    return;
  }
  const base = it.who.split(" ")[0];
  el.innerHTML = "";
  const n = document.createElement("b");
  n.textContent = it.who;
  n.style.color = SUBCOL[base] || "#ffd23f";
  const t = document.createElement("span");
  t.textContent = it.line;
  el.appendChild(n);
  el.appendChild(t);
  el.classList.add("show");
  subNow = it.line;
  subT = setTimeout(() => {
    if (it.end) it.end();
    subNext();
  }, it.secs * 1e3);
}
var unq = (l) => l.replace(/^\u201c([\s\S]*)\u201d$/, "$1");
var subNow = "";
var subSeen = /* @__PURE__ */ new Map();
function subtitle(who2, line, secs) {
  line = unq(line);
  if (line === subNow || subQ.some((q2) => q2.line === line) || performance.now() - (subSeen.get(line) || -1e9) < 15e3) return;
  subSeen.set(line, performance.now());
  subQ.push({ who: who2, line, secs: secs || subDur(line) });
  if (subQ.length === 1 && !$("sub").classList.contains("show")) subNext();
}
function talk(lines, done) {
  subBlock++;
  pause.on = true;
  for (const k in keys) keys[k] = false;
  input.aHit = input.bHit = false;
  subQ.length = 0;
  clearTimeout(subT);
  $("sub").classList.remove("show");
  lines.forEach(([who2, line], i) => subQ.push({ who: who2, line: unq(line), secs: subDur(line), end: i === lines.length - 1 ? () => {
    subBlock = Math.max(0, subBlock - 1);
    if (!subBlock) {
      if (holdQ.length) showHold();
      else pause.on = false;
    }
    done && done();
  } : null }));
  subNext();
}
function clearSubs() {
  subQ.length = 0;
  clearTimeout(subT);
  const el = $("sub");
  if (el) el.classList.remove("show");
  if (subBlock) {
    subBlock = 0;
    pause.on = false;
  }
}
var SPOKEN = /^([A-Z][A-Z]+(?: \([^)]*\))?):\s*(\u201c.*)$/s;
var mission = { text: "", tip: "" };
var bannerQ = [];
var bannerOn = false;
function nextBanner() {
  const m = $("msg");
  const text = bannerQ.shift();
  if (text === void 0) {
    bannerOn = false;
    m.classList.remove("show", "banner");
    return;
  }
  bannerOn = true;
  clearTimeout(msgTimer);
  m.textContent = text;
  m.classList.add("show", "banner");
  const w = text.split(/\s+/).length;
  msgTimer = setTimeout(() => {
    m.classList.remove("show");
    setTimeout(nextBanner, 300);
  }, Math.min(8, Math.max(3, 1.2 + w * 0.32)) * 1e3);
}
function say(text, secs = 3) {
  const sm = text && SPOKEN.exec(text);
  if (sm) {
    subtitle(sm[1], sm[2].replace(/^\u201c([\s\S]*)\u201d$/, "$1"));
    return;
  }
  if (pause.on && subBlock) return;
  if (text && text.length > 75 && secs >= 3) {
    if (heldBefore.has(text)) return;
    heldBefore.add(text);
    setTimeout(() => heldBefore.delete(text), 15e3);
    mission.text = text;
    bannerQ.push(text);
    if (!bannerOn) nextBanner();
    return;
  }
  if (bannerOn) return;
  if (pause.on) return;
  const m = $("msg");
  m.textContent = text;
  m.classList.add("show");
  clearTimeout(msgTimer);
  msgTimer = setTimeout(() => m.classList.remove("show"), secs * 1e3);
}
function card(title, body, buttons) {
  const c = $("card");
  c.innerHTML = `<h2>${title}</h2><p>${body}</p><div class="btns"></div>`;
  const b = c.querySelector(".btns");
  for (const [label, fn, cls] of buttons) {
    const el = document.createElement("button");
    el.textContent = label;
    if (cls) el.className = cls;
    el.onclick = () => {
      c.classList.remove("show");
      fn();
    };
    b.appendChild(el);
  }
  c.classList.add("show");
}
function hideCard() {
  $("card").classList.remove("show");
}
function controls(mode) {
  document.body.dataset.controls = mode;
}
var ac = null;
function audio() {
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
  } catch (e) {
    return null;
  }
  return ac;
}
function sfx(kind) {
  if (!audio()) return;
  if (window.__duck) window.__duck();
  const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime;
  o.connect(g);
  g.connect(ac.destination);
  const S = { pick: [660, 990, 0.12, "square"], bad: [200, 90, 0.3, "sawtooth"], win: [523, 1046, 0.5, "triangle"], jump: [300, 600, 0.12, "square"], tick: [1200, 1200, 0.03, "square"], beep: [880, 880, 0.08, "sine"] }[kind] || [440, 440, 0.1, "sine"];
  o.type = S[3];
  o.frequency.setValueAtTime(S[0], t);
  o.frequency.exponentialRampToValueAtTime(S[1], t + S[2]);
  g.gain.setValueAtTime(0.08, t);
  g.gain.exponentialRampToValueAtTime(1e-3, t + S[2]);
  o.start(t);
  o.stop(t + S[2] + 0.02);
}
function snow(scene2, area = 30, count = 1500) {
  const p = [];
  for (let i = 0; i < count; i++) p.push((Math.random() - 0.5) * area, Math.random() * 12, (Math.random() - 0.5) * area);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
  const pts = new THREE.Points(g, new THREE.PointsMaterial({ color: "#ffffff", size: 0.05, transparent: true, opacity: 0.8, depthWrite: false }));
  scene2.add(pts);
  pts.tick = (dt, cx = 0, cz = 0) => {
    const a = g.attributes.position.array;
    for (let i = 0; i < a.length; i += 3) {
      a[i + 1] -= dt * 0.8;
      a[i] += Math.sin(a[i + 1] + i) * dt * 0.2;
      if (a[i + 1] < 0) a[i + 1] = 12;
    }
    g.attributes.position.needsUpdate = true;
    pts.position.set(cx, 0, cz);
  };
  return pts;
}
function fairyLights(points, cols = ["#ff3040", "#30ff60", "#ffd040", "#40a0ff", "#ff60ff"]) {
  const g = new THREE.Group();
  const bulbs = [];
  points.forEach((p, i) => {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 5), GLOW(cols[i % cols.length], 2.5));
    b.position.copy(p);
    g.add(b);
    bulbs.push(b);
  });
  g.bulbs = bulbs;
  return g;
}
var DIFFS = {
  easy: { label: "EASY", noise: 1, need: 10, roofStart: 23 * 3600 + 57 * 60 + 30, plugEarly: 0.6, plugLate: 0.9, hints: true, lives: 0, eggLives: 0, blurb: "A proper night out. Time to look around, and a tip if you get stuck." },
  medium: { label: "MEDIUM", noise: 1.35, need: 12, roofStart: 23 * 3600 + 57 * 60 + 38, plugEarly: 0.45, plugLate: 0.7, hints: false, lives: 3, eggLives: 3, blurb: "Less time, a lighter sleeper and more goth gear to grab." },
  hard: { label: "HARD", noise: 1.7, need: 14, roofStart: 23 * 3600 + 57 * 60 + 44, plugEarly: 0.3, plugLate: 0.5, hints: false, lives: 3, eggLives: 2, blurb: "Tight timing, fewer wrong answers, and slip off the bus and you\u2019re done." }
};
function diffName() {
  const d = localStorage.getItem("henshaws_diff");
  return DIFFS[d] ? d : "medium";
}
function setDiff(d) {
  localStorage.setItem("henshaws_diff", d);
}
var D = () => DIFFS[diffName()];
var hintNow = "";
var hintSince = 0;
function hint(text) {
  if (text === hintNow) {
    if (text && D().hints && performance.now() - hintSince > 35e3 && !bannerOn && !pause.on) {
      hintSince = performance.now();
      const m = $("msg");
      clearTimeout(msgTimer);
      m.textContent = "\u2192 " + text;
      m.classList.add("show");
      msgTimer = setTimeout(() => m.classList.remove("show"), 5e3);
    }
    return;
  }
  hintNow = text;
  mission.tip = text;
  hintSince = performance.now();
}

// src/street.js
import { GLTFLoader as GLTFLoader2 } from "three/examples/jsm/loaders/GLTFLoader.js";
var loader2 = patchLoader(new GLTFLoader2());
var cache = {};
var load = (f) => cache[f] || (cache[f] = new Promise((res, rej) => loader2.load(f, res, void 0, rej)));
var nameOf = (o) => {
  let n = o.name, p = o.parent;
  while (!n && p) {
    n = p.name;
    p = p.parent;
  }
  return n || "";
};
async function loadHenshawStreet(scene2, o = {}) {
  const [houseG, streetG] = await Promise.all([load("models/henshaw39_v007_web.glb"), load("models/henshaw_street_web.glb")]);
  const house = houseG.scene.clone(true), street = streetG.scene.clone(true);
  street.traverse((n) => {
    if (n.name === "no39") n.visible = false;
  });
  const root = o.parent || scene2;
  root.add(street);
  if (o.house !== false) root.add(house);
  root.updateMatrixWorld(true);
  const lit = o.lights !== false;
  if (lit) scene2.add(new THREE.HemisphereLight("#8a94c8", "#2a2028", 0.7));
  const moon = new THREE.DirectionalLight("#b0c0ff", 0.9);
  moon.position.set(8, 22, 16);
  moon.castShadow = true;
  moon.shadow.mapSize.set(2048, 2048);
  Object.assign(moon.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, far: 70 });
  moon.target.position.set(o.focusX || -2, 0, -4);
  if (lit) scene2.add(moon, moon.target);
  const lamps = [];
  for (let x = -40; x <= 50; x += 15) {
    const g = new THREE.Group();
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 4.6, 8), new THREE.MeshStandardMaterial({ color: "#222", roughness: 0.6 }));
    pole.position.y = 2.3;
    g.add(pole);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), GLOW("#ffb060", 2.2));
    head.position.set(0, 4.6, -0.3);
    g.add(head);
    g.position.set(x, -0.1, 2);
    root.add(g);
    lamps.push(g);
    if (lit && Math.abs(x - (o.focusX || 0)) < 25) {
      const l = new THREE.PointLight("#ffb060", 22, 16, 1.5);
      l.position.set(x, 4.4, 1.6);
      scene2.add(l);
    }
  }
  const info = [];
  const collect = (root2, tag) => {
    root2.updateMatrixWorld(true);
    root2.traverse((m) => {
      if (!m.isMesh) return;
      m.receiveShadow = true;
      if (tag === "house") m.castShadow = true;
      if (m.material) m.material.envMapIntensity = 0.2;
      const b = new THREE.Box3().setFromObject(m);
      info.push({ m, b, name: nameOf(m), tag });
    });
  };
  if (o.house !== false) collect(house, "house");
  collect(street, "street");
  const houseInfo = info.filter((i) => i.tag === "house");
  const front = houseInfo.filter((i) => /^front_|plaster_front|Curtain_W|front_door_fan|transom/i.test(i.name) || /_frame$|_glass$/i.test(i.name) && i.b.max.z > -0.95);
  const door = houseInfo.find((i) => /front_door_green/.test(i.name));
  const solids = houseInfo.filter((i) => !/slab|carpet|vinyl|floor|ceiling|Curtain|curtain|mat_|Bath_mat|Clothes|Jeans|paving|garden_ground|skirting|stairs|light_switch|handle|vent|Poster|Tiles_over|blind|Card_sheets|front_door_green|fanlight|transom|Lampshade|bulb|Remote|Mouse|Keyboard|Graphics|Phone|Book_on|Clock|Mug|Kettle/i.test(i.name) && i.b.max.y - i.b.min.y > 0.25).map((i) => i.m);
  const walkables = houseInfo.filter((i) => /slab|carpet|vinyl|floor|stairs|paving|garden_ground/i.test(i.name)).map((i) => i.m);
  const streetFloor = info.filter((i) => i.tag === "street" && /Sidewalks|Roads|Ground|Landcover/.test(i.name)).map((i) => i.m);
  const flat = new THREE.Mesh(new THREE.PlaneGeometry(120, 40), new THREE.MeshBasicMaterial({ visible: false }));
  flat.rotation.x = -Math.PI / 2;
  flat.position.set(0, -0.1, 12);
  scene2.add(flat);
  walkables.push(flat, ...streetFloor);
  for (const i of info) if (i.tag === "street" && /^AB_house|^row_|terrace/i.test(i.name) && i.b.max.y > 5 && Math.abs((i.b.min.x + i.b.max.x) / 2) < 40) {
    const s = new THREE.Vector3(), c = new THREE.Vector3();
    i.b.getSize(s);
    i.b.getCenter(c);
    const w = new THREE.Mesh(new THREE.BoxGeometry(s.x, s.y, s.z), new THREE.MeshBasicMaterial({ visible: false }));
    w.position.copy(c);
    scene2.add(w);
    solids.push(w);
  }
  return { house, street, info, houseInfo, front, door, solids, walkables, lamps, moon };
}

// src/cine.js
var manifest = null;
var ready = fetch("clips/manifest.json", { cache: "no-cache" }).then((r) => r.ok ? r.json() : { clips: [] }).catch(() => ({ clips: [] })).then((m) => {
  manifest = m;
  return m;
});
var cineReady = ready;
function hasClip(name) {
  return !!(manifest && manifest.clips && manifest.clips.includes(name));
}
function filmFile() {
  const f = manifest && manifest.film;
  return !f ? null : Array.isArray(f) ? f : [f];
}
async function playClips(names, opts = {}) {
  await ready;
  const list = names.filter((n) => n.endsWith(".mp4") || hasClip(n));
  for (const n of list) {
    const v = manifest && manifest.v ? "?v=" + manifest.v : "";
    const ok = await playOne((n.endsWith(".mp4") ? "clips/" + n : "clips/" + n + ".mp4") + v, opts);
    if (ok === "stop") break;
  }
}
async function playFilm(parts) {
  await ready;
  const v = manifest && manifest.v ? "?v=" + manifest.v : "";
  return playOne(parts.map((p) => "clips/" + p + v), { film: true });
}
function playOne(src, opts) {
  return new Promise((res) => {
    const wrap = document.createElement("div");
    wrap.style.cssText = "position:fixed;left:0;top:0;width:100%;height:100%;z-index:60;background:#000;overflow:hidden";
    const vv = window.visualViewport;
    const fit = () => {
      if (!vv) return;
      wrap.style.left = vv.offsetLeft + "px";
      wrap.style.top = vv.offsetTop + "px";
      wrap.style.width = vv.width + "px";
      wrap.style.height = vv.height + "px";
    };
    fit();
    if (vv) {
      vv.addEventListener("resize", fit);
      vv.addEventListener("scroll", fit);
    }
    addEventListener("orientationchange", fit);
    const list = Array.isArray(src) ? src.slice() : [src];
    const v = window.__cineV || (window.__cineV = document.createElement("video"));
    v.muted = false;
    v.controls = false;
    v.src = list.shift();
    v.playsInline = true;
    v.setAttribute("playsinline", "");
    v.setAttribute("webkit-playsinline", "");
    v.preload = "auto";
    v.style.cssText = "position:absolute;left:0;top:0;width:100%;height:100%;object-fit:contain;background:#000";
    const skip = document.createElement("button");
    skip.textContent = opts.film ? "CLOSE \u2715" : "SKIP \u25B6\uFE0E\u25B6\uFE0E";
    skip.style.cssText = 'position:absolute;right:calc(12px + env(safe-area-inset-right));bottom:calc(14px + env(safe-area-inset-bottom));font:11px "Press Start 2P",monospace;color:#f3e9ff;background:#07060ccc;border:2px solid #ffffff60;border-radius:12px;padding:12px 14px;z-index:2;opacity:.85';
    skip.style.bottom = "auto";
    skip.style.top = "calc(10px + env(safe-area-inset-top))";
    skip.style.padding = "10px 12px";
    const tap = document.createElement("div");
    tap.textContent = "TAP TO PLAY";
    tap.style.cssText = 'position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);font:14px "Press Start 2P",monospace;color:#ffd23f;display:none;cursor:pointer;padding:30px';
    const fsb = document.createElement("button");
    fsb.textContent = "FULL SCREEN";
    fsb.title = "Full screen";
    fsb.style.cssText = skip.style.cssText.replace(/right:[^;]*;/, "left:calc(12px + env(safe-area-inset-left));");
    const canFs = !!(wrap.requestFullscreen || wrap.webkitRequestFullscreen || v.webkitEnterFullscreen);
    fsb.onclick = (e) => {
      e.stopPropagation();
      const d = document;
      if (d.fullscreenElement || d.webkitFullscreenElement) {
        (d.exitFullscreen || d.webkitExitFullscreen).call(d);
        return;
      }
      const rq = wrap.requestFullscreen || wrap.webkitRequestFullscreen;
      const ios = () => {
        if (v.webkitEnterFullscreen) try {
          v.webkitEnterFullscreen();
        } catch (_) {
        }
      };
      if (rq) {
        try {
          const p = rq.call(wrap);
          if (p && p.catch) p.catch(ios);
        } catch (_) {
          ios();
        }
      } else ios();
    };
    const turn = document.createElement("div");
    turn.innerHTML = '<span style="display:inline-block;font-size:22px;margin-bottom:6px;animation:cineTurn 1.6s ease-in-out infinite">\u{1F4F1}</span><br>TURN SIDEWAYS FOR THE CINEMATIC';
    turn.style.cssText = 'position:absolute;left:50%;bottom:calc(16% + env(safe-area-inset-bottom));transform:translateX(-50%);width:max-content;max-width:86vw;text-align:center;font:12px/1.5 "Russo One",sans-serif;letter-spacing:.1em;color:#bff8ff;text-shadow:0 0 6px #00d0ff;pointer-events:none;transition:opacity .4s;z-index:1';
    if (!document.getElementById("cineTurnCss")) {
      const st = document.createElement("style");
      st.id = "cineTurnCss";
      st.textContent = "@keyframes cineTurn{0%,30%{transform:rotate(0)}60%,100%{transform:rotate(-90deg)}}";
      document.head.appendChild(st);
    }
    const upright = () => {
      turn.style.opacity = innerHeight > innerWidth * 1.1 ? "1" : "0";
    };
    upright();
    addEventListener("resize", upright);
    wrap.append(v, turn, tap, skip);
    if (canFs && !(document.fullscreenElement || document.webkitFullscreenElement)) wrap.append(fsb);
    document.body.appendChild(wrap);
    let done = false, outroOn = false;
    const outro = () => {
      if (done || outroOn) return;
      outroOn = true;
      if (opts.film) {
        end("ended");
        return;
      }
      v.pause();
      setTimeout(() => {
        if (done) return;
        v.style.transition = "opacity 1s";
        v.style.opacity = "0";
        setTimeout(() => end("ended"), 1e3);
      }, 2e3);
    };
    const end = (how) => {
      if (done) return;
      done = true;
      removeEventListener("keydown", key);
      removeEventListener("resize", upright);
      if (vv) {
        vv.removeEventListener("resize", fit);
        vv.removeEventListener("scroll", fit);
      }
      removeEventListener("orientationchange", fit);
      const d = document;
      if ((d.fullscreenElement || d.webkitFullscreenElement) === wrap) try {
        (d.exitFullscreen || d.webkitExitFullscreen).call(d);
      } catch (_) {
      }
      v.pause();
      v.onended = v.onerror = null;
      v.onwebkitendfullscreen = null;
      wrap.remove();
      for (const t of [0, 250, 800, 1600]) setTimeout(() => dispatchEvent(new Event("resize")), t);
      res(how);
    };
    const key = (e) => {
      if (e.code === "Escape" || !opts.film && (e.code === "Enter" || e.code === "Space")) {
        e.preventDefault();
        end(opts.film ? "stop" : "skip");
      }
    };
    addEventListener("keydown", key);
    skip.onclick = (e) => {
      e.stopPropagation();
      end(opts.film ? "stop" : "skip");
    };
    v.onended = () => {
      if (list.length) {
        v.src = list.shift();
        v.play().catch(() => {
        });
      } else outro();
    };
    v.onerror = () => end("error");
    const tapPlay = () => {
      v.muted = false;
      tap.textContent = "TAP TO PLAY";
      tap.style.display = "block";
      tap.onclick = () => {
        tap.style.display = "none";
        v.play().catch(() => {
          v.muted = true;
          v.play().catch(() => end("error"));
        });
      };
    };
    v.play().catch(() => {
      v.muted = true;
      v.play().then(() => {
        const snd = document.createElement("button");
        snd.textContent = "\u{1F50A} TAP FOR SOUND";
        snd.style.cssText = 'position:absolute;left:50%;top:calc(12px + env(safe-area-inset-top));transform:translateX(-50%);font:12px "Russo One",sans-serif;letter-spacing:.08em;color:#ffe14a;background:#07060ccc;border:2px solid #ffe14a;border-radius:12px;padding:10px 14px;z-index:3';
        snd.onclick = (e) => {
          e.stopPropagation();
          v.muted = false;
          v.play().catch(() => {
          });
          snd.remove();
        };
        wrap.appendChild(snd);
      }).catch(tapPlay);
    });
    if (opts.film) v.controls = true;
    v.onwebkitendfullscreen = () => {
      if (!done && !opts.film) end("skip");
    };
    v.addEventListener("webkitendfullscreen", () => {
      if (!done && !opts.film) end("skip");
    });
    let lastT = -1, still = 0, lastProg = Date.now();
    const busy = document.createElement("div");
    busy.textContent = "LOADING\u2026";
    busy.style.cssText = 'position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);font:13px "Russo One",sans-serif;letter-spacing:.12em;color:#bff8ff;text-shadow:0 0 6px #00d0ff;display:none;pointer-events:none';
    wrap.appendChild(busy);
    v.addEventListener("progress", () => {
      lastProg = Date.now();
    });
    const watch2 = setInterval(() => {
      if (done) {
        clearInterval(watch2);
        return;
      }
      if (document.hidden || outroOn) return;
      if (v.paused && !v.ended && v.currentTime > 0 && !opts.film && tap.style.display !== "block") v.play().catch(() => {
      });
      if (v.duration && v.currentTime >= v.duration - 0.25 && !list.length) {
        outro();
        return;
      }
      if (tap.style.display === "block") return;
      still = Math.abs(v.currentTime - lastT) < 0.01 ? still + 1 : 0;
      lastT = v.currentTime;
      busy.style.display = still >= 2 && v.readyState < 3 ? "block" : "none";
      if (still >= 30 && Date.now() - lastProg > 15e3) end("error");
    }, 500);
  });
}

// src/l1_wall.js
var VENUES = [
  ["THE DEVONSHIRE ARMS", "Camden", -0.1428, 51.5401],
  ["THE WORLD\u2019S END", "Camden High St", -0.1426, 51.5392],
  ["THE INTREPID FOX", "Wardour St, Soho", -0.1344, 51.5137],
  ["SLIMELIGHT", "Angel", -0.1062, 51.5313],
  ["MEAN FIDDLER", "Charing Cross Rd", -0.13, 51.5157],
  ["ROSE & CROWN", "Walworth", -0.0905, 51.491]
];
var EGG = ["EGG", "200 York Way", -0.1235, 51.5418];
var HOME = [-0.0925, 51.492];
var THAMES = [[-0.185, 51.482], [-0.165, 51.481], [-0.148, 51.484], [-0.132, 51.486], [-0.124, 51.493], [-0.1235, 51.5005], [-0.12, 51.506], [-0.112, 51.5095], [-0.1, 51.5095], [-0.088, 51.5075], [-0.078, 51.5055], [-0.068, 51.503], [-0.055, 51.504]];
var ROADS = [
  // main roads, roughly
  [[-0.175, 51.5225], [-0.15, 51.524], [-0.135, 51.527], [-0.123, 51.53], [-0.105, 51.532], [-0.085, 51.529], [-0.07, 51.525]],
  // Marylebone / Euston / Pentonville / City Rd
  [[-0.16, 51.5135], [-0.141, 51.515], [-0.131, 51.5165], [-0.118, 51.517], [-0.098, 51.5165], [-0.078, 51.515]],
  // Oxford St / High Holborn / Cheapside
  [[-0.1405, 51.554], [-0.1425, 51.54], [-0.1395, 51.534], [-0.136, 51.527]],
  // Camden High St / Hampstead Rd
  [[-0.123, 51.553], [-0.1235, 51.542], [-0.1225, 51.532]],
  // York Way
  [[-0.118, 51.53], [-0.118, 51.517], [-0.117, 51.51], [-0.115, 51.503], [-0.105, 51.495], [-0.1, 51.494]],
  // Gray's Inn / Kingsway / Waterloo / to Elephant
  [[-0.09, 51.508], [-0.093, 51.5], [-0.099, 51.495], [-0.095, 51.487], [-0.093, 51.479]],
  // Borough High St / Walworth Rd
  [[-0.1, 51.495], [-0.085, 51.496], [-0.07, 51.495]],
  // New Kent Rd
  [[-0.106, 51.56], [-0.106, 51.545], [-0.105, 51.532], [-0.1, 51.52]],
  // Upper St / St John St
  [[-0.15, 51.494], [-0.132, 51.492], [-0.118, 51.487], [-0.1, 51.49]],
  // Vauxhall Bridge Rd area / Kennington
  [[-0.134, 51.525], [-0.13, 51.5157], [-0.127, 51.508]]
  // Tottenham Ct Rd / Charing Cross Rd
];
var LON0 = -0.175;
var LON1 = -0.065;
var LAT0 = 51.482;
var LAT1 = 51.556;
function detectiveWall(scene2, nathan, solids) {
  const ray = new THREE.Raycaster(), from = nathan.position.clone().add(new THREE.Vector3(0, 1.4, 0));
  let best = null;
  for (const d of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const dir2 = new THREE.Vector3(d[0], 0, d[1]);
    ray.set(from, dir2);
    ray.far = 3;
    const h = ray.intersectObjects(solids, false)[0];
    if (h && (!best || h.distance < best.h.distance)) best = { h, dir: dir2 };
  }
  const dir = best ? best.dir : new THREE.Vector3(1, 0, 0), at = best ? best.h.point.clone().addScaledVector(dir, -0.04) : from.clone().addScaledVector(dir, 1.2);
  at.y = nathan.position.y + 1.45;
  const side = new THREE.Vector3(-dir.z, 0, dir.x);
  nathan.position.addScaledVector(side, 0.95);
  nathan.position.addScaledVector(dir, -0.35);
  nathan.rotation.y = Math.atan2(dir.x, dir.z) - 0.6;
  const C = document.createElement("canvas");
  C.width = 1024;
  C.height = 704;
  const g = C.getContext("2d");
  const tex2 = new THREE.CanvasTexture(C);
  tex2.colorSpace = THREE.SRGBColorSpace;
  tex2.anisotropy = 4;
  const board = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.17), new THREE.MeshBasicMaterial({ map: tex2, toneMapped: false }));
  board.position.copy(at);
  board.lookAt(at.clone().sub(dir));
  board.scale.setScalar(0.01);
  scene2.add(board);
  const lamp = new THREE.PointLight("#fff0d0", 3, 3);
  lamp.position.copy(at).addScaledVector(dir, -0.8);
  scene2.add(lamp);
  const X = (lon) => 60 + (lon - LON0) / (LON1 - LON0) * 904, Y = (lat) => 70 + (LAT1 - lat) / (LAT1 - LAT0) * 600;
  const line = (pts, col, w) => {
    g.strokeStyle = col;
    g.lineWidth = w;
    g.lineJoin = g.lineCap = "round";
    g.beginPath();
    pts.forEach(([lo, la], i) => i ? g.lineTo(X(lo), Y(la)) : g.moveTo(X(lo), Y(la)));
    g.stroke();
  };
  const pin = (x, y, col = "#d01818") => {
    g.fillStyle = "rgba(0,0,0,0.3)";
    g.beginPath();
    g.arc(x + 3, y + 4, 9, 0, 7);
    g.fill();
    g.fillStyle = col;
    g.beginPath();
    g.arc(x, y, 9, 0, 7);
    g.fill();
    g.fillStyle = "rgba(255,255,255,0.6)";
    g.beginPath();
    g.arc(x - 3, y - 3, 3, 0, 7);
    g.fill();
  };
  const note = (x, y, a, b, rot) => {
    g.save();
    g.translate(x, y);
    g.rotate(rot);
    g.fillStyle = "#fff8d8";
    g.fillRect(-80, -26, 160, 52);
    g.fillStyle = "#222";
    g.font = 'bold 15px "Courier New", monospace';
    g.textAlign = "center";
    g.fillText(a, 0, -4);
    g.font = '13px "Courier New", monospace';
    g.fillText(b, 0, 15);
    g.restore();
  };
  const P = VENUES.map(([a, b, lo, la], i) => ({ a, b, x: X(lo), y: Y(la), nx: X(lo) + (i % 2 ? 110 : -110), ny: Y(la) + (i % 3 - 1) * 46, rot: i % 2 ? 0.05 : -0.06 }));
  const E = { x: X(EGG[2]), y: Y(EGG[3]) };
  function paint(n, crossed, egg, circle) {
    g.fillStyle = "#9a6b3c";
    g.fillRect(0, 0, 1024, 704);
    for (let i = 0; i < 900; i++) {
      g.fillStyle = `rgba(${60 + i * 37 % 60},${40 + i * 13 % 30},20,0.35)`;
      g.fillRect(i * 137 % 1024, i * 91 % 704, 3, 2);
    }
    g.fillStyle = "#f1ead2";
    g.fillRect(40, 50, 944, 640);
    g.strokeStyle = "#c8bb98";
    g.lineWidth = 1;
    for (let x = 60; x < 984; x += 64) {
      g.beginPath();
      g.moveTo(x, 50);
      g.lineTo(x, 690);
      g.stroke();
    }
    for (let y = 70; y < 690; y += 64) {
      g.beginPath();
      g.moveTo(40, y);
      g.lineTo(984, y);
      g.stroke();
    }
    g.fillStyle = "#cfe0c0";
    g.beginPath();
    g.ellipse(X(-0.153), Y(51.528), 52, 34, 0, 0, 7);
    g.fill();
    line(THAMES, "#8fb4d8", 30);
    line(THAMES, "#a8c8e8", 22);
    for (const r of ROADS) {
      line(r, "#c9a860", 9);
      line(r, "#f6e0a0", 5);
    }
    g.fillStyle = "#5a5040";
    g.font = "italic bold 16px Georgia, serif";
    g.textAlign = "center";
    for (const [t2, lo, la] of [["CAMDEN", -0.1455, 51.545], ["KING\u2019S CROSS", -0.1205, 51.534], ["SOHO", -0.1365, 51.5115], ["ISLINGTON", -0.1, 51.541], ["THE CITY", -0.09, 51.515], ["ELEPHANT & CASTLE", -0.1, 51.49], ["RIVER THAMES", -0.105, 51.504], ["WALWORTH", -0.084, 51.486]]) g.fillText(t2, X(lo), Y(la));
    g.fillStyle = "#222";
    g.font = 'bold 22px "Courier New", monospace';
    g.textAlign = "left";
    g.fillText("LONDON \u2014 WHERE IS THE MIDNIGHT MASS?", 60, 40);
    pin(X(HOME[0]), Y(HOME[1]), "#1f5a37");
    note(X(HOME[0]) + 60, Y(HOME[1]) + 48, "39 HENSHAW ST", "HOME (Gareth asleep)", 0.04);
    g.strokeStyle = "#c81010";
    g.lineWidth = 3;
    for (let i = 0; i < n; i++) {
      const p = P[i];
      if (i) {
        const q2 = P[i - 1];
        g.beginPath();
        g.moveTo(q2.x, q2.y);
        g.lineTo(p.x, p.y);
        g.stroke();
      }
      if (egg) {
        g.beginPath();
        g.moveTo(p.x, p.y);
        g.lineTo(E.x, E.y);
        g.stroke();
      }
    }
    for (let i = 0; i < n; i++) {
      const p = P[i];
      note(p.nx, p.ny, p.a, p.b, p.rot);
      g.strokeStyle = "#c81010";
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(p.x, p.y);
      g.lineTo(p.nx, p.ny);
      g.stroke();
      pin(p.x, p.y);
      if (i < crossed) {
        g.save();
        g.translate(p.nx, p.ny);
        g.rotate(p.rot);
        g.strokeStyle = "#c81010";
        g.lineWidth = 6;
        g.beginPath();
        g.moveTo(-70, -20);
        g.lineTo(70, 20);
        g.moveTo(70, -20);
        g.lineTo(-70, 20);
        g.stroke();
        g.fillStyle = "#c81010";
        g.font = 'bold 14px "Courier New", monospace';
        g.textAlign = "center";
        g.fillText("NO CAN", 0, 40);
        g.restore();
      }
    }
    if (egg) {
      pin(E.x, E.y, "#ffd23f");
      note(E.x + 120, E.y - 40, "EGG", "200 York Way. Goth night!", -0.03);
    }
    if (circle > 0) {
      g.strokeStyle = "#d00000";
      g.lineWidth = 9;
      g.beginPath();
      g.ellipse(E.x, E.y, 70 * circle, 56 * circle, 0.2, 0, Math.PI * 2 * Math.min(1, circle));
      g.stroke();
      if (circle >= 1) {
        g.fillStyle = "#d00000";
        g.font = 'bold 30px "Courier New", monospace';
        g.textAlign = "center";
        g.fillText("!!!", E.x - 90, E.y + 70);
      }
    }
    tex2.needsUpdate = true;
  }
  let t = 0, last2 = "";
  const LINES = [
    [0, "ADAM: \u201CNathan, you know everything. Where can I get the final can?\u201D", 3.2],
    [3, "NATHAN: \u201CGive me a second.\u201D", 2.2],
    [9.6, "NATHAN: \u201CEvery line leads to one place. Egg nightclub. We\u2019re gonna have to go to Egg.\u201D", 4],
    [13.4, "ADAM: \u201CYikes. You need goth clothes to get into Egg. I haven\u2019t got any!\u201D", 3.6],
    [16.8, "NATHAN: \u201CNo time to wait. We\u2019ll find some on the way.\u201D", 3.4]
  ];
  return {
    update(dt, camera2, say2) {
      t += dt;
      for (const [at2, s, d] of LINES) if (t >= at2 && last2 !== s && t < at2 + 0.5) {
        last2 = s;
        say2(s, d);
      }
      const k = Math.min(1, Math.max(0, (t - 3) / 0.6));
      board.scale.setScalar(0.01 + k * 0.99);
      const n = Math.max(0, Math.min(VENUES.length, Math.floor((t - 3.8) / 0.7) + 1)), crossed = Math.max(0, Math.min(VENUES.length, Math.floor((t - 4.4) / 0.7) + 1)), egg = t > 8.6, circle = Math.max(0, Math.min(1, (t - 9.2) / 0.8));
      const key = n + ":" + crossed + ":" + egg + ":" + circle.toFixed(2);
      if (k > 0 && key !== this._k) {
        if (n > (this._n || 0)) sfx("tick");
        if (egg && !this._e) sfx("pick");
        this._k = key;
        this._n = n;
        this._e = egg;
        paint(n, crossed, egg, circle);
      }
      const dist = 1.7 - Math.min(0.5, t * 0.03), c = at.clone().addScaledVector(dir, -dist);
      camera2.position.lerp(c, Math.min(1, dt * 3));
      camera2.lookAt(at.x + (egg ? (E.x - 512) / 1024 * 1.7 * 0.4 : 0) * 0, at.y, at.z);
      return t > 20.5;
    }
  };
}

// src/l1_house.js
var FLOOR_Y = [0.2, 3, 5.8, 8.6];
var BATH_START = [-3.2, 3, -5.6];
var BATH_YAW = Math.atan2(2.1, 2.3);
var floorOf = (y) => y < 2.6 ? 0 : y < 5.4 ? 1 : y < 8.2 ? 2 : 3;
var ADZ_Q = [
  ["What\u2019s the pub round the corner?", ["The Rose & Crown", "The Red Lion", "The World\u2019s End"], 0],
  ["How many Stellas before Gareth falls asleep on the sofa?", ["Two", "Six", "Twelve"], 1],
  ["How many days did Hairy Adam work on Charlie and the Chocolate Factory?", ["Two", "Five", "Ten", "Thirty"], 1, "ADZ: \u201CFive. And I wanted to finish early.\u201D"],
  ["Where does the house do its shopping?", ["Waitrose", "Lidl", "Harrods"], 1]
];
var NATHAN_Q = [
  ["Nathan\u2019s band?", ["Alice in Chains", "Westlife", "Coldplay"], 0],
  ["Whose videos does the house watch with a few beers?", ["Smashing Pumpkins", "S Club 7", "Steps"], 0],
  ["Finish Adam\u2019s line: \u201CI shouldn\u2019t pay for bread, I don\u2019t eat bread\u2026\u201D", ["\u2026I\u2019m on a diet.", "\u2026I only eat toast.", "\u2026bread is for ducks."], 1],
  ["What colour is no. 39\u2019s front door?", ["Blue", "Green", "Red"], 1]
];
function slumpGareth(g) {
  const model = g.userData.model;
  if (!model) return;
  g.parent.updateMatrixWorld(true);
  g.updateMatrixWorld(true);
  const bone = (n) => model.getObjectByName(n), wp = (o) => o.getWorldPosition(new THREE.Vector3());
  const head = bone("Head"), hips = bone("Hips");
  if (!head || !hips) return;
  const axis = wp(head).sub(wp(hips)).setY(0).normalize();
  let out = new THREE.Vector3(-axis.z, 0, axis.x);
  const room = new THREE.Vector3(-1.76, 0, -1.8).sub(wp(hips).setY(0));
  if (out.dot(room) < 0) out.negate();
  const down = new THREE.Vector3(0, -1, 0), pwq = new THREE.Quaternion(), pbq = new THREE.Quaternion();
  const aim = (bn, cn, d) => {
    const b = bone(bn), c = bone(cn);
    if (!b || !c) return;
    b.parent.updateMatrixWorld(true);
    b.updateMatrixWorld(true);
    const cur = wp(c).sub(wp(b)).normalize();
    const q2 = new THREE.Quaternion().setFromUnitVectors(cur, d.clone().normalize());
    b.getWorldQuaternion(pbq);
    b.parent.getWorldQuaternion(pwq);
    b.quaternion.copy(pwq.invert().multiply(q2.multiply(pbq)));
    b.updateMatrixWorld(true);
  };
  const side = (n) => wp(bone(n)).sub(wp(hips)).dot(out) > 0;
  const oS = bone("LeftArm") && side("LeftArm") ? "Left" : "Right", iS = oS === "Left" ? "Right" : "Left";
  aim(oS + "Arm", oS + "ForeArm", out.clone().multiplyScalar(0.45).add(down).addScaledVector(axis, 0.15));
  aim(oS + "ForeArm", oS + "Hand", down.clone().addScaledVector(out, 0.1));
  aim(iS + "Arm", iS + "ForeArm", axis.clone().addScaledVector(out, -0.3).addScaledVector(down, 0.2));
  aim(iS + "ForeArm", iS + "Hand", out.clone().addScaledVector(axis, 0.4).addScaledVector(down, 0.15));
  const oL = bone("LeftUpLeg") && side("LeftUpLeg") ? "Left" : "Right", iL = oL === "Left" ? "Right" : "Left";
  aim(oL + "UpLeg", oL + "Leg", out.clone().multiplyScalar(0.7).add(down.clone().multiplyScalar(0.55)).addScaledVector(axis, -0.35));
  aim(oL + "Leg", oL + "Foot", down.clone().addScaledVector(axis, -0.15));
  aim(iL + "UpLeg", iL + "Leg", axis.clone().negate().addScaledVector(out, -0.15));
  aim(iL + "Leg", iL + "Foot", axis.clone().negate().add(new THREE.Vector3(0, 0.6, 0)));
  aim("neck", "Head", axis.clone().addScaledVector(out, 0.35));
  head.rotateZ(0.9);
  head.updateMatrixWorld(true);
  const hand = bone(oS + "Hand");
  if (hand) {
    const c = can("#d8d8e0", "#c8141e");
    const hp = wp(hand).addScaledVector(out, 0.12);
    c.position.copy(g.parent.parent.worldToLocal(new THREE.Vector3(hp.x, 3, hp.z)));
    c.rotation.z = Math.PI / 2;
    c.position.y += 0.035;
    g.parent.parent.add(c);
  }
}
var l1_house_default = { async start(ctx0) {
  const ctx = Object.assign({}, ctx0, { who: "adam" });
  controls("joy");
  const scene2 = new THREE.Scene();
  scene2.background = new THREE.Color("#0a0c1c");
  scene2.fog = new THREE.Fog("#0a0c1c", 25, 90);
  const camera2 = new THREE.PerspectiveCamera(55, 1, 0.1, 200);
  camera2.userData.ownFov = true;
  const S = await loadHenshawStreet(scene2, { house: true });
  const { houseInfo: info, front, door, solids, walkables } = S;
  window.__l1S = S;
  window.__l1T = THREE;
  for (const nm of ["F0_kitchen_beam", "F0_kitchen_side_wall_upper"]) {
    const i = info.find((i2) => i2.name === nm);
    if (i) {
      const k = solids.indexOf(i.m);
      if (k >= 0) solids.splice(k, 1);
      i.m.parent && i.m.parent.remove(i.m);
    }
  }
  const stairCeil = info.find((i) => i.name === "ceiling_F0_rooms_guess");
  for (const [x, z0, z1, y0, y1] of [[-0.32, -4.25, -6.15, 0.1, 5.6]]) {
    const w = new THREE.Mesh(new THREE.BoxGeometry(0.06, y1 - y0, Math.abs(z1 - z0)), new THREE.MeshBasicMaterial({ visible: false }));
    w.position.set(x, (y0 + y1) / 2, (z0 + z1) / 2);
    scene2.add(w);
    solids.push(w);
  }
  {
    const rm = STD({ color: "#f2efe6", roughness: 0.5 });
    for (const [y0, y1, za, zb] of [[0.4, 2.2, -3.85, -6.1], [3.2, 5, -3.85, -6.1]]) {
      const len = Math.hypot(zb - za, y1 - y0);
      const r = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.06, len), rm);
      r.position.set(-0.3, (y0 + y1) / 2 + 0.9, (za + zb) / 2);
      r.rotation.x = Math.atan2(y1 - y0, -(zb - za));
      scene2.add(r);
      for (let k = 0; k <= 6; k++) {
        const f = k / 6, py = y0 + (y1 - y0) * f, pz = za + (zb - za) * f;
        const b = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.9, 0.03), rm);
        b.position.set(-0.3, py + 0.45, pz);
        scene2.add(b);
      }
    }
  }
  const roomLights = [[-2, 2.2, -2.5], [-2.2, 2.2, -5.5], [-0.6, 2.1, -8.2], [-1.8, 5, -1.8], [-2.6, 5, -5.2], [-1.8, 7.7, -1.8], [-2.3, 7.7, -5.6], [0, 2.4, -2.5], [0, 5.2, -5]];
  roomLights.forEach(([x, y, z]) => {
    const l = new THREE.PointLight("#ffd8a8", 4, 5, 1.4);
    l.position.set(x, y, z);
    scene2.add(l);
  });
  const sn = snow(scene2, 40, 1500);
  for (const [x, z, w, d] of [[-14, 10, 0.2, 22], [10, 10, 0.2, 22], [-2, 21, 24, 0.2]]) {
    const f = new THREE.Mesh(new THREE.BoxGeometry(w, 4, d), new THREE.MeshBasicMaterial({ visible: false }));
    f.position.set(x, 2, z);
    scene2.add(f);
    solids.push(f);
  }
  const people = {};
  try {
    people.adz = await henshaw(ctx.who === "adz" ? "adam" : "adz", 1.7);
    people.adz.position.set(-0.6, 0.2, -8.3);
    people.adz.rotation.y = Math.PI;
    scene2.add(people.adz);
    people.nathan = await henshaw(ctx.who === "nathan" ? "adam" : "nathan", 1.7);
    people.nathan.position.set(-2.2, 5.8, -4.6);
    people.nathan.rotation.y = -Math.PI / 2;
    scene2.add(people.nathan);
    const g = await henshaw("gareth", 1.7);
    const lie = new THREE.Group();
    lie.add(g);
    g.rotation.set(-Math.PI / 2, Math.PI, 0);
    g.position.y = 0.2;
    lie.position.set(-3.35, 3.42, -2.78);
    lie.rotation.y = -Math.PI / 2;
    scene2.add(lie);
    people.gareth = lie;
    slumpGareth(g);
  } catch (e) {
    console.warn(e);
  }
  const mateName = ctx.who === "adz" ? "ADAM" : "ADZ", mate2 = ctx.who === "nathan" ? "ADAM" : "NATHAN";
  const zzz = sign("Z z z", "#ffffff", 0.5, 0.1, "bold 60px Arial");
  zzz.position.set(-2.7, 4.3, -3);
  scene2.add(zzz);
  const GX = -2.7, GY = 3, GZ = -3;
  const SPOTS = [[-0.1, 0.2, -2.2], [-3.2, 0.9, -3.15], [-2.6, 0.25, -4.4], [-0.1, 1, -7.6], [-2.65, 3.4, -0.55], [0, 3.7, -1.7], [-2.6, 6.45, -1], [-0.2, 5.8, -5.6]];
  const HIGH = [[0.12, 1.75, -6.49], [-3.37, 2.01, -4.03], [0.2, 7.54, -0.9]];
  const cans = [...SPOTS.map((s) => [...s, false]), ...HIGH.map((s) => [...s, true])].map(([x, y, z, high], i) => {
    const c = can(...CANS[i % CANS.length]);
    c.position.set(x, y + 0.06, z);
    scene2.add(c);
    const halo = new THREE.Mesh(new THREE.RingGeometry(0.07, 0.11, 20), GLOW(high ? "#ff5fd2" : "#ffd23f", 1.6));
    halo.rotation.x = -Math.PI / 2;
    halo.position.set(x, y + 0.01, z);
    scene2.add(halo);
    return { c, halo, high, got: false };
  });
  const GOAL = cans.length + 2;
  const me = await henshaw(ctx.who, 1.65);
  scene2.add(me);
  const doorX = door ? (door.b.min.x + door.b.max.x) / 2 : 0, LZ = 1.4;
  const gray = new THREE.Raycaster(new THREE.Vector3(-20, 6, LZ), new THREE.Vector3(0, -1, 0), 0, 12);
  const gh = gray.intersectObjects(walkables, false)[0];
  const gY = gh ? gh.point.y : 0;
  let phase = "street";
  const doorStop = new THREE.Mesh(new THREE.BoxGeometry(1.4, 3, 0.2), new THREE.MeshBasicMaterial({ visible: false }));
  doorStop.position.set(doorX, 1.5, 0.05);
  const ray = new THREE.Raycaster();
  const down = new THREE.Vector3(0, -1, 0);
  let skipCansBtn = null, viewBtn = null, fps = false, objective = "", storyT = 0, bob = 0, camYaw = 0, vel = new THREE.Vector2(), yaw = Math.PI, vy = 0, grounded = true, wantJump = false, landed = false;
  const KA = () => matchMedia("(pointer: coarse)").matches ? "J" : "SPACE";
  const greets = { adz: { r: 3.6, t: -1, yaw: null, rest: {} }, nathan: { r: 2.8, t: -1, yaw: null, rest: {} } };
  const gq = new THREE.Quaternion(), gwq = new THREE.Quaternion(), gbq = new THREE.Quaternion();
  function adzGreet(dt) {
    for (const key in greets) greetMate(key, dt);
  }
  function nathanLine() {
    return nathanSeen <= 1 ? "NATHAN: \u201CHey, boy wonder, how\u2019s it going? Still collecting cans? You know they invented bins, right?\u201D" : GOAL - got <= 3 ? "NATHAN: \u201CBoy wonder! Nearly there. Keep going, the tree\u2019s counting on you.\u201D" : "NATHAN: \u201CBoy wonder! Keep going, the tree\u2019s counting on you.\u201D";
  }
  let nathanSeen = 0, garethT = -99;
  const losRay = new THREE.Raycaster(), losO = new THREE.Vector3(), losT = new THREE.Vector3();
  const sees = (x, y, z) => {
    const p = me.position;
    losO.set(p.x, p.y + 1.3, p.z);
    losT.set(x, y, z).sub(losO);
    const L = losT.length();
    if (L < 0.4) return true;
    losRay.set(losO, losT.normalize());
    losRay.near = 0;
    losRay.far = L - 0.3;
    return losRay.intersectObjects(solids, false).length === 0;
  };
  const onFloorOf = (a) => Math.abs(me.position.y - a.position.y) < 0.5;
  const inNathansRoom = () => {
    const p = me.position, n = people.nathan;
    return !!n && onFloorOf(n) && p.x > -3.96 && p.x < -1.3 && p.z > -6.95 && p.z < -3.55;
  };
  const canHear = (key) => {
    const a = people[key];
    if (!a) return false;
    if (key === "nathan" && !inNathansRoom()) return false;
    return onFloorOf(a) && sees(a.position.x, a.position.y + 1.5, a.position.z);
  };
  function greetMate(key, dt) {
    const a = people[key], G = greets[key];
    if (!a || phase !== "house" || state !== "play") return;
    const model = a.userData.model;
    if (!model) return;
    const p = me.position, dx = p.x - a.position.x, dz = p.z - a.position.z, near = Math.hypot(dx, dz) < G.r && Math.abs(p.y - a.position.y) < 1.2 && canHear(key);
    if (G.yaw === null) G.yaw = a.rotation.y;
    const want = near ? Math.atan2(dx, dz) : G.yaw;
    let d = want - a.rotation.y;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    a.rotation.y += d * Math.min(1, dt * 4);
    if (near && G.t < 0 && key === "adz" && !chats.adz.done && !talking && me.position.distanceTo(a.position) < 2.4) {
      G.t = 0;
      sfx("beep");
      adzChat(chats.adz);
    }
    if (near && G.t < 0) {
      G.t = 0;
      sfx("beep");
      if (key === "nathan") nathanSeen++;
      if (!talking) say(key === "adz" ? `${mateName}: \u201CAlright, dude!\u201D` : nathanLine(), key === "adz" ? 2.2 : 4.5);
    }
    if (!near && G.t >= 3.2) G.t = -1;
    const bone = (n) => model.getObjectByName(n);
    for (const n of ["RightArm", "RightForeArm"]) {
      const b = bone(n);
      if (b && !G.rest[n]) G.rest[n] = b.quaternion.clone();
      if (b) b.quaternion.copy(G.rest[n]);
    }
    if (G.t < 0) return;
    G.t += dt;
    if (G.t > 3.2) return;
    const k = Math.min(1, G.t * 4, (3.2 - G.t) * 3);
    if (k <= 0) return;
    a.updateMatrixWorld(true);
    a.getWorldQuaternion(gq);
    const wp = (o) => o.getWorldPosition(new THREE.Vector3());
    const aim = (bn, cn, dir) => {
      const b = bone(bn), c = bone(cn);
      if (!b || !c) return;
      b.parent.updateMatrixWorld(true);
      b.updateMatrixWorld(true);
      const cur = wp(c).sub(wp(b)).normalize(), tgt = dir.clone().normalize().applyQuaternion(gq);
      const q2 = new THREE.Quaternion().slerp(new THREE.Quaternion().setFromUnitVectors(cur, tgt), k);
      b.getWorldQuaternion(gbq);
      b.parent.getWorldQuaternion(gwq);
      b.quaternion.copy(gwq.invert().multiply(q2.multiply(gbq)));
      b.updateMatrixWorld(true);
    };
    const ra = bone("RightArm"), sx = ra ? Math.sign(a.worldToLocal(wp(ra)).x) || -1 : -1, w = Math.sin(G.t * 11) * 0.45;
    aim("RightArm", "RightForeArm", new THREE.Vector3(sx * 0.75, 0.55, 0.3));
    aim("RightForeArm", "RightHand", new THREE.Vector3(sx * (0.2 + w), 0.95, 0.25));
  }
  function groundAt(x, y, z) {
    ray.set(new THREE.Vector3(x, y + 0.5, z), down);
    ray.far = 3;
    const h = ray.intersectObjects(walkables, false)[0];
    return h ? h.point.y : -Infinity;
  }
  const _n = new THREE.Vector3(), _o = new THREE.Vector3();
  let blockers = [], blockN = -1;
  const SMALL = /Chair|Stool|Plant|lamp|Fan_desk|Bleach|Toilet_brush|Suitcase|Cardboard_boxes|Utensil|Baking|Dish_rack|Bin_/i, small = (o) => {
    const i = info.find((i2) => i2.m === o);
    return !!(i && SMALL.test(i.name));
  };
  const getBlockers = () => {
    if (blockN !== solids.length) {
      blockN = solids.length;
      blockers = solids.filter((o) => !small(o));
    }
    return blockers;
  };
  function blocked(x, y, z, dx, dz, dist) {
    const dir = new THREE.Vector3(dx, 0, dz).normalize();
    ray.far = dist;
    for (const hy of [0.45, 1.2]) for (const side of [0, 0.1, -0.1]) {
      if (side && hy > 1) continue;
      _o.set(x - dir.z * side, y + hy, z + dir.x * side);
      ray.set(_o, dir);
      if (side) ray.far = dist - 0.06;
      else ray.far = dist;
      for (const h of ray.intersectObjects(getBlockers(), false)) {
        if (!h.face) return true;
        _n.copy(h.face.normal).transformDirection(h.object.matrixWorld);
        if (_n.dot(dir) < 0.05) return true;
      }
    }
    return false;
  }
  const unstuckAt = new THREE.Vector3();
  let safeSet = false, stuckT = 0, rescue = 0;
  const anchor = new THREE.Vector3();
  function boxedIn(x, y, z) {
    for (let k = 0; k < 8; k++) {
      const a = k * Math.PI / 4, dx = Math.sin(a), dz = Math.cos(a);
      if (blocked(x, y, z, dx, dz, 0.35)) continue;
      const g = groundAt(x + dx * 0.22, y, z + dz * 0.22);
      if (g > -Infinity && g <= y + 0.42) return false;
    }
    return true;
  }
  function roomy(x, y, z) {
    let n = 0;
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!blocked(x, y, z, a, b, 0.4)) n++;
    return n >= 3;
  }
  function move(dt) {
    const jx2 = input.x, jz = input.y, mag = Math.min(1, Math.hypot(jx2, jz)), cs = Math.cos(camYaw), sn_ = Math.sin(camYaw);
    let ix = jx2 * cs + jz * sn_, iz = -jx2 * sn_ + jz * cs;
    if (fps) {
      if (Math.abs(jx2) > 0.12) yaw -= jx2 * 2.3 * dt * Math.min(1, Math.abs(jx2) + 0.3);
      const f = Math.abs(jz) > 0.12 ? -jz : 0;
      ix = Math.sin(yaw) * f;
      iz = Math.cos(yaw) * f;
    }
    const sp = 2.4;
    vel.x += (ix * sp - vel.x) * Math.min(1, 12 * dt);
    vel.y += (iz * sp - vel.y) * Math.min(1, 12 * dt);
    const p = me.position, speed = vel.length();
    if (!fps && mag > 0.1) {
      const want = Math.atan2(ix, iz);
      let d = want - yaw;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      yaw += d * Math.min(1, 12 * dt);
    }
    me.rotation.y = yaw;
    const tryMove = (ax, az) => {
      if (Math.abs(ax) + Math.abs(az) < 1e-5) return false;
      const nx = p.x + ax, nz = p.z + az;
      if (blocked(p.x, p.y, p.z, ax, az, Math.hypot(ax, az) + 0.1)) return false;
      const g2 = groundAt(nx, p.y, nz);
      if (g2 === -Infinity || g2 > p.y + 0.42) return false;
      p.x = nx;
      p.z = nz;
      return true;
    };
    let movedAny = false;
    for (const [ax, az] of [[vel.x * dt, 0], [0, vel.y * dt]]) movedAny = tryMove(ax, az) || movedAny;
    if (!movedAny && speed > 0.3) {
      const a0 = Math.atan2(vel.x, vel.y), L = speed * dt * 0.8;
      for (const da of [0.5, -0.5, 1, -1, 1.4, -1.4]) if (tryMove(Math.sin(a0 + da) * L, Math.cos(a0 + da) * L)) break;
    }
    const g = groundAt(p.x, p.y, p.z);
    if (wantJump && grounded && g > -Infinity) {
      vy = 6.6;
      p.y = g + 0.05;
      grounded = false;
      sfx("jump");
    }
    wantJump = false;
    if (g > -Infinity) {
      if (p.y > g + 0.03 || vy > 0) {
        vy -= 20 * dt;
        p.y = Math.max(g, p.y + vy * dt);
        if (p.y <= g + 1e-3 && vy <= 0) {
          if (!grounded && vy < -3) landed = true;
          grounded = true;
          vy = 0;
        } else grounded = false;
      } else {
        p.y += (g - p.y) * Math.min(1, dt * 18);
        vy = 0;
        grounded = true;
      }
    }
    if (phase === "house" && grounded) {
      if (rescue > 0) {
        rescue -= dt;
        p.x += (unstuckAt.x - p.x) * Math.min(1, dt * 6);
        p.z += (unstuckAt.z - p.z) * Math.min(1, dt * 6);
        p.y += (unstuckAt.y - p.y) * Math.min(1, dt * 6);
        vy = 0;
        if (Math.hypot(unstuckAt.x - p.x, unstuckAt.z - p.z, unstuckAt.y - p.y) < 0.03) {
          rescue = 0;
          p.copy(unstuckAt);
        }
        anchor.copy(p);
      } else if (Math.hypot(p.x - anchor.x, p.z - anchor.z) > 0.15) {
        anchor.copy(p);
        stuckT = 0;
      } else if (mag > 0.3) {
        stuckT += dt;
        if (stuckT > 0.6) {
          stuckT = 0;
          if (safeSet && boxedIn(p.x, p.y, p.z) && Math.hypot(unstuckAt.x - p.x, unstuckAt.z - p.z) > 0.05) rescue = 1.2;
        }
      }
      if (rescue <= 0 && (move.sc = (move.sc || 0) + 1) % 6 === 0 && roomy(p.x, p.y, p.z)) {
        unstuckAt.copy(p);
        safeSet = true;
      }
    }
    me.step(dt, speed);
    return speed;
  }
  let lastFloor = -2, inside = false;
  const faded = /* @__PURE__ */ new Set();
  let setView = () => {
  };
  const viewKey = (e) => {
    if (e.code === "KeyC" && !e.repeat && phase === "house") setView(fps ? "follow" : "fp");
  };
  addEventListener("keydown", viewKey);
  const stash = new THREE.Group();
  scene2.add(stash);
  const canT = CANS.map((c) => can(...c));
  let sn2 = 0;
  const putCan = (x, y, z) => {
    const c = canT[sn2++ % canT.length].clone();
    c.position.set(x, y + 0.06, z);
    c.rotation.y = sn2 * 1.7;
    stash.add(c);
    return c;
  };
  for (let tier = 0; tier < 2; tier++) for (const x of [-3.86, -3.78]) for (let z = -3.72; z > -4.86; z -= 0.076) if (tier === 0 || x < -3.8) putCan(x, 2.96 + tier * 0.123, z);
  {
    const per = canT.map(() => []);
    let n = 0;
    for (let r = 0; r < 6; r++) for (let z = -5.36; z > -6.9; z -= 0.076) per[n++ % canT.length].push([-2.04 - r * 0.078, 2.96 + 0.06, z + r % 2 * 0.03, n * 1.7]);
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), ONE = new THREE.Vector3(1, 1, 1);
    canT.forEach((c, i) => {
      const im = new THREE.InstancedMesh(c.geometry, c.material, per[i].length);
      per[i].forEach(([x, y, z, ry], j) => im.setMatrixAt(j, M.compose(new THREE.Vector3(x, y, z), Q.setFromAxisAngle(Y, ry), ONE)));
      im.castShadow = true;
      stash.add(im);
    });
  }
  const rowSlots = [];
  for (let z = -5.36; z > -6.9; z -= 0.076) for (const x of [-2.04, -2.12, -2.2]) rowSlots.push([x, 2.96 + 0.123, z]);
  const tree = new THREE.Group();
  tree.position.set(-2.6, 3, -4.6);
  scene2.add(tree);
  const camRay = new THREE.Raycaster(), occl = info.filter((i) => !walkables.includes(i.m)).map((i) => i.m);
  function fadeOccluders() {
    const hit = /* @__PURE__ */ new Set();
    if (inside) {
      const tgt = me.position.clone();
      tgt.y += 1;
      const d = tgt.clone().sub(camera2.position), len = d.length();
      camRay.set(camera2.position, d.normalize());
      camRay.far = len - 0.25;
      for (const h of camRay.intersectObjects(occl, false)) if (h.object.visible || faded.has(h.object)) hit.add(h.object);
    }
    for (const m of faded) if (!hit.has(m)) {
      m.visible = true;
      faded.delete(m);
    }
    for (const m of hit) if (m.visible) {
      m.visible = false;
      faded.add(m);
    }
  }
  const wallPlane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 999), topPlane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 999), NOCUT = [];
  const STRUCT = /wall|plaster|chimney|frame|lining|win_|door|switch|skirting|front_|arches|keystone|parapet|tiles|beam|ceiling|roof|coping|flashing|aerial/i;
  renderer.localClippingEnabled = true;
  {
    const cache2 = /* @__PURE__ */ new Map(), floorBase = (y) => y < 2.7 ? 0.15 : y < 5.5 ? 2.95 : 5.75;
    for (const i of info) {
      const lo = i.b.min.y, wallish = STRUCT.test(i.name) || lo - floorBase(lo) > 0.9;
      const pl = wallish ? wallPlane : topPlane, swap = (m) => {
        if (!m) return m;
        const k = m.uuid + (wallish ? "w" : "t");
        if (!cache2.has(k)) {
          const c = m.clone();
          c.clippingPlanes = [pl];
          c.clipShadows = true;
          cache2.set(k, c);
        }
        return cache2.get(k);
      };
      i.m.material = Array.isArray(i.m.material) ? i.m.material.map(swap) : swap(i.m.material);
    }
  }
  let viewFloor = 0, cutTop = 99, cutWall = 99, cutWas = false;
  function slice(dt = 0.016) {
    const p = me.position, inNow = p.z < -0.45 && p.z > -10 && p.x > -4.2 && p.x < 0.6;
    if (fps || !inNow) {
      wallPlane.constant = topPlane.constant = 999;
      cutWas = false;
      viewFloor = floorOf(p.y + 0.1);
      return;
    }
    const half = 1.4, slack = 0.15;
    while (viewFloor < 2 && p.y > FLOOR_Y[viewFloor] + half + slack) viewFloor++;
    while (viewFloor > 0 && p.y < FLOOR_Y[viewFloor] - half - slack) viewFloor--;
    const base = FLOOR_Y[viewFloor], wantTop = Math.max(base + 2.25, p.y + 2), wantWall = Math.max(base + 1.3, p.y + 1.1);
    if (!cutWas) {
      cutTop = wantTop;
      cutWall = wantWall;
      cutWas = true;
    }
    const k = Math.min(1, dt / 0.18);
    cutTop += (wantTop - cutTop) * k;
    cutWall += (wantWall - cutWall) * k;
    topPlane.constant = cutTop;
    wallPlane.constant = cutWall;
  }
  function cutaway() {
    const p = me.position, inNow = p.z < -0.45 && p.z > -10 && p.x > -4.2 && p.x < 0.6, f = inNow ? fps ? floorOf(p.y + 0.1) : viewFloor : -1;
    if (door) door.m.visible = !(Math.hypot(p.x, p.z + 0.8) < 1.8) && !inNow;
    if (f === lastFloor && inNow === inside) return;
    lastFloor = f;
    inside = inNow;
    faded.clear();
    if (fps) {
      S.street.visible = true;
      for (const i of info) i.m.visible = true;
      for (const i of front) i.m.visible = true;
      zzz.visible = true;
      for (const k in people) people[k].visible = true;
      cans.forEach((k) => {
        if (!k.got) k.c.visible = k.halo.visible = true;
      });
      stash.visible = tree.visible = true;
      return;
    }
    stash.visible = tree.visible = !inNow || f >= 1;
    S.street.visible = !inNow;
    S.lamps.forEach((l) => l.visible = !inNow);
    const top = f < 0 ? 99 : FLOOR_Y[f] + 2.3;
    for (const i of info) i.m.visible = !(inNow && (i.b.min.y >= top - 0.05 || /ceiling/i.test(i.name)));
    if (inNow) for (const i of front) i.m.visible = false;
    zzz.visible = !inNow || f === 1;
    for (const k in people) people[k].visible = !inNow || floorOf(people[k].position.y + 0.1) <= f;
    cans.forEach((k) => {
      if (!k.got) {
        const v = !inNow || floorOf(k.c.position.y - 0.05) <= f;
        k.c.visible = k.halo.visible = v;
      }
    });
  }
  let cineWait = false, built = false, got = 0, noise2 = 0, state = "play", t = 0, endT = 0, talking = false, warned = false, ready3 = false;
  const chats = {
    adz: { done: false, order: true, qs: [ADZ_Q[1], ADZ_Q[2], ADZ_Q[0], ADZ_Q[3]], who: mateName, hello: "\u201CAlright? I\u2019m cooking. Pan-seared sea bass with a champagne and saffron velout\xE9, on a bed of wilted samphire. Two cans for the tree, but answer me these first\u2026\u201D", bye: "\u201CGo on then, take two. Mind Gareth upstairs.\u201D" },
    nathan: { done: false, qs: NATHAN_Q.slice(), who: mate2, hello: "\u201CI\u2019m trying to learn this riff. Fine, two cans for the tree, if you can answer a couple of questions\u2026\u201D", bye: "\u201CTake them. And shut the door, it\u2019s Baltic.\u201D" }
  };
  const ADZ_TALK = [["ADAM", "\u201CAll right, Adz?\u201D"], ["ADZ", "\u201CAll right, dude. Pan-seared sea bass. Want some?\u201D"], ["ADAM", "\u201CNo time, I\u2019m 13 cans short!\u201D"], ["ADZ", "\u201CThen get a move on. Gareth\u2019s chucking the lot out tonight. Here, have these two.\u201D"]];
  let faceWho = null;
  function faceSpeaker() {
    if (!faceWho || !talking) return;
    const p = me.position, q2 = faceWho.position;
    const want = Math.atan2(q2.x - p.x, q2.z - p.z);
    if (fps) {
      let d = Math.atan2(Math.sin(want - yaw), Math.cos(want - yaw));
      yaw += d * 0.08;
      me.rotation.y = yaw;
      const fx = Math.sin(yaw), fz = Math.cos(yaw), ey = p.y + 1.5;
      camera2.position.set(p.x + fx * 0.08, ey, p.z + fz * 0.08);
      camera2.lookAt(p.x + fx * 2, ey - 0.12, p.z + fz * 2);
    } else {
      let d = Math.atan2(Math.sin(want + Math.PI - camYaw), Math.cos(want + Math.PI - camYaw));
      camYaw += d * 0.05;
      const h = 5.6, back = 2.6, fx = -Math.sin(camYaw), fz = -Math.cos(camYaw);
      camera2.position.lerp(new THREE.Vector3(p.x - fx * back, p.y + h, p.z - fz * back), 0.08);
      camera2.lookAt(p.x + fx * 0.7, p.y + 0.6, p.z + fz * 0.7);
    }
  }
  function adzChat(c) {
    if (talking) return;
    talking = true;
    faceWho = people.adz;
    talk(ADZ_TALK, () => {
      talking = false;
      c.done = true;
      got += 2;
      for (let q2 = 0; q2 < 2; q2++) {
        const sl = rowSlots[Math.min(rowSlots.length - 1, got - 2 + q2)];
        putCan(...sl);
      }
      sfx("pick");
      say("+2 CANS. NOW FIND THE REST. TIPTOE NEAR GARETH.", 3);
      if (objective === "adz") objective = "cans";
    });
  }
  function ask(c, n) {
    const qi = c.order ? c.qs[0] : c.qs[Math.random() * c.qs.length | 0];
    const [q2, opts, ans] = qi;
    talking = true;
    $("card").innerHTML = `<h2>${c.who}</h2><p>${n === 0 ? c.hello + "<br><br>" : ""}${q2}</p><div class="btns" style="flex-direction:column;align-items:stretch;max-width:440px;margin:0 auto"></div>`;
    const b = $("card").querySelector(".btns");
    opts.forEach((o, i) => {
      const el = document.createElement("button");
      el.textContent = o;
      el.onclick = () => {
        if (i === ans) {
          sfx("pick");
          c.qs = c.qs.filter((x) => x !== qi);
          if (n === 0) {
            say(qi[3] || "RIGHT! ONE MORE\u2026", qi[3] ? 3 : 1.2);
            ask(c, 1);
          } else {
            $("card").classList.remove("show");
            talking = false;
            c.done = true;
            got += 2;
            for (let q3 = 0; q3 < 2; q3++) {
              const sl = rowSlots[Math.min(rowSlots.length - 1, got - 2 + q3)];
              putCan(...sl);
            }
            say(c.bye + " +2 CANS", 3.5);
          }
        } else {
          sfx("bad");
          say(["\u201CWrong! Have another go.\u201D", "\u201CNo! How long have you lived here?\u201D", "\u201CHa! Nope.\u201D"][Math.random() * 3 | 0], 1.6);
        }
      };
      b.appendChild(el);
    });
    const later = document.createElement("button");
    later.textContent = "LATER";
    later.className = "alt";
    later.onclick = () => {
      $("card").classList.remove("show");
      talking = false;
    };
    b.appendChild(later);
    $("card").classList.add("show");
  }
  let wall = null, sawGareth = false, sayQ = [];
  warned = true;
  function story(dt) {
    const p = me.position;
    if (sayQ.length && t >= sayQ[0][0]) {
      const [, s_, d_] = sayQ.shift();
      say(s_, d_);
    }
    if (!sawGareth && floorOf(p.y + 0.1) === 1 && Math.abs(p.y - GY) < 0.5 && Math.hypot(p.x - GX, p.z - GZ) < 2.6 && sees(GX, GY + 1, GZ)) {
      sawGareth = true;
      say("ADAM: \u201CGareth\u2019s asleep. That gives me three hours before he bins the cans.\u201D", 4.2);
      garethT = t;
    }
    if (sawGareth && state === "play" && t - garethT > 25 && floorOf(p.y + 0.1) === 1 && Math.abs(p.y - GY) < 0.5 && Math.hypot(p.x - GX, p.z - GZ) < 1.8 && sees(GX, GY + 1, GZ)) {
      garethT = t;
      say(["GARETH (ASLEEP): \u201CMmf\u2026 six Stellas\u2026 s\u2019fine\u2026\u201D", "GARETH (ASLEEP): \u201CZzz\u2026 bin day\u2026 all of it\u2026\u201D", "GARETH (ASLEEP): \u201CWho\u2019s that\u2026? Zzz.\u201D"][Math.random() * 3 | 0], 2.6);
    }
    if (people.nathan && objective !== "nathan" && greets.nathan.t > 4.6 && Math.hypot(p.x - people.nathan.position.x, p.z - people.nathan.position.z) < 2.2 && canHear("nathan")) {
      say(nathanLine(), 0.4);
    }
    if (objective === "nathan" && people.nathan && Math.hypot(p.x - people.nathan.position.x, p.z - people.nathan.position.z) < 2.4 && inNathansRoom() && !wall) {
      if (greets.nathan.t < 0 || greets.nathan.t > 2.5) say(`PRESS ${KA()} TO ASK NATHAN`, 0.4);
      if (input.aHit && hasClip("l1_end")) {
        wall = true;
        state = "done";
        controls("none");
        ctx.finish(true, { title: "NEXT STOP: EGG", body: "Every red line leads to Egg, 200 York Way. The last Midnight Mass is in there somewhere. No goth clothes, no time to shop: grab some on the way. Next: the night bus." });
      } else if (input.aHit) {
        wall = detectiveWall(scene2, people.nathan, solids);
        state = "wall";
        controls("none");
        me.visible = false;
        for (const m of faded) m.visible = true;
        faded.clear();
      }
    }
  }
  makeComposer(scene2, camera2, 0.45, 0.4, 0.85);
  const FLOORW = ["THE GROUND FLOOR", "THE FIRST FLOOR", "THE TOP FLOOR", "THE ROOF"], _v = new THREE.Vector3();
  const upDown = (from, to) => to > from ? "GO UP THE STAIRS TO " + FLOORW[to] : to < from ? "GO DOWN THE STAIRS TO " + FLOORW[to] : "";
  const dirTo = (pos) => {
    _v.copy(pos).applyMatrix4(camera2.matrixWorldInverse);
    const a = Math.atan2(_v.x, -_v.z);
    return Math.abs(a) < 0.5 ? "AHEAD" : Math.abs(a) > 2.4 ? "BEHIND YOU" : a > 0 ? "TO YOUR RIGHT" : "TO YOUR LEFT";
  };
  function easyHint() {
    if (!D().hints) return;
    if (state !== "play" || talking || cineWait) return hint("");
    if (phase === "street") return hint("RUN RIGHT ALONG HENSHAW STREET TO THE GREEN DOOR OF NO. 39. JUMP WITH SPACE OR A.");
    const f = floorOf(me.position.y + 0.1), p = me.position;
    if (noise2 > 45 && Math.abs(p.y - GY) < 1.2) return hint("TOO LOUD! GARETH IS STIRRING. MOVE SLOWLY NEAR THE SOFA (PUSH THE STICK GENTLY OR HOLD SHIFT).");
    if (objective === "adz" && !chats.adz.done) return hint(f === 0 ? "ADZ IS COOKING IN THE KITCHEN AT THE BACK. WALK UP TO HIM AND PRESS " + KA() + "." : upDown(f, 0) + " AND TALK TO ADZ IN THE KITCHEN.");
    if (objective === "nathan") return hint(f === 2 ? "NATHAN IS ON THIS FLOOR. WALK UP TO HIM AND PRESS " + KA() + "." : upDown(f, 2) + " AND ASK NATHAN.");
    if (got < GOAL) {
      let best = null, bd = 1e9;
      for (const k of cans) {
        if (k.got) continue;
        const cf2 = floorOf(k.c.position.y - 0.05), dd = k.c.position.distanceTo(p) + Math.abs(cf2 - f) * 12;
        if (dd < bd) {
          bd = dd;
          best = k;
        }
      }
      if (!best) return hint("");
      const cf = floorOf(best.c.position.y - 0.05);
      return hint(`${GOAL - got} CANS LEFT (LOOK FOR THE GLOWING RINGS). ` + (cf !== f ? "NEXT ONE: " + upDown(f, cf) + "." : `NEXT ONE IS ${dirTo(best.c.position)}${best.high ? ", UP HIGH: JUMP FOR IT" : ""}.`));
    }
    if (!built) return hint(f === 1 ? "ALL THE CANS! TAKE THEM TO THE BATHROOM AT THE BACK OF THIS FLOOR." : "ALL THE CANS! " + upDown(f, 1) + " AND GO INTO THE BATHROOM AT THE BACK.");
    hint("");
  }
  function hudUpdate() {
    hud(`<div class="chip big">CANS <b>${got}/${GOAL}</b></div>`);
  }
  return { scene: scene2, camera: camera2, testWin() {
    if (!ready3) got = GOAL;
  }, dbg: { canHear, sees, inNathansRoom, greets, blocked, groundAt, solids, small, getBlockers, walkables, cans, GOAL, get noise() {
    return noise2;
  }, set noise(v) {
    noise2 = v;
  }, get talking() {
    return talking;
  }, get stuck() {
    return [stuckT, rescue, safeSet, unstuckAt.toArray(), boxedIn(me.position.x, me.position.y, me.position.z), grounded, phase];
  }, get fps() {
    return fps;
  }, get objective() {
    return objective;
  }, set objective(v) {
    objective = v;
  }, get yaw() {
    return yaw;
  }, set yaw(v) {
    yaw = v;
  }, people, me, info, doorX, door, get phase() {
    return phase;
  }, get coins() {
    return coinsGot;
  }, get got() {
    return got;
  }, set got(v) {
    got = v;
  }, chats, get state() {
    return state;
  } }, update(dt) {
    if (cineWait) return;
    t += dt;
    easyHint();
    zzz.position.y = 4.3 + Math.sin(t * 1.5) * 0.06;
    zzz.material.opacity = state === "woke" ? 0 : 0.6 + Math.sin(t * 2) * 0.3;
    sn.tick(dt, me.position.x, me.position.z);
    for (const k in people) if (people[k].step) people[k].step(dt, 0);
    adzGreet(dt);
    if (state === "play" && phase === "street") {
      {
        phase = "house";
        me.position.set(doorX, FLOOR_Y[0], -1.2);
        yaw = Math.PI;
        me.rotation.y = yaw;
        camYaw = 0;
        solids.push(doorStop);
        scene2.add(doorStop);
        sfx("pick");
        me.visible = false;
        camera2.fov = 70;
        camera2.updateProjectionMatrix();
        fps = true;
        {
          const vb = document.createElement("button");
          vb.id = "viewBtn";
          vb.style.cssText = 'position:fixed;z-index:30;top:calc(58px + env(safe-area-inset-top));right:8px;font:10px "Press Start 2P",monospace;color:#f3e9ff;background:#07060ccc;border:2px solid #ffffff50;border-radius:10px;padding:9px 10px;touch-action:manipulation';
          document.body.appendChild(vb);
          viewBtn = vb;
          if (matchMedia("(pointer: coarse)").matches) vb.style.display = "none";
          const lab = () => vb.textContent = fps ? "\u{1F441} VIEW: EYES" : "\u{1F441} VIEW: ABOVE";
          setView = (mode) => {
            const toFps = mode === "fp";
            if (toFps === fps) {
              lab();
              return;
            }
            fps = toFps;
            try {
              localStorage.setItem("henshaws_cam", mode);
            } catch (e) {
            }
            for (const m of faded) m.visible = true;
            faded.clear();
            lastFloor = -99;
            inside = null;
            if (fps) {
              me.visible = false;
              camera2.fov = 70;
            } else {
              me.visible = true;
              camera2.fov = 55;
              camYaw = yaw + Math.PI;
            }
            camera2.updateProjectionMatrix();
            lab();
          };
          vb.addEventListener("pointerdown", (e) => {
            e.stopPropagation();
            e.preventDefault();
            setView(fps ? "follow" : "fp");
          });
          vb.addEventListener("click", (e) => e.stopPropagation());
          lab();
          let saved = "fp";
          try {
            saved = localStorage.getItem("henshaws_cam") || "fp";
          } catch (e) {
          }
          if (saved === "follow") setView("follow");
        }
        objective = "adz";
        storyT = t;
        me.position.set(...BATH_START);
        yaw = BATH_YAW;
        me.rotation.y = yaw;
        camYaw = yaw + Math.PI;
        sayQ.push([t + 0.8, "13 CANS SHORT! FIND THEM ALL. ADZ IS COOKING DOWN IN THE KITCHEN.", 3]);
      }
      hudUpdate();
    } else if (state === "play" && !talking) {
      const nearMate = (objective === "nathan" ? ["adz", "nathan"] : ["adz"]).some((k) => people[k] && !chats[k].done && me.position.distanceTo(people[k].position) < 1.2);
      if (input.aHit && !nearMate) wantJump = true;
      const sp = move(dt);
      slice(dt);
      cutaway();
      if (stairCeil && fps) stairCeil.m.visible = !(me.position.y > 0.5 && me.position.x > -1.3 && me.position.z < -3.6 && me.position.z > -7.2);
      if (landed) {
        landed = false;
        const dg = Math.hypot(me.position.x - GX, me.position.z - GZ);
        if (Math.abs(me.position.y - GY) < 1.2 && dg < 3.6) {
          noise2 += 22 * D().noise;
          say("THUMP! GARETH STIRS\u2026", 1.2);
        }
      }
      if (inside && !warned) {
        warned = true;
        say(`${mateName} (FROM THE KITCHEN): \u201CSHH! GARETH\u2019S ASLEEP ON THE SOFA UPSTAIRS. IF HE WAKES UP HE\u2019LL BIN ALL YOUR CANS!\u201D`, 6);
      }
      const d = Math.hypot(me.position.x - GX, me.position.z - GZ), sameFloor = Math.abs(me.position.y - GY) < 1.2;
      if (sameFloor && d < 3.2) noise2 += Math.max(0, sp - 1.1) ** 2 * 30 * dt * (1 - d / 3.2) * D().noise;
      noise2 = Math.max(0, noise2 - 8 * dt);
      for (const k of cans) {
        if (k.got) continue;
        k.c.rotation.y += dt * 2;
        k.halo.scale.setScalar(1 + Math.sin(t * 4) * 0.15);
        const dxz = Math.hypot(k.c.position.x - me.position.x, k.c.position.z - me.position.z), dy = k.c.position.y - me.position.y;
        if (k.high && dxz < 0.9 && dy > 1.2 && Math.abs(dy) < 2.4 && grounded) say("IT\u2019S UP HIGH. JUMP FOR IT (J / SPACE)!", 0.4);
        if (dxz < 0.6 && dy > -0.5 && dy < 1.2 || k.high && !grounded && dxz < 1.05 && dy > 0 && dy < 2.15) {
          k.got = true;
          got++;
          scene2.remove(k.c);
          scene2.remove(k.halo);
          sfx("pick");
          const slot = rowSlots[Math.min(rowSlots.length - 1, got - 1)];
          putCan(...slot);
          if (sameFloor && d < 2.8) {
            noise2 += 14 * D().noise;
            say("CLINK! CAREFUL\u2026", 1.2);
          }
        }
      }
      for (const key of ["adz"]) {
        const p2 = people[key];
        if (!p2 || chats[key].done) continue;
        if (me.position.distanceTo(p2.position) < 1.2) {
          say(`PRESS ${KA()} TO CHAT TO ` + chats[key].who, 0.5);
          if (input.aHit) adzChat(chats[key]);
        }
      }
      if (noise2 >= 100) {
        state = "woke";
        sfx("bad");
        if (people.gareth) people.gareth.rotation.z = 0.5;
        say("GARETH: \u201CWHAT\u2019S ALL THIS RUBBISH? IN THE BIN.\u201D", 4);
        setTimeout(() => ctx.finish(false, { title: "GARETH WOKE UP", body: "He saw the cans, called them rubbish, and binned the lot. Tiptoe near the sofa: push the stick gently, or hold Shift." }), 2600);
      }
      if (got >= GOAL && !ready3) {
        ready3 = true;
        state = "done";
        controls("none");
        sfx("win");
        say("", 0);
        setTimeout(() => ctx.finish(true, { title: "NEXT STOP: EGG", body: "The tree\u2019s one can short, and Nathan knows where the last Midnight Mass is: Egg, 200 York Way. No goth clothes, no time to shop: grab some on the way. Next: the night bus." }), 150);
      }
      if (false) {
        state = "build";
        built = true;
        endT = t;
        for (const m of faded) m.visible = true;
        faded.clear();
        stash.visible = false;
        say("STACKING THE TREE\u2026", 3);
      }
      const p = me.position;
      if (sp > 0.8) {
        const want = Math.atan2(-vel.x, -vel.y);
        let d2 = want - camYaw;
        d2 = Math.atan2(Math.sin(d2), Math.cos(d2));
        if (Math.abs(d2) < 2.6) camYaw += d2 * Math.min(1, dt * 1.3);
      }
      if (fps) {
        if (input.bHit) yaw += Math.PI;
        bob += sp * dt * 7;
        const fx = Math.sin(yaw), fz = Math.cos(yaw), ey = p.y + 1.5 + Math.sin(bob) * 0.025;
        camera2.position.set(p.x + fx * 0.08, ey, p.z + fz * 0.08);
        camera2.lookAt(p.x + fx * 2, ey - 0.25, p.z + fz * 2);
      } else {
        if (input.bHit) camYaw = yaw + Math.PI;
        const h = 5.6, back = 2.6, fx = -Math.sin(camYaw), fz = -Math.cos(camYaw);
        camera2.position.lerp(new THREE.Vector3(p.x - fx * back, p.y + h, p.z - fz * back), Math.min(1, dt * 5));
        camera2.lookAt(p.x + fx * 0.7, p.y + 0.6, p.z + fz * 0.7);
        fadeOccluders();
      }
      story(dt);
      hudUpdate();
    } else if (state === "wall") {
      if (wall.update(dt, camera2, say) && state === "wall") {
        state = "done";
        sfx("win");
        ctx.finish(true, { title: "NEXT STOP: EGG", body: "Every red line leads to Egg, 200 York Way. The last Midnight Mass is in there somewhere. No goth clothes, no time to shop: grab some on the way. Next: the night bus." });
      }
    } else if (state === "build") {
      const n = Math.min(60, Math.floor((t - endT) * 30));
      while (tree.children.length < n) {
        const i = tree.children.length;
        let layer = 0, acc = 0;
        while (acc + Math.max(3, 16 - layer * 2) <= i) {
          acc += Math.max(3, 16 - layer * 2);
          layer++;
        }
        const per = Math.max(3, 16 - layer * 2), a = (i - acc) / per * Math.PI * 2 + layer * 0.4, r = Math.max(0.06, 0.42 - layer * 0.055);
        const c = can(...CANS[i % CANS.length]);
        c.position.set(Math.cos(a) * r, layer * 0.122, Math.sin(a) * r);
        tree.add(c);
        sfx("tick");
      }
      camera2.position.lerp(fps ? new THREE.Vector3(-1.75, 4.5, -3.75) : new THREE.Vector3(-2.2, 6.2, -2), Math.min(1, dt * 2));
      camera2.lookAt(-2.6, 3.5, -4.6);
      hudUpdate();
      if (t - endT > 3.2) {
        state = "play";
        objective = "nathan";
        sfx("win");
        camera2.fov = 70;
        camera2.updateProjectionMatrix();
        say("\u201CWE\u2019RE ONE CAN SHORT. WE NEED A MIDNIGHT MASS.\u201D NATHAN KNOWS EVERYTHING. ASK HIM: TOP FLOOR, BACK ROOM.", 6);
      }
    }
  }, idle: () => faceSpeaker(), view: { name: () => fps ? "EYES" : "ABOVE", toggle: () => setView(fps ? "follow" : "fp") }, progress: () => `CANS FOUND: ${got} OF ${GOAL}. GARETH: ${state === "woke" ? "AWAKE!" : noise2 > 70 ? "STIRRING\u2026" : noise2 > 40 ? "RESTLESS" : "FAST ASLEEP"}.`, dispose() {
    wallPlane.constant = topPlane.constant = 999;
    if (skipCansBtn) skipCansBtn.remove();
    if (viewBtn) viewBtn.remove();
    removeEventListener("keydown", viewKey);
    hud("");
    $("card").classList.remove("show");
  } };
} };

// src/n64.js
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
var ready2 = false;
function n64(on2) {
  if (!ready2) {
    ready2 = true;
    const l = document.createElement("link");
    l.rel = "stylesheet";
    l.href = "https://fonts.googleapis.com/css2?family=Russo+One&family=Share+Tech+Mono&family=Monoton&family=Tilt+Neon&family=VT323&display=swap";
    document.head.appendChild(l);
    const s = document.createElement("style");
    s.textContent = CSS;
    document.head.appendChild(s);
  }
  document.body.classList.toggle("n64", !!on2);
}
var watch = { open: false };
var W2 = null;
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
  if (!W2) return;
  const m = W2.querySelector(".menu");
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
    const ms = W2.querySelector(".mis"), mt = acts && acts.mission ? acts.mission() : "";
    ms.innerHTML = mt || "";
    ms.style.display = mt ? "" : "none";
  }
  W2.querySelector(".time").textContent = clockText();
  W2.querySelector(".wlv").textContent = acts && acts.label ? acts.label() : "";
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
  W2.classList.add("show");
  clearInterval(tick);
  tick = setInterval(() => {
    const t = W2.querySelector(".time");
    if (t) t.textContent = clockText();
  }, 500);
  if (acts.onOpen) acts.onOpen();
}
function closeWatch() {
  if (!watch.open) return;
  watch.open = false;
  W2.classList.remove("show");
  clearInterval(tick);
  if (acts && acts.onClose) acts.onClose();
}
function setWatchable(on2) {
  document.body.classList.toggle("watchable", !!on2);
  if (!on2) closeWatch();
}
function setupWatch(actions) {
  acts = actions;
  if (W2) return;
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
  W2 = document.createElement("div");
  W2.id = "watch64";
  W2.innerHTML = `<div class="w"><div class="ph"><div class="spk"></div>
    <div class="lcd"><div class="row1"><span>\u258C\u258C\u258C</span><span class="time">PAUSE</span><span class="wlv"></span></div><div class="menu"></div></div>
    <div class="keys"><i>MENU</i><i>\u25B2</i><i>BACK</i><i>1</i><i>2</i><i>3</i><i>4</i><i>5</i><i>6</i></div><div class="sticker">ROCK NIGHT</div></div>
    <div class="tip">TAP A LINE \xB7 S OR ESC TO CARRY ON</div></div><div class="mis"></div>`;
  W2.addEventListener("pointerdown", (e) => {
    if (e.target === W2) {
      e.preventDefault();
      closeWatch();
    }
  });
  document.body.appendChild(W2);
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

// src/walker.js
var World = class {
  constructor() {
    this.boxes = [];
  }
  // solid box from min/max corners (x, y, z)
  add(x0, y0, z0, x1, y1, z1, tag) {
    const b = { x0: Math.min(x0, x1), y0: Math.min(y0, y1), z0: Math.min(z0, z1), x1: Math.max(x0, x1), y1: Math.max(y0, y1), z1: Math.max(z0, z1), tag };
    this.boxes.push(b);
    return b;
  }
  addMesh(m, tag) {
    m.updateMatrixWorld(true);
    const bb = new THREE.Box3().setFromObject(m);
    return this.add(bb.min.x, bb.min.y, bb.min.z, bb.max.x, bb.max.y, bb.max.z, tag);
  }
  hits(x, z, r, y0, y1, ignoreStep) {
    for (const b of this.boxes) {
      if (b.off) continue;
      if (x + r <= b.x0 || x - r >= b.x1 || z + r <= b.z0 || z - r >= b.z1) continue;
      if (b.y1 <= y0 + ignoreStep || b.y0 >= y1) continue;
      return b;
    }
    return null;
  }
  ground(x, z, r, y) {
    let g = -Infinity, gb = null;
    for (const b of this.boxes) {
      if (b.off) continue;
      if (x + r * 0.7 <= b.x0 || x - r * 0.7 >= b.x1 || z + r * 0.7 <= b.z0 || z - r * 0.7 >= b.z1) continue;
      if (b.y1 <= y + 0.3 && b.y1 > g) {
        g = b.y1;
        gb = b;
      }
    }
    return [g, gb];
  }
};
var Walker = class {
  constructor(obj, world, o = {}) {
    this.obj = obj;
    this.world = world;
    this.r = o.r || 0.25;
    this.h = o.h || 1.7;
    this.speed = o.speed || 3.2;
    this.pos = obj.position;
    this.vy = 0;
    this.onGround = true;
    this.yaw = 0;
    this.camYaw = o.camYaw || 0;
    this.step = o.step ?? 0.3;
    this.gravity = o.gravity ?? 22;
    this.jumpV = o.jumpV ?? 0;
    this.vel = new THREE.Vector2();
    this.floorY = o.floorY ?? 0;
    this.coyote = 0;
    this.groundBox = null;
  }
  update(dt) {
    let ix = input.x, iz = this.lockZ ? 0 : input.y;
    const mag = Math.min(1, Math.hypot(ix, iz));
    const c = Math.cos(this.camYaw), s = Math.sin(this.camYaw);
    let wx = -c * ix - s * iz, wz = s * ix - c * iz;
    const targ = new THREE.Vector2(wx, wz).multiplyScalar(this.speed);
    const ice = this.onGround && this.groundBox && this.groundBox.ice;
    const accel = ice ? 1.6 : this.onGround ? 14 : 6;
    this.vel.x += (targ.x - this.vel.x) * Math.min(1, accel * dt);
    this.vel.y += (targ.y - this.vel.y) * Math.min(1, accel * dt);
    if (this.push) {
      this.vel.x += this.push.x * dt;
      this.vel.y += this.push.y * dt;
    }
    const sp = this.vel.length();
    if (mag > 0.1) {
      const want = Math.atan2(wx, wz);
      let d = want - this.yaw;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      this.yaw += d * Math.min(1, 12 * dt);
    }
    this.obj.rotation.y = this.yaw;
    const W3 = this.world, p = this.pos;
    const nx = p.x + this.vel.x * dt;
    if (!W3.hits(nx, p.z, this.r, p.y, p.y + this.h, this.onGround ? this.step : 0.02)) p.x = nx;
    else this.vel.x = 0;
    if (this.lockZ) {
      this.vel.y = 0;
      p.z += (this.lockZ.z - p.z) * Math.min(1, 10 * dt);
    }
    const nz = p.z + this.vel.y * dt;
    if (!W3.hits(p.x, nz, this.r, p.y, p.y + this.h, this.onGround ? this.step : 0.02)) p.z = nz;
    else this.vel.y = 0;
    const upNow = !!this.lockZ && input.y < -0.6, upHit = upNow && !this.upHeld;
    this.upHeld = upNow;
    if (input.aHit || input.swipe === "up" || upHit) this.jumpBuf = 0.16;
    else this.jumpBuf = Math.max(0, (this.jumpBuf || 0) - dt);
    if (this.jumpV && this.jumpBuf > 0 && (this.onGround || this.coyote > 0)) {
      this.vy = this.jumpV;
      this.onGround = false;
      this.coyote = 0;
      this.jumped = true;
      this.jumpBuf = 0;
      this.jumpT = 0;
    }
    this.jumpT = (this.jumpT || 0) + dt;
    if (this.jumpV && this.jumpT > 0.22 && !input.a && !input.keyA && !upNow && this.vy > 0) this.vy -= this.gravity * dt * 1.2;
    this.vy -= this.gravity * dt;
    p.y += this.vy * dt;
    const [g, gb] = W3.ground(p.x, p.z, this.r, p.y - this.vy * dt);
    const floor = Math.max(g, this.floorY);
    if (p.y <= floor) {
      p.y = floor;
      if (this.vy < 0) this.vy = 0;
      if (!this.onGround) this.landed = true;
      this.onGround = true;
      this.coyote = 0.15;
      this.groundBox = g >= this.floorY ? gb : null;
    } else {
      if (this.onGround) this.coyote = 0.15;
      this.onGround = false;
      this.coyote -= dt;
      this.groundBox = null;
    }
    if (this.vy > 0 && W3.hits(p.x, p.z, this.r * 0.8, p.y + this.h - 0.05, p.y + this.h + 0.05, 0)) this.vy = 0;
    this.obj.step && this.obj.step(dt, this.onGround ? sp : 0);
    return sp;
  }
};
function followCam(camera2, target, dist, height, yaw, dt, lookAhead = 0, lerp = 6) {
  const tx2 = target.x - Math.sin(yaw) * dist, tz = target.z - Math.cos(yaw) * dist, ty = target.y + height;
  const k = dt < 0 ? 1 : Math.min(1, lerp * dt);
  camera2.position.x += (tx2 - camera2.position.x) * k;
  camera2.position.y += (ty - camera2.position.y) * k;
  camera2.position.z += (tz - camera2.position.z) * k;
  camera2.lookAt(target.x + Math.sin(yaw) * lookAhead, target.y + 0.9, target.z + Math.cos(yaw) * lookAhead);
}

// src/goth.js
import * as THREE2 from "three";
async function gothHenshaw(who2, h) {
  if (who2 === "gareth") return henshaw(who2, h);
  let m;
  try {
    m = await henshaw(who2 + "_goth", h);
  } catch (e) {
    m = await henshaw(who2, h);
  }
  dressGoth(m, who2);
  return m;
}
var UP = new THREE2.Vector3(0, 1, 0);
var cnv = (w, h, draw2) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw2(c.getContext("2d"));
  return c;
};
var tx = (c, srgb = true, rx = 1, ry = 1) => {
  const t = new THREE2.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE2.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE2.RepeatWrapping;
  t.repeat.set(rx, ry);
  return t;
};
var STD2 = (o) => new THREE2.MeshStandardMaterial(o);
var BONES = { hip: "Hips", sp: "Spine", sp1: "Spine01", sp2: "Spine02", neck: "neck", head: "Head", hf: "headfront", lUp: "LeftUpLeg", lKnee: "LeftLeg", lFoot: "LeftFoot", lToe: "LeftToeBase", rUp: "RightUpLeg", rKnee: "RightLeg", rFoot: "RightFoot", rToe: "RightToeBase", lArm: "LeftArm", lFore: "LeftForeArm", lHand: "LeftHand", rArm: "RightArm", rFore: "RightForeArm", rHand: "RightHand" };
function dressGoth(holder, who2) {
  if (!holder || !holder.userData.model || who2 === "gareth") return;
  const model = holder.userData.model;
  holder.updateMatrixWorld(true);
  const bone = {}, P = {};
  for (const k2 in BONES) {
    bone[k2] = model.getObjectByName(BONES[k2]);
    P[k2] = bone[k2] ? holder.worldToLocal(bone[k2].getWorldPosition(new THREE2.Vector3())) : null;
  }
  if (!P.hip || !P.neck || !P.lKnee) return;
  const put = (mesh, k2) => {
    mesh.castShadow = true;
    mesh.userData.gear = true;
    holder.add(mesh);
    mesh.updateMatrixWorld(true);
    (bone[k2] || model).attach(mesh);
    return mesh;
  };
  const limb = (a, b, r0, r1, m, k2) => {
    const d = b.clone().sub(a), len = d.length();
    const c = new THREE2.Mesh(new THREE2.CylinderGeometry(r1, r0, len, 12), m);
    c.position.copy(a).addScaledVector(d, 0.5);
    c.quaternion.setFromUnitVectors(UP, d.normalize());
    return put(c, k2);
  };
  const V = (p, x = 0, y = 0, z = 0) => p.clone().add(new THREE2.Vector3(x, y, z));
  const real = holder.userData.real;
  const legs = (m, r = 1) => {
    for (const s of ["l", "r"]) {
      limb(P[s + "Up"], P[s + "Knee"], 0.085 * r, 0.072 * r, m, s + "Up");
      limb(P[s + "Knee"], P[s + "Foot"], 0.072 * r, 0.062 * r, m, s + "Knee");
    }
    limb(V(P.hip, 0, -0.08), V(P.hip, 0, 0.13), 0.17 * r, 0.172 * r, m, "hip");
  };
  const boots = (col, big = 1) => {
    const m = STD2({ color: col, roughness: 0.35, metalness: 0.1 }), sole = STD2({ color: "#555", roughness: 0.3, metalness: 0.4 });
    for (const s of ["l", "r"]) {
      limb(P[s + "Knee"].clone().lerp(P[s + "Foot"], 0.45), V(P[s + "Foot"], 0, -0.02), 0.078 * big, 0.086 * big, m, s + "Knee");
      if (P[s + "Toe"]) {
        limb(V(P[s + "Foot"], 0, -0.04), V(P[s + "Toe"], 0, -0.02, 0.03), 0.07 * big, 0.066 * big, m, s + "Foot");
        limb(V(P[s + "Foot"], 0, -0.085), V(P[s + "Toe"], 0, -0.065, 0.045), 0.076 * big, 0.076 * big, sole, s + "Foot");
      }
    }
  };
  const top = (m, sleeves = true) => {
    limb(V(P.hip, 0, -0.03), V(P.neck, 0, 0.01), 0.19, 0.182, m, "sp1");
    if (sleeves) for (const s of ["l", "r"]) limb(P[s + "Arm"], P[s + "Fore"], 0.112, 0.096, m, s + "Arm");
  };
  const front = Math.max(P.sp1.z, P.neck.z);
  const capes = [];
  const pivot = (at, k2, sx, kind) => {
    const outer = new THREE2.Group();
    outer.position.copy(at);
    put(outer, k2);
    const inner = new THREE2.Group();
    outer.add(inner);
    capes.push({ inner, sx, kind });
    return inner;
  };
  if (real) {
  } else if (who2 === "adam") {
    legs(STD2({ color: "#e4e8f0", metalness: 0.6, roughness: 0.28, emissive: "#3a3e48", emissiveIntensity: 0.5 }));
    boots("#0c0c0e");
    top(STD2({ color: "#0e0e10", roughness: 0.8 }));
    limb(V(P.neck, 0, -0.04), V(P.neck, 0, 0.06), 0.075, 0.07, STD2({ color: "#0e0e10", roughness: 0.8 }), "neck");
    const coatM = STD2({ color: "#0b0b0d", roughness: 0.9, side: THREE2.DoubleSide }), sleeveM = STD2({ color: "#050506", roughness: 1, metalness: 0 });
    const openM = STD2({ color: "#0b0b0d", roughness: 0.9, side: THREE2.DoubleSide, alphaMap: tx(cnv(64, 64, (c) => {
      c.fillStyle = "#fff";
      c.fillRect(0, 0, 64, 64);
      c.fillStyle = "#000";
      c.fillRect(22, 0, 20, 64);
    }), false), alphaTest: 0.5 });
    limb(V(P.hip, 0, 0.1), V(P.neck, 0, -0.03), 0.205, 0.2, openM, "sp1");
    const bz = Math.min(P.sp1.z, P.hip.z) - 0.19;
    for (const sx of [-1, 1]) {
      const top2 = P.hip.y + 0.18, L = top2 - (P.lKnee.y - 0.12);
      const g = new THREE2.BufferGeometry().setAttribute("position", new THREE2.Float32BufferAttribute([sx * 0, 0, 0, sx * 0.21, 0, 0, sx * 0.13, -L, -0.04], 3));
      g.computeVertexNormals();
      const m = new THREE2.Mesh(g, coatM);
      m.castShadow = true;
      pivot(new THREE2.Vector3(0, top2, bz), "hip", sx, "tail").add(m);
    }
    limb(P.lArm, P.lFore, 0.118, 0.1, sleeveM, "lArm");
    limb(P.lFore, P.lFore.clone().lerp(P.lHand, 0.85), 0.1, 0.085, sleeveM, "lFore");
    limb(P.rArm, P.rArm.clone().lerp(P.rFore, 0.9), 0.118, 0.102, sleeveM, "rArm");
    const fish = tx(cnv(64, 64, (c) => {
      c.fillStyle = "#f4f4f4";
      c.fillRect(0, 0, 64, 64);
      c.strokeStyle = "#111";
      c.lineWidth = 2;
      for (let k2 = -64; k2 < 128; k2 += 9) {
        c.beginPath();
        c.moveTo(k2, 0);
        c.lineTo(k2 + 64, 64);
        c.stroke();
        c.beginPath();
        c.moveTo(k2 + 64, 0);
        c.lineTo(k2, 64);
        c.stroke();
      }
    }), true, 2, 3);
    limb(P.rFore.clone().lerp(P.rHand, 0.05), P.rHand, 0.09, 0.075, STD2({ map: fish, roughness: 0.6 }), "rFore");
    const badge = tx(cnv(128, 128, (c) => {
      c.fillStyle = "#fff";
      c.beginPath();
      c.moveTo(6, 14);
      c.lineTo(122, 14);
      c.lineTo(64, 120);
      c.closePath();
      c.fill();
      c.fillStyle = "#0a0a0c";
      c.beginPath();
      c.moveTo(22, 24);
      c.lineTo(106, 24);
      c.lineTo(64, 102);
      c.closePath();
      c.fill();
      c.fillStyle = "#fff";
      c.font = "bold 54px Georgia";
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillText("G", 64, 52);
    }));
    const pl = new THREE2.Mesh(new THREE2.PlaneGeometry(0.2, 0.18), STD2({ map: badge, transparent: true, alphaTest: 0.2, roughness: 0.5, emissive: "#ffffff", emissiveIntensity: 0.3, emissiveMap: badge }));
    pl.position.copy(P.sp1.clone().lerp(P.neck, 0.45));
    pl.position.z = front + 0.2;
    put(pl, "sp1");
  }
  if (who2 === "nathan") {
    if (!real) {
      legs(STD2({ color: "#050506", roughness: 0.08, metalness: 0.3 }));
      boots("#3a1050", 1.2);
      const holes = STD2({ color: "#141416", roughness: 0.9, side: THREE2.DoubleSide, alphaTest: 0.5, alphaMap: tx(cnv(64, 64, (c) => {
        c.fillStyle = "#fff";
        c.fillRect(0, 0, 64, 64);
        c.fillStyle = "#000";
        let s = 7;
        const r = () => (s = s * 16807 % 2147483647) / 2147483647;
        for (let i = 0; i < 24; i++) {
          c.beginPath();
          c.arc(r() * 64, r() * 64, 2 + r() * 3, 0, 7);
          c.fill();
        }
      }), false) });
      top(holes);
    }
    const wingTex = tx(cnv(256, 128, (c) => {
      const path = () => {
        c.beginPath();
        c.moveTo(4, 30);
        c.quadraticCurveTo(120, 0, 250, 8);
        c.lineTo(222, 52);
        c.quadraticCurveTo(206, 44, 192, 62);
        c.quadraticCurveTo(170, 52, 150, 78);
        c.quadraticCurveTo(124, 66, 104, 96);
        c.quadraticCurveTo(70, 84, 40, 112);
        c.quadraticCurveTo(20, 70, 4, 30);
        c.closePath();
      };
      c.shadowColor = "#cfe0ff";
      c.shadowBlur = 10;
      c.strokeStyle = "#e8f0ff";
      c.lineWidth = 4;
      path();
      c.stroke();
      c.shadowBlur = 0;
      const g = c.createLinearGradient(0, 0, 256, 0);
      g.addColorStop(0, "rgba(20,10,40,0.95)");
      g.addColorStop(1, "rgba(40,30,80,0.55)");
      c.fillStyle = g;
      path();
      c.fill();
      c.strokeStyle = "rgba(200,215,255,0.45)";
      c.lineWidth = 2;
      for (const [x, y] of [[222, 52], [192, 62], [150, 78], [104, 96]]) {
        c.beginPath();
        c.moveTo(8, 30);
        c.lineTo(x, y);
        c.stroke();
      }
    }), true);
    const wingM = new THREE2.MeshBasicMaterial({ map: wingTex, transparent: true, opacity: 0, depthWrite: false, side: THREE2.DoubleSide, toneMapped: false });
    const back = Math.min(P.sp1.z, P.hip.z) - 0.16, wy = P.sp1.clone().lerp(P.neck, 0.6).y;
    for (const sx of [-1, 1]) {
      const inner = pivot(new THREE2.Vector3(sx * 0.06, wy, back), "sp1", sx, "wing");
      const w = new THREE2.Mesh(new THREE2.PlaneGeometry(0.9, 0.45), wingM);
      w.position.set(sx * 0.45, -0.06, 0);
      w.scale.x = sx;
      inner.add(w);
    }
    capes.wingM = wingM;
  } else if (who2 === "adz" && !real) {
    legs(STD2({ color: "#111114", roughness: 0.85 }), 0.98);
    boots("#0c0c0e");
    const leather = STD2({ color: "#120d0b", roughness: 0.32, metalness: 0.15, side: THREE2.DoubleSide });
    const coatOpen = leather.clone();
    coatOpen.alphaMap = tx(cnv(64, 64, (c) => {
      c.fillStyle = "#fff";
      c.fillRect(0, 0, 64, 64);
      c.fillStyle = "#000";
      c.fillRect(26, 0, 12, 64);
    }), false);
    coatOpen.alphaTest = 0.5;
    limb(V(P.hip, 0, 0.1), V(P.neck, 0, -0.04), 0.205, 0.198, coatOpen, "sp1");
    const ankle = Math.min(P.lFoot.y, P.rFoot.y) + 0.06;
    const skirt = new THREE2.Mesh(new THREE2.CylinderGeometry(0.21, 0.32, P.hip.y + 0.1 - ankle, 16, 1, true, Math.PI * 0.08, Math.PI * 1.84), leather);
    const sTop = P.hip.y + 0.1;
    skirt.position.set(0, -(sTop - ankle) / 2, 0);
    skirt.castShadow = true;
    pivot(new THREE2.Vector3(P.hip.x, sTop, P.hip.z), "hip", 0, "coat").add(skirt);
    for (const s of ["l", "r"]) {
      limb(P[s + "Arm"], P[s + "Fore"], 0.118, 0.1, leather, s + "Arm");
      limb(P[s + "Fore"], P[s + "Fore"].clone().lerp(P[s + "Hand"], 0.85), 0.1, 0.088, leather, s + "Fore");
    }
    if (P.hf && bone.head) {
      const face = tx(cnv(64, 64, (c) => {
        c.fillStyle = "#f4f2ee";
        c.beginPath();
        c.ellipse(32, 30, 26, 30, 0, 0, 7);
        c.fill();
        c.fillStyle = "#0a0a0c";
        for (const x of [20, 44]) {
          c.beginPath();
          c.ellipse(x, 26, 8, 9, 0, 0, 7);
          c.fill();
        }
        c.beginPath();
        c.moveTo(32, 34);
        c.lineTo(28, 42);
        c.lineTo(36, 42);
        c.fill();
        c.fillRect(18, 50, 28, 2);
        for (let x = 20; x < 46; x += 5) c.fillRect(x, 46, 1.5, 9);
      }));
      const paint = new THREE2.Mesh(new THREE2.PlaneGeometry(0.15, 0.17), STD2({ map: face, transparent: true, alphaTest: 0.3, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -2 }));
      paint.position.copy(V(P.hf, 0, 0, 0.012));
      put(paint, "head");
    }
  }
  let k = 0, t = 0;
  const hq = new THREE2.Quaternion(), wpos = (o) => o.getWorldPosition(new THREE2.Vector3());
  const aim = (b, c, dirLocal, amt) => {
    if (!b || !c) return;
    holder.updateMatrixWorld(true);
    holder.getWorldQuaternion(hq);
    const d = wpos(c).sub(wpos(b)).normalize(), tgt = dirLocal.clone().normalize().applyQuaternion(hq);
    const q2 = new THREE2.Quaternion().slerp(new THREE2.Quaternion().setFromUnitVectors(d, tgt), amt);
    const bw = b.getWorldQuaternion(new THREE2.Quaternion()), pw = b.parent.getWorldQuaternion(new THREE2.Quaternion());
    b.quaternion.copy(pw.invert().multiply(q2.multiply(bw)));
    b.updateMatrixWorld(true);
  };
  const sgn = Math.sign(P.lArm.x) || 1;
  holder.userData.capes = capes;
  holder.userData.capeK = () => k;
  holder.capeAir = (dt, air) => {
    t += dt;
    k += ((air ? 1 : 0) - k) * Math.min(1, dt * (air ? 7 : 10));
    const sway = Math.sin(t * 9) * 0.08;
    for (const c of capes) {
      if (c.kind === "tail") {
        c.inner.rotation.set(0.1 + k * 1.05 + sway * (1 - k * 0.6), c.sx * k * 1.45, c.sx * (0.04 + k * 0.25));
        c.inner.scale.set(1 + k * 0.9, 1 + k * 0.45, 1);
      } else if (c.kind === "wing") {
        const s = 0.05 + k * 0.95;
        c.inner.scale.set(s, s, s);
        c.inner.rotation.set(0, c.sx * (1.15 - k * 0.5), c.sx * (0.35 - k * 0.25 + Math.sin(t * 14) * 0.12 * k));
        c.inner.visible = k > 0.03;
      } else {
        c.inner.rotation.set(k * 0.75 + sway * 0.4, 0, 0);
        c.inner.scale.set(1 + k * 0.55, 1 - k * 0.08, 1 + k * 0.9);
      }
    }
    if (capes.wingM) capes.wingM.opacity = Math.min(1, k * 1.3);
    const ja = holder.userData.jumpAct;
    if (ja) {
      if (!ja.isRunning()) {
        ja.play();
        ja.setEffectiveWeight(0);
      }
      ja.setEffectiveWeight(k);
      ja.time = ja.getClip().duration * 0.45;
      ja.paused = true;
      if (holder.userData.act) holder.userData.act.setEffectiveWeight(1 - k);
      if (k > 0.02 && !air && holder.userData.mixer) holder.userData.mixer.update(0);
      if (air && holder.userData.mixer) holder.userData.mixer.update(0);
      return;
    }
    if (k > 0.02) {
      const mx = holder.userData.mixer;
      if (mx) {
        if (air) mx.setTime(0.32);
        else mx.update(0);
      }
      for (const [s, sx] of [["l", sgn], ["r", -sgn]]) {
        const dir = new THREE2.Vector3(sx * 0.75, -0.25, -0.6);
        aim(bone[s + "Arm"], bone[s + "Fore"], dir, k);
        aim(bone[s + "Fore"], bone[s + "Hand"], dir, k);
      }
    }
  };
}

// src/music.js
var KEY = "henshaws_music";
var on = (() => {
  try {
    return localStorage.getItem(KEY) !== "off";
  } catch (e) {
    return true;
  }
})();
var ac2 = null;
var master = null;
var bus = null;
var timer = 0;
var playing = false;
var paused = false;
var level = 0;
var step = 0;
var nextT = 0;
var noiseBuf = null;
var BPM = 172;
var S16 = 60 / BPM / 4;
var SWING = 0.17;
var hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
var BARS = [{ r: 40, t: [40, 43, 47, 50] }, { r: 36, t: [36, 40, 43, 46] }, { r: 33, t: [33, 36, 40, 43] }, { r: 35, t: [35, 39, 42, 45] }];
var STAB = [[64, 67, 71, 74], [64, 67, 70, 76], [60, 64, 67, 72], [63, 66, 69, 72]];
function ensure() {
  if (ac2) return true;
  ac2 = audio();
  if (!ac2) return false;
  master = ac2.createGain();
  master.gain.value = 0;
  master.connect(ac2.destination);
  bus = ac2.createGain();
  bus.gain.value = 1;
  bus.connect(master);
  noiseBuf = ac2.createBuffer(1, ac2.sampleRate, ac2.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return true;
}
function env(g, t, a, peak, dec) {
  g.gain.setValueAtTime(1e-4, t);
  g.gain.linearRampToValueAtTime(peak, t + a);
  g.gain.exponentialRampToValueAtTime(1e-4, t + a + dec);
}
function bass(t, m) {
  const o = ac2.createOscillator(), o2 = ac2.createOscillator(), f = ac2.createBiquadFilter(), g = ac2.createGain();
  o.type = "triangle";
  o2.type = "square";
  o.frequency.value = hz(m);
  o2.frequency.value = hz(m);
  f.type = "lowpass";
  f.frequency.value = 700;
  f.Q.value = 2;
  const g2 = ac2.createGain();
  g2.gain.value = 0.18;
  o2.connect(g2);
  g2.connect(f);
  o.connect(f);
  f.connect(g);
  g.connect(bus);
  env(g, t, 6e-3, 0.5, 0.32);
  o.start(t);
  o2.start(t);
  o.stop(t + 0.4);
  o2.stop(t + 0.4);
}
function noise(t, dur, type, freq, peak, q2 = 0.8) {
  const s = ac2.createBufferSource(), f = ac2.createBiquadFilter(), g = ac2.createGain();
  s.buffer = noiseBuf;
  f.type = type;
  f.frequency.value = freq;
  f.Q.value = q2;
  s.connect(f);
  f.connect(g);
  g.connect(bus);
  env(g, t, 4e-3, peak, dur);
  s.start(t, Math.random() * 0.5);
  s.stop(t + dur + 0.05);
}
var ride = (t, acc) => noise(t, acc ? 0.22 : 0.12, "highpass", 7e3, acc ? 0.09 : 0.05);
var brush = (t) => noise(t, 0.18, "bandpass", 2600, 0.14, 0.6);
var kick = (t) => {
  const o = ac2.createOscillator(), g = ac2.createGain();
  o.frequency.setValueAtTime(110, t);
  o.frequency.exponentialRampToValueAtTime(45, t + 0.12);
  o.connect(g);
  g.connect(bus);
  env(g, t, 3e-3, 0.35, 0.16);
  o.start(t);
  o.stop(t + 0.2);
};
function stab(t, notes, len = 0.16) {
  const f = ac2.createBiquadFilter(), g = ac2.createGain();
  f.type = "lowpass";
  f.Q.value = 3;
  f.frequency.setValueAtTime(3800, t);
  f.frequency.exponentialRampToValueAtTime(900, t + len + 0.1);
  f.connect(g);
  g.connect(bus);
  env(g, t, 0.012, 0.11, len + 0.12);
  for (const m of notes) for (const det of [-7, 7]) {
    const o = ac2.createOscillator();
    o.type = "sawtooth";
    o.frequency.value = hz(m);
    o.detune.value = det;
    o.connect(f);
    o.start(t);
    o.stop(t + len + 0.3);
  }
}
function walk(bar, beat) {
  const b = BARS[bar], nxt = BARS[(bar + 1) % 4].r;
  return beat === 0 ? b.r : beat === 1 ? b.t[1 + (step >> 6) % 2] : beat === 2 ? b.t[2] : nxt + (bar % 2 ? 1 : -1);
}
function schedule() {
  if (!playing || paused) return;
  while (nextT < ac2.currentTime + 0.14) {
    const s16 = step % 16, bar = (step >> 4) % 4, beat = s16 >> 2, off = s16 % 4, swing = off === 2 ? SWING * S16 * 2 : 0, t = nextT + swing;
    if (off === 0) bass(t, walk(bar, beat));
    if (off === 0 || off === 2) {
      if (off === 0 || beat % 2 === 1) ride(t, off === 0 && beat % 2 === 1);
    }
    if (level >= 1 && off === 0 && beat % 2 === 1) brush(t);
    if (level >= 2 && off === 0 && beat === 0 && bar % 2 === 0) kick(t);
    if (level >= 2 && (bar === 1 || bar === 3) && (beat === 1 && off === 2 || beat === 3 && off === 0)) stab(t, STAB[bar]);
    if (level >= 3 && beat === 3 && off === 2) stab(t, STAB[(bar + 1) % 4].map((m) => m + 0), 0.1);
    if (level >= 3 && bar === 3 && beat === 2 && off === 0) stab(t, STAB[bar].map((m) => m + 12), 0.08);
    nextT += S16;
    step++;
  }
}
function fade(to, secs) {
  if (!master) return;
  const t = ac2.currentTime;
  master.gain.cancelScheduledValues(t);
  master.gain.setValueAtTime(master.gain.value, t);
  master.gain.linearRampToValueAtTime(to, t + secs);
}
var music = {
  init() {
    window.__duck = () => music.duck();
  },
  get on() {
    return on;
  },
  toggle() {
    on = !on;
    try {
      localStorage.setItem(KEY, on ? "on" : "off");
    } catch (e) {
    }
    if (!on) this.stop();
    return on;
  },
  start() {
    if (!on || playing || !ensure()) return;
    if (ac2.state === "suspended") ac2.resume();
    playing = true;
    paused = false;
    level = 0;
    step = 0;
    nextT = ac2.currentTime + 0.08;
    fade(0.55, 0.8);
    clearInterval(timer);
    timer = setInterval(schedule, 25);
  },
  stop() {
    if (!playing) return;
    playing = false;
    clearInterval(timer);
    fade(0, 0.25);
  },
  setPaused(p) {
    if (!playing || p === paused) return;
    paused = p;
    if (p) fade(0, 0.12);
    else {
      nextT = ac2.currentTime + 0.05;
      fade(0.55, 0.3);
    }
  },
  setLevel(l) {
    level = Math.max(0, Math.min(3, l | 0));
  },
  hit() {
    if (!ensure()) return 0;
    if (ac2.state === "suspended") ac2.resume();
    let t = ac2.currentTime + 0.03;
    if (playing) {
      const e8 = S16 * 2;
      t = Math.max(t, nextT);
      const k = Math.ceil((t - (nextT - step % 2 * S16)) / e8);
      t = nextT - step % 2 * S16 + k * e8;
      if (t < ac2.currentTime + 0.02) t += e8;
    } else {
      master.gain.cancelScheduledValues(ac2.currentTime);
      master.gain.setValueAtTime(on ? 0.55 : 0, ac2.currentTime);
    }
    playing = false;
    clearInterval(timer);
    if (on) {
      stab(t, [52, 64, 67, 71, 76], 0.55);
      stab(t, [40, 59, 62], 0.55);
      kick(t);
      noise(t, 0.6, "highpass", 5e3, 0.12);
    }
    master.gain.setValueAtTime(on ? 0.55 : 0, t + 0.5);
    master.gain.linearRampToValueAtTime(0, t + 1.1);
    return Math.max(0, t - ac2.currentTime);
  },
  duck() {
    if (!bus || !playing) return;
    const t = ac2.currentTime;
    bus.gain.cancelScheduledValues(t);
    bus.gain.setValueAtTime(0.45, t);
    bus.gain.linearRampToValueAtTime(1, t + 0.35);
  },
  get playing() {
    return playing && !paused;
  }
};

// src/l2_bus.js
var GOTH = [["BLACK BOOTS", "boots", 2], ["BLACK PVC TROUSERS", "pvc", 2], ["BLACK T-SHIRT", "tee", 1], ["BLACK TRENCH COAT", "trench", 2], ["TOP WITH HOLES", "holes", 1], ["EYELINER", "eyeliner", 1], ["BLACK LIPSTICK", "lipstick", 1], ["NAIL POLISH", "polish", 1]];
var NAFF = [["FOOTBALL SHIRT", "football", -2], ["SMART SHIRT", "smart", -1], ["COLOURFUL T-SHIRT", "colour", -1], ["CHRISTMAS JUMPER", "jumper", -1]];
var NEED = 10;
var NICK = { adam: "ADAM IS\u2026 GOTH BOY!", nathan: "NATHAN IS\u2026 GOTH NAT!", adz: "HAIRY ADAM IS\u2026 GOTH HAIRY ADAM!" };
var STOPS = ["ELEPHANT & CASTLE", "WATERLOO", "ALDWYCH", "HOLBORN", "EUSTON ROAD", "KING\u2019S CROSS"];
var JOURNEY = 62;
function clothTex(kind, rim) {
  const base = clothCanvas(kind);
  if (!rim) return tex(base);
  return tex(canvas(128, (g) => {
    g.clearRect(0, 0, 128, 128);
    const sil = canvas(128, (s) => {
      s.drawImage(base, 0, 0);
      s.globalCompositeOperation = "source-in";
      s.fillStyle = "#dfe6ff";
      s.fillRect(0, 0, 128, 128);
    });
    g.save();
    g.translate(64, 64);
    g.scale(0.86, 0.86);
    g.translate(-64, -64);
    for (let a = 0; a < 12; a++) g.drawImage(sil, Math.cos(a / 12 * Math.PI * 2) * 4, Math.sin(a / 12 * Math.PI * 2) * 4);
    g.drawImage(base, 0, 0);
    g.restore();
  }));
}
function clothCanvas(kind) {
  return canvas(128, (g) => {
    g.clearRect(0, 0, 128, 128);
    g.lineJoin = "round";
    const shirt = (col, long, deco) => {
      g.fillStyle = col;
      g.beginPath();
      g.moveTo(40, 8);
      g.lineTo(88, 8);
      g.lineTo(122, 30);
      g.lineTo(110, 50);
      g.lineTo(94, 40);
      g.lineTo(94, long);
      g.lineTo(34, long);
      g.lineTo(34, 40);
      g.lineTo(18, 50);
      g.lineTo(6, 30);
      g.closePath();
      g.fill();
      if (deco) deco();
    };
    if (kind === "coat") shirt("#141418", 124, () => {
      g.fillStyle = "#2a2a34";
      for (let y = 30; y < 110; y += 16) g.fillRect(60, y, 8, 6);
      g.fillStyle = "#000";
      g.fillRect(63, 12, 2, 112);
    });
    if (kind === "trench") {
      g.fillStyle = "#0d0d10";
      g.beginPath();
      g.moveTo(40, 6);
      g.lineTo(88, 6);
      g.lineTo(122, 28);
      g.lineTo(112, 92);
      g.lineTo(98, 90);
      g.lineTo(100, 124);
      g.lineTo(28, 124);
      g.lineTo(30, 90);
      g.lineTo(16, 92);
      g.lineTo(6, 28);
      g.closePath();
      g.fill();
      g.fillStyle = "#2c2c34";
      g.fillRect(30, 62, 70, 8);
      g.fillStyle = "#8a8a96";
      g.fillRect(60, 60, 10, 12);
      g.strokeStyle = "#26262e";
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(64, 10);
      g.lineTo(64, 124);
      g.moveTo(48, 6);
      g.lineTo(60, 40);
      g.moveTo(80, 6);
      g.lineTo(68, 40);
      g.stroke();
      g.fillStyle = "#3a3a44";
      for (const y of [24, 40, 80, 100]) {
        g.fillRect(52, y, 5, 5);
        g.fillRect(71, y, 5, 5);
      }
    }
    if (kind === "lipstick") {
      g.save();
      g.translate(64, 70);
      g.rotate(-0.35);
      g.fillStyle = "#0a0a0c";
      g.fillRect(-16, -10, 32, 56);
      g.fillStyle = "#9a9aa6";
      g.fillRect(-16, -16, 32, 8);
      g.fillStyle = "#1a0a1a";
      g.beginPath();
      g.moveTo(-11, -16);
      g.lineTo(11, -16);
      g.lineTo(11, -44);
      g.lineTo(-11, -34);
      g.closePath();
      g.fill();
      g.restore();
      g.fillStyle = "#120612";
      g.beginPath();
      g.ellipse(30, 22, 20, 9, 0, 0, 7);
      g.fill();
    }
    if (kind === "tee") shirt("#111", 96, () => {
      g.fillStyle = "#e8e8e8";
      g.font = "bold 22px Georgia";
      g.textAlign = "center";
      g.fillText("\u2620", 64, 60);
      g.font = "bold 11px Georgia";
      g.fillText("TOUR \u201905", 64, 80);
    });
    if (kind === "jumper") shirt("#c81a2a", 100, () => {
      g.fillStyle = "#f0f0f0";
      for (let x = 40; x < 92; x += 12) g.fillRect(x, 50, 6, 6);
      g.fillStyle = "#2a8a3a";
      g.beginPath();
      g.moveTo(64, 60);
      g.lineTo(78, 88);
      g.lineTo(50, 88);
      g.fill();
    });
    if (kind === "boots") {
      for (const x of [20, 70]) {
        g.fillStyle = "#0c0c0e";
        g.fillRect(x, 6, 30, 90);
        g.fillRect(x, 80, 46, 30);
        g.fillStyle = "#4a4a50";
        g.fillRect(x, 108, 46, 10);
        for (let y = 14; y < 80; y += 12) g.fillRect(x + 4, y, 22, 3);
      }
    }
    if (kind === "choker") {
      g.strokeStyle = "#d8d8e8";
      g.lineWidth = 10;
      g.beginPath();
      g.ellipse(64, 50, 40, 30, 0, 0, Math.PI * 2);
      g.stroke();
      g.fillStyle = "#d8d8e8";
      g.beginPath();
      g.moveTo(64, 78);
      g.lineTo(76, 96);
      g.lineTo(64, 116);
      g.lineTo(52, 96);
      g.fill();
    }
    if (kind === "gloves") {
      g.strokeStyle = "#1a1a1a";
      g.lineWidth = 3;
      for (const x of [16, 70]) {
        g.save();
        g.beginPath();
        g.rect(x, 30, 40, 60);
        for (let f = 0; f < 4; f++) g.rect(x + f * 10 + 1, 4, 8, 30);
        g.clip();
        for (let k = -120; k < 120; k += 8) {
          g.beginPath();
          g.moveTo(x + k, 0);
          g.lineTo(x + k + 120, 120);
          g.stroke();
          g.beginPath();
          g.moveTo(x + k + 120, 0);
          g.lineTo(x + k, 120);
          g.stroke();
        }
        g.restore();
      }
    }
    if (kind === "pvc") {
      g.fillStyle = "#08080a";
      g.beginPath();
      g.moveTo(28, 6);
      g.lineTo(100, 6);
      g.lineTo(106, 122);
      g.lineTo(72, 122);
      g.lineTo(64, 46);
      g.lineTo(56, 122);
      g.lineTo(22, 122);
      g.closePath();
      g.fill();
      g.strokeStyle = "rgba(200,220,255,0.7)";
      g.lineWidth = 4;
      for (const x of [36, 88]) {
        g.beginPath();
        g.moveTo(x, 20);
        g.lineTo(x + (x < 64 ? -4 : 4), 116);
        g.stroke();
      }
      g.fillStyle = "#888";
      g.fillRect(28, 6, 72, 6);
    }
    if (kind === "holes") shirt("#141416", 100, () => {
      g.globalCompositeOperation = "destination-out";
      for (let i = 0; i < 14; i++) {
        g.beginPath();
        g.arc(40 + i * 23 % 50, 28 + i * 37 % 64, 3 + i % 3 * 3, 0, 7);
        g.fill();
      }
      g.globalCompositeOperation = "source-over";
    });
    if (kind === "battle") shirt("#1a1c18", 100, () => {
      g.strokeStyle = "#2a2a2a";
      g.lineWidth = 9;
      g.beginPath();
      g.moveTo(36, 14);
      g.lineTo(92, 96);
      g.moveTo(92, 14);
      g.lineTo(36, 96);
      g.stroke();
      g.fillStyle = "#cfd4dc";
      for (const [x, y] of [[64, 55], [46, 30], [82, 30], [46, 80], [82, 80]]) g.fillRect(x - 6, y - 5, 12, 10);
      for (let x = 40; x < 92; x += 8) g.fillRect(x, 8, 3, 3);
    });
    if (kind === "eyeliner") {
      g.save();
      g.translate(64, 64);
      g.rotate(-0.7);
      g.fillStyle = "#111";
      g.fillRect(-12, -56, 24, 90);
      g.fillStyle = "#c0c0c8";
      g.fillRect(-12, 30, 24, 10);
      g.fillStyle = "#000";
      g.beginPath();
      g.moveTo(-12, 40);
      g.lineTo(12, 40);
      g.lineTo(0, 62);
      g.fill();
      g.restore();
      g.fillStyle = "#000";
      g.font = "bold 26px Georgia";
      g.fillText("\u2727", 92, 30);
    }
    if (kind === "mask") {
      g.fillStyle = "#f4f0e6";
      g.beginPath();
      g.ellipse(46, 50, 36, 40, 0, 0, Math.PI * 2);
      g.fill();
      g.beginPath();
      g.moveTo(66, 44);
      g.lineTo(124, 86);
      g.lineTo(62, 76);
      g.fill();
      g.fillStyle = "#000";
      for (const x of [34, 58]) {
        g.beginPath();
        g.ellipse(x, 40, 8, 6, 0, 0, 7);
        g.fill();
      }
      g.strokeStyle = "#b08a30";
      g.lineWidth = 3;
      g.beginPath();
      g.ellipse(46, 50, 36, 40, 0, 0, Math.PI * 2);
      g.stroke();
    }
    if (kind === "polish") {
      g.fillStyle = "#0a0a0c";
      g.beginPath();
      g.roundRect(34, 50, 60, 66, 14);
      g.fill();
      g.fillStyle = "#c0c0c8";
      g.fillRect(52, 14, 24, 38);
      g.fillStyle = "rgba(255,255,255,0.4)";
      g.fillRect(42, 60, 8, 44);
      g.fillStyle = "#ff3fa4";
      g.font = "bold 14px Arial";
      g.textAlign = "center";
      g.fillText("NOIR", 64, 90);
    }
    if (kind === "football") shirt("#e01a1a", 100, () => {
      g.fillStyle = "#ffffff";
      g.fillRect(34, 40, 60, 10);
      g.fillRect(6, 30, 16, 10);
      g.fillRect(106, 30, 16, 10);
      g.font = "bold 34px Arial";
      g.textAlign = "center";
      g.fillText("10", 64, 88);
    });
    if (kind === "smart") shirt("#f4f6fa", 104, () => {
      g.fillStyle = "#c8d0e0";
      g.beginPath();
      g.moveTo(48, 8);
      g.lineTo(64, 24);
      g.lineTo(80, 8);
      g.fill();
      g.fillStyle = "#2050c0";
      g.beginPath();
      g.moveTo(60, 20);
      g.lineTo(68, 20);
      g.lineTo(72, 80);
      g.lineTo(64, 92);
      g.lineTo(56, 80);
      g.fill();
    });
    if (kind === "colour") shirt("#30c0ff", 96, () => {
      ["#ff3030", "#ffa020", "#ffe020", "#30d040", "#3080ff", "#a040ff"].forEach((c, i) => {
        g.fillStyle = c;
        g.fillRect(34, 30 + i * 10, 60, 10);
      });
    });
    if (kind === "pants") {
      g.fillStyle = "#ff7ac0";
      g.beginPath();
      g.moveTo(14, 20);
      g.lineTo(114, 20);
      g.lineTo(100, 90);
      g.lineTo(76, 70);
      g.lineTo(52, 70);
      g.lineTo(28, 90);
      g.fill();
      g.fillStyle = "#fff";
      for (let i = 0; i < 12; i++) {
        g.beginPath();
        g.arc(24 + i * 29 % 80, 30 + i * 17 % 40, 4, 0, 7);
        g.fill();
      }
    }
    if (kind === "socks") {
      for (const x of [24, 72]) for (let y = 4; y < 110; y += 12) {
        g.fillStyle = y / 12 % 2 < 1 ? "#ffd23f" : "#30a0ff";
        g.fillRect(x, y, 28, 12);
        if (y > 80) g.fillRect(x + 20, y, 20, 12);
      }
    }
    if (kind === "yfronts") {
      g.fillStyle = "#f4f0e8";
      g.beginPath();
      g.moveTo(14, 20);
      g.lineTo(114, 20);
      g.lineTo(104, 90);
      g.lineTo(76, 74);
      g.lineTo(52, 74);
      g.lineTo(24, 90);
      g.fill();
      g.strokeStyle = "#9ab";
      g.lineWidth = 4;
      g.beginPath();
      g.moveTo(64, 30);
      g.lineTo(54, 66);
      g.moveTo(64, 30);
      g.lineTo(74, 66);
      g.stroke();
    }
  });
}
var l2_bus_default = { async start(ctx) {
  controls("joy");
  const scene2 = new THREE.Scene();
  scene2.background = new THREE.Color("#080a18");
  scene2.fog = new THREE.Fog("#080a18", 12, 60);
  const camera2 = new THREE.PerspectiveCamera(60, 1, 0.05, 150);
  scene2.add(new THREE.HemisphereLight("#8090c0", "#201818", 0.6));
  const moon = new THREE.DirectionalLight("#a8b8ff", 0.8);
  moon.position.set(6, 12, 4);
  moon.castShadow = true;
  Object.assign(moon.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8 });
  scene2.add(moon);
  const bus2 = new THREE.Group();
  scene2.add(bus2);
  const red = STD({ color: "#c8141e", roughness: 0.35, metalness: 0.15, envMapIntensity: 0.6 });
  box(10, 2.1, 2.5, red, 0, -3.18, 0, bus2);
  for (const z2 of [-1.22, 1.22]) {
    box(10, 0.04, 0.02, red, 0, -2.12, z2, bus2);
    box(9.2, 0.8, 0.02, GLOW("#ffe8c0", 0.9), 0.2, -3, z2 * 1.03, bus2).castShadow = false;
    box(10, 0.7, 0.06, red, 0, -1.78, z2, bus2);
    box(10, 0.3, 0.06, red, 0, -0.18, z2, bus2);
    for (let x = -5; x <= 5; x += 1.25) box(0.08, 1, 0.07, red, x, -0.9, z2, bus2);
    const gl = box(10, 1, 0.02, new THREE.MeshStandardMaterial({ color: "#304050", transparent: true, opacity: 0.15, roughness: 0.05 }), 0, -0.9, z2, bus2);
    gl.castShadow = false;
  }
  box(0.06, 2.1, 2.5, red, -5, -1.05, 0, bus2);
  box(0.06, 2.1, 2.5, red, 5, -1.05, 0, bus2);
  const roofM = box(10, 0.06, 2.5, STD({ color: "#b01018", roughness: 0.5 }), 0, -0.03, 0, bus2);
  roofM.visible = false;
  box(9.9, 0.06, 2.4, STD({ color: "#1a2238", roughness: 0.8 }), 0, -2.13, 0, bus2);
  const moq = tex(canvas(64, (g) => {
    g.fillStyle = "#1a2a6a";
    g.fillRect(0, 0, 64, 64);
    for (let i = 0; i < 40; i++) {
      g.fillStyle = ["#d02040", "#f0c020", "#30a0c0"][i % 3];
      g.fillRect(rnd() * 64, rnd() * 64, 6, 2);
    }
  }));
  const seatM = STD({ map: moq, roughness: 0.9 }), poleM = STD({ color: "#f0c020", roughness: 0.3, metalness: 0.5 });
  const IN = new World();
  const F = -2.1;
  IN.add(-6, F, -2, 6, F + 3, -1.19);
  IN.add(-6, F, 1.19, 6, F + 3, 2);
  IN.add(-6, F, -2, -4.97, F + 3, 2);
  IN.add(4.97, F, -2, 6, F + 3, 2);
  for (let x = -4; x <= 3.4; x += 0.85) for (const sd of [-1, 1]) {
    const zc = sd * 0.82;
    box(0.45, 0.42, 0.72, seatM, x, F + 0.21, zc, bus2);
    box(0.1, 0.5, 0.72, seatM, x - 0.24, F + 0.62, zc, bus2);
    IN.add(x - 0.3, F, zc - 0.36, x + 0.25, F + 0.9, zc + 0.36);
  }
  for (let x = -3.6; x <= 3.6; x += 2.4) cyl(0.025, 0.025, 2.1, poleM, x, F + 1.05, 0.38, bus2);
  const ladder = new THREE.Group();
  for (const zz of [-0.25, 0.25]) cyl(0.025, 0.025, 2.1, STD({ color: "#ccc", metalness: 0.8 }), 0, 1.05, zz, ladder);
  for (let k = 0; k < 6; k++) {
    const r = cyl(0.02, 0.02, 0.5, STD({ color: "#ccc", metalness: 0.8 }), 0, 0.2 + k * 0.35, 0, ladder);
    r.rotation.x = Math.PI / 2;
  }
  ladder.position.set(4.75, F, 0);
  bus2.add(ladder);
  {
    const ext = new THREE.Group(), lm = STD({ color: "#d8dce2", metalness: 0.8, roughness: 0.3 });
    for (const zz of [-0.24, 0.24]) cyl(0.022, 0.022, 4.3, lm, 0, -2.15, zz, ext);
    for (let k = 0; k < 14; k++) {
      const r = cyl(0.018, 0.018, 0.48, lm, 0, -4.1 + k * 0.3, 0, ext);
      r.rotation.x = Math.PI / 2;
    }
    ext.position.set(5.1, 0, 0);
    bus2.add(ext);
  }
  const hatchSign = sign("ROOF HATCH \u25B2", "#39ff7a", 1, 0.18, "bold 54px Arial");
  hatchSign.position.set(4.9, F + 1.7, 0);
  hatchSign.rotation.y = -Math.PI / 2;
  bus2.add(hatchSign);
  const hatchGlow = new THREE.PointLight("#39ff7a", 3, 3, 1.5);
  hatchGlow.position.set(4.6, F + 1.6, 0);
  bus2.add(hatchGlow);
  for (let x = -3.5; x <= 3.5; x += 3.5) {
    const l = new THREE.PointLight("#dfe8ff", 3, 4, 1.4);
    l.position.set(x, -0.4, 0);
    bus2.add(l);
  }
  const dest = sign("73  KING\u2019S CROSS", "#ffb020", 1.7, 0.28, "bold 52px Arial", "#000");
  dest.position.set(-5.03, -0.4, 0);
  dest.rotation.y = -Math.PI / 2;
  bus2.add(dest);
  const head = new THREE.PointLight("#fff0c0", 20, 18, 1.4);
  head.position.set(-6, -3.5, 0);
  bus2.add(head);
  for (const x of [-3.5, 3.2]) for (const z2 of [-1.27, 1.27]) cyl(0.5, 0.5, 0.3, STD({ color: "#111" }), x, -4, z2, bus2).rotation.x = Math.PI / 2;
  const road = new THREE.Mesh(new THREE.PlaneGeometry(200, 30), STD({ color: "#d8dce8", roughness: 0.85 }));
  road.rotation.x = -Math.PI / 2;
  road.position.y = -4.4;
  scene2.add(road);
  const tarmac = new THREE.Mesh(new THREE.PlaneGeometry(200, 7), STD({ color: "#22242c", roughness: 0.6 }));
  tarmac.rotation.x = -Math.PI / 2;
  tarmac.position.y = -4.39;
  scene2.add(tarmac);
  const city = new THREE.Group();
  scene2.add(city);
  const winTex = tex(canvas(64, (g) => {
    g.fillStyle = "#3a2420";
    g.fillRect(0, 0, 64, 128);
    for (let y2 = 0; y2 < 8; y2++) for (let x = 0; x < 4; x++) {
      g.fillStyle = rnd() > 0.5 ? ["#ffcf80", "#ffe8b0", "#9ac0ff"][rnd() * 3 | 0] : "#0c0a10";
      g.fillRect(x * 16 + 4, y2 * 16 + 4, 8, 9);
    }
  }, 128));
  const bMat = STD({ color: "#ffffff", map: winTex, emissive: "#ffffff", emissiveMap: winTex, emissiveIntensity: 0.55, roughness: 0.8 });
  for (let i = 0; i < 26; i++) for (const s of [-1, 1]) {
    const w = 3 + rnd() * 3, h = 8 + rnd() * 10;
    box(w, h, 5, bMat, -70 + i * 5.4, -4.4 + h / 2, s * (8.5 + rnd() * 1.5), city).castShadow = false;
  }
  for (let i = 0; i < 12; i++) for (const s of [-1, 1]) {
    const g = new THREE.Group();
    cyl(0.08, 0.1, 6.5, STD({ color: "#333" }), 0, -1.2, 0, g);
    const hd = new THREE.Mesh(new THREE.SphereGeometry(0.25, 8, 6), GLOW("#ffb060", 2));
    hd.position.set(0, 2, -s * 0.6);
    g.add(hd);
    g.position.set(-70 + i * 11.5, 0, s * 5.5);
    city.add(g);
  }
  const sn = snow(scene2, 30, 1200);
  const things = [];
  let points = 0;
  const worn = [];
  function addLine(x) {
    const g = new THREE.Group();
    g.position.x = x;
    g.dyn = true;
    city.add(g);
    const pts = [];
    for (let k = 0; k <= 24; k++) {
      const z2 = -6 + k * 0.5;
      pts.push(new THREE.Vector3(0, 2.5 - Math.cos((k / 24 - 0.5) * Math.PI) * 0.25, z2));
    }
    g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.025, 4), GLOW("#e8e8f0", 0.9)));
    for (const s of [-1, 1]) cyl(0.06, 0.06, 7, STD({ color: "#3a2a1a" }), 0, -1, s * 6, g);
    const zs = [-0.85, 0, 0.85].sort(() => rnd() - 0.5);
    const wantGoth = rnd() < 0.9;
    zs.forEach((z2, i) => {
      let item;
      if (i === 0 && wantGoth) {
        const fresh = GOTH.filter((q2) => !worn.includes(q2[0]));
        const pool = fresh.length && rnd() < 0.75 ? fresh : GOTH;
        item = pool[rnd() * pool.length | 0];
      } else if (rnd() < 0.6) item = NAFF[rnd() * NAFF.length | 0];
      else return;
      const goth = GOTH.includes(item), m = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), goth ? new THREE.MeshBasicMaterial({ map: clothTex(item[1], true), transparent: true, alphaTest: 0.3, side: THREE.DoubleSide, toneMapped: false }) : new THREE.MeshStandardMaterial({ map: clothTex(item[1]), transparent: true, alphaTest: 0.3, side: THREE.DoubleSide, roughness: 0.9 }));
      const y2 = goth ? 2.05 : 1.15;
      m.position.set(0, y2, z2);
      m.rotation.y = Math.PI / 2;
      g.add(m);
      if (goth) {
        const ring2 = new THREE.Mesh(new THREE.RingGeometry(0.44, 0.48, 32), GLOW("#e8eeff", 1.6));
        ring2.position.set(0.02, y2, z2);
        ring2.rotation.y = Math.PI / 2;
        g.add(ring2);
        m.ring = ring2;
        const back = new THREE.Mesh(new THREE.CircleGeometry(0.5, 32), new THREE.MeshBasicMaterial({ color: "#6a7aa8", transparent: true, opacity: 0.45, depthWrite: false }));
        back.position.set(-0.03, y2, z2);
        back.rotation.y = Math.PI / 2;
        g.add(back);
        const lab = sign(item[0], "#ffffff", 1, 0.13, "bold 46px Arial", "#000000aa");
        lab.position.set(0.04, y2 - 0.56, z2);
        lab.rotation.y = Math.PI / 2;
        g.add(lab);
      }
      for (const pz of [-0.25, 0.25]) box(0.03, 0.08, 0.03, STD({ color: "#f0d020" }), 0, 2.42, z2 + pz, g);
      things.push({ kind: goth ? "goth" : "naff", name: item[0], pts: item[2], mesh: m, grp: g, z: z2, y: y2 });
      if (!goth) {
        const ring2 = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.47, 24), GLOW("#ff3030", 1.2));
        ring2.position.set(0.02, y2, z2);
        ring2.rotation.y = Math.PI / 2;
        g.add(ring2);
        m.ring = ring2;
      }
    });
  }
  function addBridge(x) {
    const g = new THREE.Group();
    g.position.x = x;
    g.dyn = true;
    city.add(g);
    box(2, 1.2, 18, STD({ color: "#3a3a44", roughness: 0.7 }), 0, 1.9, 0, g);
    const s = sign("MIND YOUR HEAD", "#ffd23f", 2.4, 0.4, "bold 54px Arial", "#111");
    s.position.set(1.02, 1.6, 0);
    s.rotation.y = Math.PI / 2;
    g.add(s);
    for (const z2 of [-4, 4]) box(1.4, 6, 1, STD({ color: "#3a3a44" }), 0, -1.4, z2, g);
    things.push({ kind: "bridge", grp: g });
  }
  function addBranch(x) {
    const side = rnd() < 0.5 ? -1 : 1;
    const g = new THREE.Group();
    g.position.x = x;
    g.dyn = true;
    city.add(g);
    const br = cyl(0.08, 0.14, 4, STD({ color: "#3a2618" }), 0, 1, side * 2.4, g);
    br.rotation.x = Math.PI / 2;
    for (let k = 0; k < 5; k++) {
      const tw = cyl(0.015, 0.035, 0.7, STD({ color: "#3a2618" }), 0, 1.25, side * (0.7 + k * 0.55), g);
      tw.rotation.set((rnd() - 0.5) * 0.6, 0, side * (0.5 + rnd() * 0.5));
    }
    things.push({ kind: "branch", grp: g, side });
  }
  const me = await henshaw(ctx.who, 1.6);
  me.position.set(-3.4, F, 0);
  scene2.add(me);
  const REST0 = [];
  if (me.userData.model) me.userData.model.traverse((b) => {
    if (b.isBone) REST0.push([b, b.quaternion.clone()]);
  });
  const walker = new Walker(me, IN, { r: 0.2, h: 1.6, speed: 2.4, camYaw: Math.PI / 2, floorY: F });
  walker.yaw = Math.PI / 2;
  const gearM = (c, shiny) => new THREE.MeshStandardMaterial({ color: c, roughness: shiny ? 0.08 : 0.6, metalness: shiny ? 0.3 : 0.1 });
  const UP2 = new THREE.Vector3(0, 1, 0);
  const limb = (g, a, b, r0, r1, m) => {
    const d = b.clone().sub(a), len = d.length();
    const c = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, len, 12), m);
    c.position.copy(a).addScaledVector(d, 0.5);
    c.quaternion.setFromUnitVectors(UP2, d.normalize());
    g.add(c);
    return c;
  };
  const faceRay = new THREE.Raycaster();
  const faceAt = () => ({ adam: { eye: 0.155, lip: 0.034 }, adz: { eye: 0.158, lip: 0.04 }, nathan: { eye: 0.125, lip: 0.024 } })[ctx.who] || { eye: 0.155, lip: 0.05 };
  function faceZ(x, y2, fallback) {
    me.updateMatrixWorld(true);
    const o = me.localToWorld(new THREE.Vector3(x, y2, 1)), d = me.localToWorld(new THREE.Vector3(x, y2, 0)).sub(o).normalize();
    faceRay.set(o, d);
    faceRay.far = 1.2;
    const meshes = [];
    (me.userData.model || me).traverse((n) => {
      if ((n.isMesh || n.isSkinnedMesh) && !n.userData.gear) {
        if (n.isSkinnedMesh) n.skeleton.update();
        meshes.push(n);
      }
    });
    const h = faceRay.intersectObjects(meshes, false)[0];
    const r = h ? me.worldToLocal(h.point.clone()).z : fallback;
    return r;
  }
  const V = (p, x = 0, y2 = 0, z2 = 0) => p.clone().add(new THREE.Vector3(x, y2, z2));
  const mk = (build) => (P) => {
    const g = new THREE.Group();
    build(g, P);
    g.traverse((n) => {
      if (n.isMesh) {
        n.userData.gear = true;
        n.castShadow = true;
      }
    });
    return g;
  };
  const holesM = () => new THREE.MeshStandardMaterial({ color: "#151517", roughness: 0.9, alphaMap: tex(canvas(64, (c) => {
    c.fillStyle = "#fff";
    c.fillRect(0, 0, 64, 64);
    c.fillStyle = "#000";
    for (let i = 0; i < 22; i++) {
      c.beginPath();
      c.arc(rnd() * 64, rnd() * 64, 2 + rnd() * 3, 0, 7);
      c.fill();
    }
  }), false), alphaTest: 0.5, side: THREE.DoubleSide });
  const SUIT = [
    { name: "BLACK PVC TROUSERS", make: mk((g, P) => {
      const m = ctx.who === "adam" ? new THREE.MeshStandardMaterial({ color: "#e4e8f0", metalness: 0.55, roughness: 0.3, emissive: "#3a3e48", emissiveIntensity: 0.6 }) : gearM("#050506", true);
      for (const s of ["l", "r"]) {
        limb(g, P[s + "Up"], P[s + "Knee"], 0.085, 0.072, m);
        limb(g, P[s + "Knee"], P[s + "Foot"], 0.072, 0.062, m);
      }
      limb(g, V(P.hip, 0, -0.08), V(P.hip, 0, 0.1), 0.17, 0.165, m);
    }) },
    { name: "BLACK BOOTS", make: mk((g, P) => {
      const m = gearM(ctx.who === "nathan" ? "#3a1050" : "#0c0c0e"), sole = gearM("#777", true);
      for (const s of ["l", "r"]) {
        limb(g, P[s + "Knee"].clone().lerp(P[s + "Foot"], 0.5), V(P[s + "Foot"], 0, -0.02), 0.078, 0.085, m);
        limb(g, V(P[s + "Foot"], 0, -0.04), V(P[s + "Toe"], 0, -0.02, 0.03), 0.07, 0.065, m);
        limb(g, V(P[s + "Foot"], 0, -0.085), V(P[s + "Toe"], 0, -0.06, 0.04), 0.075, 0.075, sole);
      }
    }) },
    { name: "TOP WITH HOLES", make: mk((g, P) => {
      const m = holesM();
      limb(g, V(P.hip, 0, 0.04), V(P.neck, 0, -0.02), 0.175, 0.165, m);
      for (const s of ["l", "r"]) limb(g, P[s + "Arm"], P[s + "Fore"], 0.065, 0.058, m);
    }) },
    { name: "BLACK T-SHIRT", make: mk((g, P) => {
      const m = gearM("#0b0b0d");
      limb(g, V(P.hip, 0, 0.02), V(P.neck, 0, -0.02), 0.18, 0.172, m);
      for (const s of ["l", "r"]) limb(g, P[s + "Arm"], P[s + "Arm"].clone().lerp(P[s + "Fore"], 0.45), 0.075, 0.07, m);
    }) },
    { name: "BLACK TRENCH COAT", make: mk((g, P) => {
      const m = new THREE.MeshStandardMaterial({ color: "#0e0e12", roughness: 0.45, metalness: 0.1, side: THREE.DoubleSide });
      limb(g, V(P.hip, 0, 0.1), V(P.neck, 0, -0.04), 0.205, 0.2, m);
      const ank = Math.min(P.lFoot.y, P.rFoot.y) + 0.1, sk = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.34, P.hip.y + 0.1 - ank, 16, 1, true, Math.PI * 0.1, Math.PI * 1.8), m);
      sk.position.set(P.hip.x, (P.hip.y + 0.1 + ank) / 2, P.hip.z);
      g.add(sk);
      for (const s of ["l", "r"]) {
        limb(g, P[s + "Arm"], P[s + "Fore"], 0.08, 0.072, m);
        limb(g, P[s + "Fore"], P[s + "Fore"].clone().lerp(P[s + "Hand"], 0.8), 0.072, 0.066, m);
      }
    }) },
    { name: "EYELINER", make: mk((g, P) => {
      g.userData.face = true;
      const ey = P.head.y + faceAt().eye;
      for (const x of [-0.045, 0.045]) {
        const z2 = faceZ(P.head.x + x, ey, P.hf.z) + 4e-3;
        const b = box(0.04, 9e-3, 0.012, gearM("#000"), P.head.x + x, ey, z2, g);
        b.rotation.z = x > 0 ? -0.3 : 0.3;
        const w = box(0.014, 8e-3, 0.012, gearM("#000"), P.head.x + x * 1.55, ey + 8e-3, z2 - 4e-3, g);
        w.rotation.z = x > 0 ? 0.6 : -0.6;
      }
    }) },
    // on the eyelids, with a little flick
    { name: "BLACK LIPSTICK", make: mk((g, P) => {
      g.userData.face = true;
      const ly = P.head.y + faceAt().lip, e = new THREE.Vector3(P.head.x, ly, faceZ(P.head.x, ly, P.hf.z) + 4e-3);
      box(0.052, 0.011, 0.012, gearM("#0a050a", true), e.x, e.y, e.z, g);
    }) },
    { name: "NAIL POLISH", make: mk((g, P) => {
      for (const s of ["l", "r"]) for (let k = 0; k < 4; k++) {
        const n = new THREE.Mesh(new THREE.SphereGeometry(0.014, 6, 4), gearM("#000", true));
        n.position.copy(V(P[s + "Hand"], (k - 1.5) * 0.014, -0.04));
        g.add(n);
      }
    }) }
  ];
  const fishTex = () => tex(canvas(64, (c) => {
    c.fillStyle = "#f4f4f4";
    c.fillRect(0, 0, 64, 64);
    c.strokeStyle = "#111";
    c.lineWidth = 2;
    for (let k = -64; k < 128; k += 9) {
      c.beginPath();
      c.moveTo(k, 0);
      c.lineTo(k + 64, 64);
      c.stroke();
      c.beginPath();
      c.moveTo(k + 64, 0);
      c.lineTo(k, 64);
      c.stroke();
    }
  }), true, 2, 3);
  const badgeTex = () => tex(canvas(128, (c) => {
    c.clearRect(0, 0, 128, 128);
    c.fillStyle = "#fff";
    c.beginPath();
    c.moveTo(6, 14);
    c.lineTo(122, 14);
    c.lineTo(64, 120);
    c.closePath();
    c.fill();
    c.fillStyle = "#0a0a0c";
    c.beginPath();
    c.moveTo(22, 24);
    c.lineTo(106, 24);
    c.lineTo(64, 102);
    c.closePath();
    c.fill();
    c.fillStyle = "#fff";
    c.font = "bold 54px Georgia";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText("G", 64, 52);
  }));
  let badgeAt = null;
  const EXTRA = ctx.who !== "adam" ? [] : [
    { name: "TAILCOAT", make: mk((g, P) => {
      const m = new THREE.MeshStandardMaterial({ color: "#141416", roughness: 0.7, side: THREE.DoubleSide });
      const bz = P.sp1.z - 0.2;
      limb(g, V(P.hip, 0, 0.12), V(P.neck, 0, -0.05), 0.2, 0.195, new THREE.MeshStandardMaterial({ color: "#141416", roughness: 0.7, side: THREE.DoubleSide, alphaMap: tex(canvas(64, (c) => {
        c.fillStyle = "#fff";
        c.fillRect(0, 0, 64, 64);
        c.fillStyle = "#000";
        c.fillRect(24, 0, 16, 64);
      }), false), alphaTest: 0.5 }));
      for (const sx of [-1, 1]) {
        const tail = new THREE.Mesh(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute([sx * 0.01, P.hip.y + 0.15, bz, sx * 0.19, P.hip.y + 0.15, bz, sx * 0.12, P.lKnee.y - 0.15, bz - 0.04], 3)), m);
        tail.geometry.computeVertexNormals();
        g.add(tail);
      }
      for (const s of ["l", "r"]) limb(g, P[s + "Arm"], s === "r" ? P.rArm.clone().lerp(P.rFore, 0.7) : P.lFore.clone().lerp(P.lHand, 0.8), 0.07, 0.062, m);
    }) },
    { name: "FISHNET CAST", make: mk((g, P) => {
      limb(g, P.rFore.clone().lerp(P.rHand, 0.15), V(P.rHand, 0, 0, 0), 0.058, 0.05, new THREE.MeshStandardMaterial({ map: fishTex(), roughness: 0.6 }));
    }) },
    { name: "THE G!", make: mk((g, P) => {
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.18), new THREE.MeshStandardMaterial({ map: badgeTex(), transparent: true, alphaTest: 0.2, roughness: 0.5, emissive: "#ffffff", emissiveIntensity: 0.25, emissiveMap: badgeTex() }));
      const at = P.sp1.clone().lerp(P.neck, 0.45);
      at.z = Math.max(P.sp1.z, P.neck.z) + 0.215;
      pl.position.copy(at);
      g.add(pl);
      badgeAt = at.clone();
    }) }
  ];
  const BONES2 = { hip: "Hips", sp1: "Spine01", neck: "neck", head: "Head", hf: "headfront", lUp: "LeftUpLeg", lKnee: "LeftLeg", lFoot: "LeftFoot", lToe: "LeftToeBase", rUp: "RightUpLeg", rKnee: "RightLeg", rFoot: "RightFoot", rToe: "RightToeBase", lArm: "LeftArm", lFore: "LeftForeArm", lHand: "LeftHand", rArm: "RightArm", rFore: "RightForeArm", rHand: "RightHand" };
  function starPose() {
    const model = me.userData.model;
    if (me.userData.mixer) me.userData.mixer.setTime(0.12);
    me.updateMatrixWorld(true);
    const bone = (n) => model.getObjectByName(n);
    const wp = (o) => o.getWorldPosition(new THREE.Vector3());
    const hq = me.getWorldQuaternion(new THREE.Quaternion());
    const aim = (bn, cn, dirLocal) => {
      const b = bone(bn), c = bone(cn);
      if (!b || !c) return;
      me.updateMatrixWorld(true);
      const d = wp(c).sub(wp(b)).normalize(), tgt = dirLocal.clone().normalize().applyQuaternion(hq);
      const q2 = new THREE.Quaternion().setFromUnitVectors(d, tgt);
      const bw = b.getWorldQuaternion(new THREE.Quaternion()), pw = b.parent.getWorldQuaternion(new THREE.Quaternion());
      b.quaternion.copy(pw.invert().multiply(q2.multiply(bw)));
      b.updateMatrixWorld(true);
    };
    const la = bone("LeftArm"), sgn = la ? Math.sign(me.worldToLocal(wp(la)).x) || 1 : 1;
    for (const [side, sx] of [["Left", sgn], ["Right", -sgn]]) {
      const arm = new THREE.Vector3(sx * 0.85, 0.55, 0.05);
      aim(side + "Arm", side + "ForeArm", arm);
      aim(side + "ForeArm", side + "Hand", arm);
      const leg = new THREE.Vector3(sx * 0.33, -0.94, 0);
      aim(side + "UpLeg", side + "Leg", leg);
      aim(side + "Leg", side + "Foot", leg);
    }
    me.updateMatrixWorld(true);
    const P = {};
    for (const k in BONES2) {
      const b = bone(BONES2[k]);
      P[k] = b ? me.worldToLocal(wp(b)) : new THREE.Vector3();
    }
    return P;
  }
  const pq = new THREE.Quaternion(), pwq = new THREE.Quaternion(), pbq = new THREE.Quaternion();
  function prone(k) {
    const model = me.userData.model;
    if (!model) return;
    me.updateMatrixWorld(true);
    const bone = (n) => model.getObjectByName(n), wp = (o) => o.getWorldPosition(new THREE.Vector3());
    me.getWorldQuaternion(pq);
    const aim = (bn, cn, d) => {
      const b = bone(bn), c = bone(cn);
      if (!b || !c) return;
      b.parent.updateMatrixWorld(true);
      b.updateMatrixWorld(true);
      const cur = wp(c).sub(wp(b)).normalize(), tgt = d.clone().normalize().applyQuaternion(pq);
      const q2 = new THREE.Quaternion().slerp(new THREE.Quaternion().setFromUnitVectors(cur, tgt), k);
      b.getWorldQuaternion(pbq);
      b.parent.getWorldQuaternion(pwq);
      b.quaternion.copy(pwq.invert().multiply(q2.multiply(pbq)));
      b.updateMatrixWorld(true);
    };
    const la = bone("LeftArm"), sg = la ? Math.sign(me.worldToLocal(wp(la)).x) || 1 : 1, wob = 0;
    for (const [side, sx] of [["Left", sg], ["Right", -sg]]) {
      aim(side + "Arm", side + "ForeArm", new THREE.Vector3(sx * 0.42, 0.9, 0.1));
      aim(side + "ForeArm", side + "Hand", new THREE.Vector3(sx * 0.06, 0.96, 0.14));
      aim(side + "UpLeg", side + "Leg", new THREE.Vector3(sx * 0.14, -0.99, -0.06));
      aim(side + "Leg", side + "Foot", new THREE.Vector3(sx * 0.16, -0.97, -0.18 - Math.pow(Math.max(0, Math.sin(t * 1.7 + sx * 2.1)), 8) * 0.12));
    }
    const head2 = bone("Head") || bone("neck");
    if (head2) {
      head2.rotateX(-0.75 * k);
      head2.rotateY(Math.sin(t * 0.8) * 0.3 * k);
      head2.updateMatrixWorld(true);
    }
  }
  function restPose() {
    for (const [b, q2] of REST0) b.quaternion.copy(q2);
    if (me.refresh) me.refresh();
  }
  function reachPose(k) {
    const model = me.userData.model;
    if (!model || k < 0.01) return;
    me.updateMatrixWorld(true);
    const bone = (n) => model.getObjectByName(n), wp = (o) => o.getWorldPosition(new THREE.Vector3());
    me.getWorldQuaternion(pq);
    const aim = (bn, cn, d) => {
      const b = bone(bn), c = bone(cn);
      if (!b || !c) return;
      b.parent.updateMatrixWorld(true);
      b.updateMatrixWorld(true);
      const cur = wp(c).sub(wp(b)).normalize(), tgt = d.clone().normalize().applyQuaternion(pq);
      const q2 = new THREE.Quaternion().slerp(new THREE.Quaternion().setFromUnitVectors(cur, tgt), k);
      b.getWorldQuaternion(pbq);
      b.parent.getWorldQuaternion(pwq);
      b.quaternion.copy(pwq.invert().multiply(q2.multiply(pbq)));
      b.updateMatrixWorld(true);
    };
    const la = bone("LeftArm"), sg = la ? Math.sign(me.worldToLocal(wp(la)).x) || 1 : 1;
    for (const [side, sx] of [["Left", sg], ["Right", -sg]]) {
      aim(side + "Arm", side + "ForeArm", new THREE.Vector3(sx * 0.35, 0.8, 0.45));
      aim(side + "ForeArm", side + "Hand", new THREE.Vector3(sx * 0.15, 0.9, 0.35));
    }
  }
  function climbPose(ph, k = 1) {
    const model = me.userData.model;
    if (!model) return;
    me.updateMatrixWorld(true);
    const bone = (n) => model.getObjectByName(n), wp = (o) => o.getWorldPosition(new THREE.Vector3());
    me.getWorldQuaternion(pq);
    const aim = (bn, cn, d) => {
      const b = bone(bn), c = bone(cn);
      if (!b || !c) return;
      b.parent.updateMatrixWorld(true);
      b.updateMatrixWorld(true);
      const cur = wp(c).sub(wp(b)).normalize(), tgt = d.clone().normalize().applyQuaternion(pq);
      const q2 = new THREE.Quaternion().slerp(new THREE.Quaternion().setFromUnitVectors(cur, tgt), k);
      b.getWorldQuaternion(pbq);
      b.parent.getWorldQuaternion(pwq);
      b.quaternion.copy(pwq.invert().multiply(q2.multiply(pbq)));
      b.updateMatrixWorld(true);
    };
    const la = bone("LeftArm"), sg = la ? Math.sign(me.worldToLocal(wp(la)).x) || 1 : 1, L = new THREE.Vector3(), mix = (a, b, u) => L.copy(a).lerp(b, u).clone();
    const armUp = new THREE.Vector3(0.18, 0.82, 0.5), foreUp = new THREE.Vector3(0.05, 0.75, 0.62), armDn = new THREE.Vector3(0.32, -0.1, 0.94), foreDn = new THREE.Vector3(0.05, 0.6, 0.8);
    const legUp = new THREE.Vector3(0.1, -0.45, 0.89), shinUp = new THREE.Vector3(0.05, -0.98, 0.1), legDn = new THREE.Vector3(0.1, -0.99, 0.08), shinDn = new THREE.Vector3(0.05, -0.99, -0.08);
    const sx3 = (v, sx) => new THREE.Vector3(v.x * sx, v.y, v.z);
    for (const [side, sx, off] of [["Left", sg, 0], ["Right", -sg, Math.PI]]) {
      const u = 0.5 + 0.5 * Math.sin(ph + off);
      aim(side + "Arm", side + "ForeArm", sx3(mix(armDn, armUp, u), sx));
      aim(side + "ForeArm", side + "Hand", sx3(mix(foreDn, foreUp, u), sx));
      const w = 1 - u;
      aim(side + "UpLeg", side + "Leg", sx3(mix(legDn, legUp, w), sx));
      aim(side + "Leg", side + "Foot", sx3(mix(shinDn, shinUp, w), sx));
    }
    const head2 = bone("Head");
    if (head2) {
      head2.rotateX(-0.35 * k);
      head2.updateMatrixWorld(true);
    }
  }
  const flying = [];
  let gothDone = false, gothT = 0;
  const soloP = gothHenshaw(ctx.who, 1.6).catch(() => null);
  let solo = null;
  soloP.then((m) => solo = m);
  let band = null, bandT = 0, bandCard = null;
  const bandP = Promise.all(["nathan", "adam", "adz"].map((w) => gothHenshaw(w, 1.7).catch(() => null)));
  function powerPose(h, i) {
    const model = h.userData.model, mx = h.userData.mixer;
    if (mx) {
      if (h.userData.act) h.userData.act.setEffectiveWeight(1);
      mx.setTime(0);
    }
    h.updateMatrixWorld(true);
    const bone = (n) => model.getObjectByName(n), wp = (o) => o.getWorldPosition(new THREE.Vector3()), hq = h.getWorldQuaternion(new THREE.Quaternion());
    const aim = (bn, cn, d) => {
      const b = bone(bn), c = bone(cn);
      if (!b || !c) return;
      h.updateMatrixWorld(true);
      const cur = wp(c).sub(wp(b)).normalize(), tgt = d.clone().normalize().applyQuaternion(hq);
      const q2 = new THREE.Quaternion().setFromUnitVectors(cur, tgt);
      const bw = b.getWorldQuaternion(new THREE.Quaternion()), pw = b.parent.getWorldQuaternion(new THREE.Quaternion());
      b.quaternion.copy(pw.invert().multiply(q2.multiply(bw)));
      b.updateMatrixWorld(true);
    };
    const la = bone("LeftArm"), sg = la ? Math.sign(h.worldToLocal(wp(la)).x) || 1 : 1;
    for (const [side, sx] of [["Left", sg], ["Right", -sg]]) {
      if (i === 1) {
        aim(side + "Arm", side + "ForeArm", new THREE.Vector3(sx * 0.75, -0.6, -0.1));
        aim(side + "ForeArm", side + "Hand", new THREE.Vector3(-sx * 0.7, -0.45, 0.35));
      } else if (i === 0) {
        aim(side + "Arm", side + "ForeArm", new THREE.Vector3(sx * 0.3, -0.7, 0.5));
        aim(side + "ForeArm", side + "Hand", new THREE.Vector3(-sx * 0.95, 0.15, 0.2));
      } else {
        aim(side + "Arm", side + "ForeArm", new THREE.Vector3(sx * 0.5, -0.85, 0.05));
        aim(side + "ForeArm", side + "Hand", new THREE.Vector3(sx * 0.35, -0.9, 0.15));
      }
      aim(side + "UpLeg", side + "Leg", new THREE.Vector3(sx * 0.28, -0.96, 0));
      aim(side + "Leg", side + "Foot", new THREE.Vector3(sx * 0.22, -0.97, 0));
    }
    const head2 = bone("Head");
    if (head2) {
      head2.rotateX(-0.12);
    }
  }
  let mate = null;
  try {
    mate = await henshaw(ctx.who === "nathan" ? "adz" : "nathan", 1.6);
    mate.rotation.y = -Math.PI / 2;
    mate.position.set(-0.8, F + 0.15, -0.82);
    mate.rotation.y = 0;
    scene2.add(mate);
  } catch (e) {
  }
  let suitP = null, bats = null, ring = null, suitT = 0, suitI = 0, suitCam = 0, flash = null, duckK = 0, t0roof = 0, t = 0, z = 0, y = 0, vy = 0, duck = 0, got = [], state = "intro", introT = 0, standK = 0, jt = 0, climbT = 0, hitT = 0, stopI = 0, travel = 0, nextSpawn = 12, spawnN = 0;
  let slipT = 0, slipCD = 0, slipSide = 1, slipHard = false;
  makeComposer(scene2, camera2, 0.55, 0.4, 0.82);
  camera2.position.set(-4.9, 0.2, 0);
  roofM.visible = true;
  hatchSign.visible = false;
  if (mate) mate.visible = false;
  const extLadder = new THREE.Group();
  for (const zz of [-0.25, 0.25]) cyl(0.025, 0.025, 4, STD({ color: "#ccc", metalness: 0.8 }), 0, 2, zz, extLadder);
  for (let k = 0; k < 11; k++) {
    const r = cyl(0.02, 0.02, 0.5, STD({ color: "#ccc", metalness: 0.8 }), 0, 0.2 + k * 0.35, 0, extLadder);
    r.rotation.x = Math.PI / 2;
  }
  extLadder.position.set(5.1, -4, 0);
  bus2.add(extLadder);
  me.position.set(5.35, -4.35, 0);
  me.rotation.y = -Math.PI / 2;
  NEED = D().need;
  say("THE NIGHT BUS TO KING\u2019S CROSS\u2026", 3);
  const lose1 = (n = 1) => {
    const before = points;
    points = Math.max(0, points - n);
    return before > points ? " \u2212" + (before - points) : "";
  };
  return { scene: scene2, camera: camera2, testWin() {
    if (state !== "play") {
      introT = 99;
      state = "play";
    }
    points = Math.max(points, NEED);
  }, progress: () => `GOTH POINTS: ${points} OF ${NEED}. NEXT STOP: ${STOPS[stopI]}.`, dbg: { me, set introT(v) {
    introT = v;
  }, get state() {
    return state;
  }, set state(v) {
    state = v;
  }, get points() {
    return points;
  }, set points(v) {
    points = v;
  }, worn }, update(dt) {
    t += dt;
    const speed = state === "inside" || state === "climb" ? 3 : 13;
    jt = state === "play" || state === "suit" || state === "win" || state === "lose" ? t - t0roof : 0;
    travel += speed * dt;
    for (let i = city.children.length - 1; i >= 0; i--) {
      const o = city.children[i];
      o.position.x += speed * dt;
      if (o.position.x > 40) {
        if (o.dyn) city.remove(o);
        else o.position.x -= 140;
      }
    }
    if (state === "play" && travel > nextSpawn && jt < JOURNEY - 3) {
      spawnN++;
      const r = spawnN % 5;
      if (r === 3) addBridge(-60);
      else if (r === 1 && spawnN > 2) addBranch(-60);
      else addLine(-60);
      nextSpawn = travel + 13 + rnd() * 6;
    }
    const si = Math.min(STOPS.length - 1, Math.floor(jt / (JOURNEY / (STOPS.length - 1))));
    if (si !== stopI) {
      stopI = si;
      say(STOPS[si], 2);
      sfx("beep");
    }
    if (state === "intro") {
      introT += dt;
      const T = introT;
      me.rotation.order = "YXZ";
      me.rotation.y = -Math.PI / 2;
      if (T < 2) {
        const k = T / 2, ph = k * 4.3 / 0.3 * Math.PI;
        me.position.set(5.36, -4.35 + k * 4.3 - Math.abs(Math.sin(ph)) * 0.04, 0);
        me.rotation.x = 0;
        me.step(dt, 1.8);
        if (me.refresh) me.refresh();
        climbPose(ph);
        camera2.position.set(8.5, -3.2 + k * 3.4, 5.2);
        camera2.lookAt(5.2, me.position.y + 0.8, 0);
      } else if (T < 2.8) {
        const k = (T - 2) / 0.8;
        me.position.set(5.35 - k * 1.1, -0.05 + Math.sin(k * Math.PI) * 0.35, 0);
        me.rotation.x = k * 1.45;
        me.step(dt, 1.2);
        if (me.refresh) me.refresh();
        if (k < 0.5) climbPose(Math.PI * 0.5, 1 - k * 2);
        else prone((k - 0.5) * 2);
        camera2.position.lerp(new THREE.Vector3(6.8, 2.4, 2.2), dt * 4);
        camera2.lookAt(4.6, 0.3, 0);
      } else {
        const k = Math.min(1, (T - 2.8) / 1.6);
        me.position.set(4.25 - k * 4.75, 0.12, 0);
        me.rotation.x = 1.45;
        me.step(dt, k < 1 ? 1 : 0);
        if (me.refresh) me.refresh();
        prone(1);
        camera2.position.lerp(new THREE.Vector3(-3.6, 0.55, 0.9), dt * 3);
        camera2.lookAt(me.position.x + 0.5, 0.25, 0);
      }
      if (T > 4.6 || T > 0.6 && input.aHit) {
        state = "play";
        t0roof = t;
        z = 0;
        y = 0;
        vy = 0;
        me.position.set(-0.5, 0.12, 0);
        say("KEEP FLAT! JUMP (J / SPACE) TO STAND UP AND GRAB BLACK GOTH GEAR (SILVER RINGS). NAFF CLOTHES (RED) LOSE POINTS. DON\u2019T JUMP UNDER BRIDGES. " + NEED + " POINTS = GOTH!", 5);
        nextSpawn = travel + 5;
      }
    }
    if (state === "inside") {
      walker.update(dt);
      if (mate) mate.step(dt, 0);
      hatchSign.material.opacity = 0.6 + Math.sin(t * 5) * 0.4;
      followCam(camera2, me.position, 1.5, 2.3, Math.PI / 2, dt, 2);
      if (me.position.x > 4.1) {
        state = "climb";
        climbT = 0;
        sfx("jump");
        say("UP THE LADDER\u2026", 1.5);
      }
    } else if (state === "climb") {
      climbT += dt;
      const k = Math.min(1, climbT / 1.6);
      me.position.set(4.5 - k * 1.2, F + (0 - F) * Math.min(1, k * 1.5), 0);
      me.rotation.y = -Math.PI / 2;
      me.step(dt, 1.5);
      camera2.position.lerp(new THREE.Vector3(6.5, 2.3, 0), dt * 3);
      camera2.lookAt(me.position.x - 2, 0.8, 0);
      if (k > 0.5) roofM.visible = true;
      if (k >= 1) {
        state = "play";
        t0roof = t;
        say("ON THE ROOF! JUMP (J / SPACE) FOR BLACK GOTH GEAR (SILVER RINGS). NAFF CLOTHES (RED) LOSE POINTS. DUCK UNDER BRIDGES (JOYSTICK DOWN / SHIFT). " + NEED + " POINTS = GOTH!", 5);
        nextSpawn = travel + 5;
      }
    }
    if (state !== "play") hint("");
    if (state !== "play") music.stop();
    if (state === "play") {
      music.start();
      music.setLevel(Math.min(3, Math.floor(jt / JOURNEY * 3.2 + points / NEED * 1.2)));
      slipCD -= dt;
      if (slipT > 0) {
        slipT -= dt;
        if (slipHard && (Math.sign(-input.x) === -slipSide && Math.abs(input.x) > 0.3 || input.aHit)) slipHard = false;
        if (slipHard && slipT < 0.45) {
          slipT = 0;
          state = "lose";
          sfx("bad");
          me.visible = false;
          say("AAARGH!", 2);
          setTimeout(() => ctx.finish(false, { title: "OFF THE BUS!", body: "You went right over the edge. On HARD you have to pull back in when you slip: push away from the edge or jump." }), 1500);
        } else if (slipT <= 0) {
          z = slipSide * 0.82;
          slipCD = 3.5;
        }
      } else {
        z = Math.max(-1, Math.min(1, z - input.x * 3.2 * dt));
        if (Math.abs(z) >= 0.999 && Math.abs(input.x) > 0.3 && Math.sign(-input.x) === Math.sign(z) && y <= 1e-3 && slipCD <= 0) {
          slipT = 1.15;
          slipSide = Math.sign(z);
          slipHard = diffName() === "hard";
          sfx("bad");
          say(slipHard ? "YIKES! PULL BACK IN!" : "YIKES!", 1.1);
        }
      }
      if ((input.aHit || input.swipe === "up") && y <= 1e-3) {
        vy = 6.6;
        sfx("jump");
      }
      if ((input.bHit || input.swipe === "down" || input.b || input.y > 0.6) && y > 0) vy = Math.min(vy, -6);
      vy -= 18 * dt;
      y = Math.max(0, y + vy * dt);
      if (y === 0) vy = 0;
      duck -= dt;
      hitT -= dt;
      const airborne = y > 0.02, reach = y + (airborne ? 1.75 : 0.45), feet = y;
      if (D().hints) {
        let nx = null;
        for (const th of things) {
          if (th.done || th.grp.position.x > me.position.x + 0.3 || th.grp.position.x < me.position.x - 30) continue;
          if (!nx || th.grp.position.x > nx.grp.position.x || th.grp === nx.grp && th.kind === "goth") nx = th;
        }
        const side = (dz) => dz > 0.3 ? "MOVE LEFT" : dz < -0.3 ? "MOVE RIGHT" : "STAY IN THIS LANE";
        hint(!nx ? `${Math.max(0, NEED - points)} MORE POINTS TO BE GOTH. BLACK GEAR IN SILVER RINGS IS COMING.` : nx.kind === "goth" ? `${nx.name} COMING! ${side(nx.z - z)}, THEN JUMP (${matchMedia("(pointer: coarse)").matches ? "A" : "SPACE"}) TO GRAB IT.` : nx.kind === "naff" ? "NAFF CLOTHES (RED RING) COMING. STAY FLAT, OR MOVE TO ANOTHER LANE." : nx.kind === "bridge" ? "BRIDGE COMING! STAY FLAT, DON\u2019T JUMP." : `BRANCH COMING ON THE ${nx.side > 0 ? "LEFT" : "RIGHT"}! DON\u2019T JUMP ON THAT SIDE.`);
      }
      for (const th of things) {
        if (th.done) continue;
        if (Math.abs(th.grp.position.x - me.position.x) > 0.35) continue;
        if (th.kind === "goth" || th.kind === "naff") {
          if (Math.abs(th.z - z) > 0.4) continue;
          if (reach < th.y - 0.35 || feet > th.y + 0.3) continue;
          th.done = true;
          th.grp.remove(th.mesh);
          if (th.mesh.ring) th.grp.remove(th.mesh.ring);
          if (th.kind === "goth") {
            points += th.pts;
            if (!worn.includes(th.name)) worn.push(th.name);
            sfx("pick");
            say(th.name + "! +" + th.pts, 1.8);
          } else {
            sfx("bad");
            hitT = 0.8;
            say(th.name + "? NOT GOTH!" + lose1(-th.pts), 2);
          }
        } else if (th.kind === "bridge") {
          th.done = true;
          if (y > 0.15) {
            sfx("bad");
            hitT = 1;
            say("OW! STAY FLAT UNDER BRIDGES!" + lose1(1), 2);
          } else say("PHEW!", 0.8);
        } else if (th.kind === "branch") {
          th.done = true;
          if (Math.sign(z) === th.side && Math.abs(z) > 0.15 && y > 0.1) {
            sfx("bad");
            hitT = 0.8;
            say("SNOWY BRANCH! DODGE TO THE OTHER SIDE." + lose1(1), 1.6);
          }
        }
      }
      if (points >= NEED && (hasClip("l2_suitup") || hasClip("l2_gothboy") && ctx.who === "adam")) {
        controls("none");
        state = "cine";
        say("", 0);
        things.forEach((th) => th.grp.visible = false);
        const wait = music.hit();
        setTimeout(() => {
          const fl = document.createElement("div");
          fl.style.cssText = "position:fixed;inset:0;z-index:59;background:#fff;opacity:.95;transition:opacity .45s;pointer-events:none";
          document.body.appendChild(fl);
          requestAnimationFrame(() => requestAnimationFrame(() => fl.style.opacity = 0));
          setTimeout(() => fl.remove(), 700);
        }, wait * 1e3);
        const clip = hasClip("l2_suitup_game") ? "l2_suitup_game" : hasClip("l2_suitup") ? "l2_suitup" : "l2_gothboy";
        new Promise((r) => setTimeout(r, wait * 1e3 + 380)).then(() => playClips([clip])).then(() => ctx.finish(true, { title: { adam: "GOTH BOY!", nathan: "GOTH NAT!", adz: "GOTH HAIRY ADAM!" }[ctx.who] || "GOTH BOY!", body: "The queue for Egg is round the corner. Somewhere inside: the last Midnight Mass." }));
      } else if (points >= NEED) {
        controls("none");
        state = "suit";
        suitT = 0;
        suitI = 0;
        sfx("win");
        say("", 0);
        things.forEach((th) => th.grp.visible = false);
      } else if (jt > JOURNEY) {
        state = "lose";
        sfx("bad");
        say("KING\u2019S CROSS. NOT GOTH ENOUGH\u2026", 3);
        setTimeout(() => ctx.finish(false, { title: "NOT GOTH ENOUGH", body: "You rolled up to Egg missing bits of the outfit and the doorman said no. Grab the black goth gear in the silver rings and avoid the naff clothes in the red ones. " + NEED + " points gets you in." }), 2400);
      }
    }
    if (state === "suit") {
      if (!suitP) {
        me.rotation.set(0, 0, 0);
        suitP = starPose();
      }
      suitT += dt;
      const rise = Math.min(1, suitT / 1), up = 0.2 + rise * rise * 1.6 + Math.sin(suitT * 2) * 0.05;
      me.position.set(-0.5, up, 0);
      if (!gothDone) me.rotation.set(0, -Math.PI / 2 + suitT * 0.9, 0);
      else me.rotation.y += (Math.round((me.rotation.y - 0.4) / (Math.PI * 2)) * Math.PI * 2 + 0.4 - me.rotation.y) * Math.min(1, dt * 3);
      suitCam += dt * (0.8 + rise * 0.6);
      const r = 3 - rise * 0.6;
      if (!gothDone) {
        camera2.position.set(-0.5 + Math.cos(suitCam) * r, up + 0.9 + Math.sin(suitT * 0.7) * 0.4, Math.sin(suitCam) * r);
        camera2.lookAt(-0.5, up + 0.9, 0);
      } else {
        const bt = suitT - gothT, focus = badgeAt ? badgeAt.clone() : suitP ? V(suitP.hf, 0, 0.02, 0) : new THREE.Vector3(0, 1.4, 0);
        me.updateMatrixWorld(true);
        const fw = me.localToWorld(focus.clone()), dist = bt < 1.6 ? 0.55 : 0.55 + (bt - 1.6) * 1.6, campos = me.localToWorld(focus.clone().add(new THREE.Vector3(0, 0.04, Math.min(2.6, dist))));
        camera2.position.lerp(campos, Math.min(1, dt * (bt < 0.3 ? 3 : 5)));
        camera2.lookAt(fw);
      }
      if (!flash) {
        flash = new THREE.PointLight("#ff3fa4", 0, 6, 1.5);
        scene2.add(flash);
      }
      flash.position.set(-0.5, up + 1, 0);
      flash.intensity = Math.max(0, flash.intensity - dt * 60);
      const PIECES = SUIT.filter((pc) => worn.includes(pc.name)).concat(SUIT.filter((pc) => !worn.includes(pc.name)).slice(0, Math.max(0, 4 - worn.length))).concat(EXTRA);
      if (suitI < PIECES.length && suitT > 1 + suitI * 0.6) {
        const pc = PIECES[suitI++];
        const grp = pc.make(suitP);
        grp.userData.t = 0;
        grp.userData.from = new THREE.Vector3((rnd() - 0.5) * 4, 2.5, 3);
        me.add(grp);
        flying.push(grp);
        say(pc.name + "!", 0.55);
      }
      for (const f of flying) {
        if (f.userData.t >= 1) continue;
        f.userData.t = Math.min(1, f.userData.t + dt * 5);
        const k = f.userData.t;
        f.position.copy(f.userData.from).multiplyScalar(1 - k * k);
        f.scale.setScalar(1 + (1 - k) * 0.6);
        if (k >= 1) {
          if (f.userData.face) {
            const hb = (me.userData.model || me).getObjectByName("Head");
            if (hb) hb.attach(f);
          }
          sfx("bad");
          flash.intensity = 40;
          camera2.position.y += 0.15;
        }
      }
      if (gothDone) {
        const bt = suitT - gothT;
        if (bats) bats.children.forEach((bt2, i) => {
          bt2.position.addScaledVector(bt2.userData.v, dt);
          bt2.rotation.z = Math.sin(suitT * 30 + i) * 0.6;
          bt2.children.forEach((w, j) => w.rotation.y = (j ? 1 : -1) * Math.sin(suitT * 25 + i) * 0.9);
        });
        if (ring) {
          ring.scale.setScalar(1 + bt * 9);
          ring.material.opacity = Math.max(0, 1 - bt * 1.2);
        }
        const ov = document.getElementById("gbflash");
        if (ov) ov.style.opacity = Math.max(0, 1 - bt * 2.5);
      }
      if (suitI >= PIECES.length && suitT > 1 + PIECES.length * 0.6 + 0.4 && !gothDone) {
        gothDone = true;
        gothT = suitT;
        sfx("win");
        let ov = document.getElementById("gbflash");
        if (!ov) {
          ov = document.createElement("div");
          ov.id = "gbflash";
          ov.style.cssText = "position:fixed;inset:0;background:#fff;pointer-events:none;z-index:25;opacity:1";
          document.body.appendChild(ov);
        }
        ov.style.opacity = 1;
        ring = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.04, 8, 48), new THREE.MeshBasicMaterial({ color: "#c060ff", transparent: true, toneMapped: false }));
        ring.rotation.x = Math.PI / 2;
        ring.position.set(-0.5, up + 0.9, 0);
        scene2.add(ring);
        bats = new THREE.Group();
        const batM = new THREE.MeshBasicMaterial({ color: "#050008", side: THREE.DoubleSide });
        for (let i = 0; i < 40; i++) {
          const b = new THREE.Group();
          for (const sx of [-1, 1]) {
            const w = new THREE.Mesh(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0, sx * 0.22, 0.06, 0, sx * 0.16, -0.05, 0], 3)), batM);
            b.add(w);
          }
          b.position.set(-0.5, up + 0.9, 0);
          b.userData.v = new THREE.Vector3().randomDirection().multiplyScalar(3 + rnd() * 4);
          b.userData.v.y = Math.abs(b.userData.v.y);
          b.lookAt(b.position.clone().add(b.userData.v));
          bats.add(b);
        }
        scene2.add(bats);
        if (solo) {
          for (const c of [...me.children]) c.visible = false;
          flying.forEach((f) => f.visible = false);
          solo.position.set(0, 0, 0);
          solo.rotation.set(0, 0, 0);
          me.add(solo);
          powerPose(solo, ["nathan", "adam", "adz"].indexOf(ctx.who));
          badgeAt = new THREE.Vector3(0, 1.12, 0.1);
        } else me.traverse((n) => {
          if (n.isMesh && n.material && !n.userData.gear) {
            n.material = n.material.clone();
            n.material.color.multiplyScalar(0.55);
          }
        });
        say(NICK[ctx.who] || "GOTH BOY!", 3.5);
        flash.color.set("#a040ff");
        flash.intensity = 80;
        const endCard = () => ctx.finish(true, { title: { adam: "GOTH BOY!", nathan: "GOTH NAT!", adz: "GOTH HAIRY ADAM!" }[ctx.who] || "GOTH BOY!", body: (ctx.who === "adam" ? "Tailcoat, silver trousers, the fishnet cast and the G on the chest. " : "") + "Black boots, black PVC, a black trench coat, eyeliner and black lipstick, all grabbed off the washing lines between Elephant & Castle and King\u2019s Cross. The queue for Egg is round the corner. Somewhere inside: the last Midnight Mass." });
        setTimeout(() => {
          bandP.then((list) => {
            const ms = list.filter(Boolean);
            if (ms.length < 2) {
              endCard();
              return;
            }
            band = ms;
            bandCard = endCard;
            state = "band";
            bandT = 0;
            me.visible = false;
            if (mate) mate.visible = false;
            flying.forEach((f) => f.visible = false);
            ms.forEach((m, i) => {
              m.position.set(-0.5, 0, (i - 1) * 0.85);
              m.rotation.y = Math.PI / 2 + (i - 1) * -0.12;
              scene2.add(m);
              powerPose(m, list.indexOf(m));
            });
            let ov2 = document.getElementById("bandtitle");
            if (!ov2) {
              ov2 = document.createElement("div");
              ov2.id = "bandtitle";
              ov2.style.cssText = "position:fixed;left:0;right:0;bottom:12%;text-align:center;pointer-events:none;z-index:20;opacity:0;transition:opacity 1.2s;color:#f4efff;text-shadow:0 0 18px #8a2be2,0 3px 0 #000";
              ov2.innerHTML = `<div style="font:bold clamp(34px,7vw,84px) Georgia,serif;letter-spacing:.12em">THE HENSHAWS</div><div style="font:clamp(10px,1.6vw,16px) 'Press Start 2P',monospace;margin-top:10px;color:#c9a8ff">GOTH BOY \xB7 GOTH NAT \xB7 GOTH HAIRY ADAM</div>`;
              document.body.appendChild(ov2);
            }
            requestAnimationFrame(() => ov2.style.opacity = 1);
            sfx("win");
          });
        }, 2600);
      }
    }
    if (state === "band") {
      bandT += dt;
      hud("");
      const a = 0.35 + bandT * 0.32, r = 3.4 - Math.min(0.9, bandT * 0.12), cy = 1.1;
      camera2.position.set(-0.5 + Math.cos(a) * r, cy + 0.15 + Math.sin(bandT * 0.5) * 0.2, Math.sin(a) * r * 0.9);
      camera2.lookAt(-0.5, cy, 0);
      if (bats) bats.children.forEach((b, i) => {
        const k = bandT * 0.8 + i;
        b.position.set(-0.5 + Math.cos(k) * (2 + i % 5 * 0.3), cy + 1 + Math.sin(k * 1.3) * 0.6, Math.sin(k) * (2 + i % 5 * 0.3));
        b.children.forEach((w, j) => w.rotation.y = (j ? 1 : -1) * Math.sin(bandT * 25 + i) * 0.9);
      });
      if (bandT > 7 && bandCard) {
        const c = bandCard;
        bandCard = null;
        const ov = document.getElementById("bandtitle");
        if (ov) ov.remove();
        c();
      }
    }
    if (state !== "inside" && state !== "climb" && state !== "suit" && state !== "intro" && state !== "band") {
      me.position.x += (-0.5 - me.position.x) * Math.min(1, dt * 2);
      me.position.y = y;
      me.position.z = z;
      me.rotation.y = -Math.PI / 2;
    }
    standK += ((y > 0.02 ? 1 : 0) - standK) * Math.min(1, dt * 14);
    me.rotation.order = "YXZ";
    if (state === "play" || state === "lose") {
      me.rotation.x = (1 - standK) * 1.52;
      me.position.y = y + (1 - standK) * 0.03;
    }
    me.rotation.z = hitT > 0 ? Math.sin(t * 25) * 0.25 : state === "play" ? (1 - standK) * Math.sin(t * 2.3) * 0.05 : 0;
    if (state === "play" && slipT > 0) {
      const u = 1 - slipT / 1.15, dip = u < 0.35 ? u / 0.35 : u < 0.7 ? 1 + Math.sin((u - 0.35) * 40) * 0.08 : 1 - (u - 0.7) / 0.3;
      me.position.z = slipSide * (1 + dip * 0.22);
      me.position.y = -dip * 0.32;
      me.rotation.z = -slipSide * dip * 0.75;
      me.rotation.x = (1 - dip * 0.5) * 1.52;
    }
    if (state === "play") me.step(dt, y > 0 ? 0 : 0.6);
    if ((state === "play" || state === "lose") && me.refresh) {
      me.refresh();
      restPose();
    }
    if ((state === "play" || state === "lose") && standK < 0.97) prone(1 - standK);
    if (state === "play" && standK > 0.03) reachPose(standK * 0.8);
    bus2.rotation.x = state === "play" ? Math.sin(t * 1.3) * 0.015 : 0;
    bus2.position.y = Math.sin(t * 7) * 0.01;
    if (state !== "inside" && state !== "climb" && state !== "suit" && state !== "intro" && state !== "band") {
      camera2.position.set(4.2, 2.3 + y * 0.25, z * 0.5);
      camera2.lookAt(-4, 1.1, z * 0.3);
    }
    sn.tick(dt, 0, 0);
    const left = Math.max(0, Math.ceil(JOURNEY - jt));
    if (state !== "band") hud(`<div class="chip big">\u23F1 <b>${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}</b> \xB7 GOTH <b>${points}/${NEED}</b></div>`);
  }, dispose() {
    music.stop();
    for (const id of ["gbflash", "bandtitle"]) {
      const ov = document.getElementById(id);
      if (ov) ov.remove();
    }
    hud("");
  } };
} };

// src/l5_roof.js
var l5_roof_default = { async start(ctx) {
  controls("joy");
  const scene2 = new THREE.Scene();
  scene2.background = new THREE.Color("#080a1c");
  scene2.fog = new THREE.Fog("#080a1c", 20, 70);
  const camera2 = new THREE.PerspectiveCamera(55, 1, 0.1, 150);
  const W3 = new World();
  scene2.add(new THREE.HemisphereLight("#6a7ab0", "#201828", 0.6));
  const moon = new THREE.DirectionalLight("#b0c0ff", 1);
  moon.position.set(10, 25, 15);
  moon.castShadow = true;
  moon.shadow.mapSize.set(2048, 1024);
  Object.assign(moon.shadow.camera, { left: -25, right: 25, top: 12, bottom: -12 });
  moon.target.position.set(17, 6, 0);
  scene2.add(moon, moon.target);
  const moonDisc = new THREE.Mesh(new THREE.CircleGeometry(2.4, 32), GLOW("#e8ecff", 1.5));
  moonDisc.position.set(30, 22, -40);
  scene2.add(moonDisc);
  const brickM = STD(brick(() => `rgb(${110 + rnd() * 35 | 0},${58 + rnd() * 18 | 0},${44 + rnd() * 12 | 0})`));
  brickM.map.repeat.set(2, 3);
  brickM.normalMap.repeat.set(2, 3);
  const slate = STD({ map: tex(canvas(64, (g) => {
    g.fillStyle = "#2a2e3a";
    g.fillRect(0, 0, 64, 64);
    for (let y = 0; y < 8; y++) for (let x = 0; x < 4; x++) {
      g.fillStyle = `rgb(${40 + rnd() * 20 | 0},${44 + rnd() * 20 | 0},${56 + rnd() * 20 | 0})`;
      g.fillRect(x * 16 + y % 2 * 8, y * 8, 15, 7);
    }
  }), true, 4, 3), roughness: 0.6 });
  const snowM = STD({ color: "#e8ecf4", roughness: 0.8 });
  const realRoot = new THREE.Group();
  realRoot.position.set(1.8, -0.6, 1);
  scene2.add(realRoot);
  const RS = await loadHenshawStreet(scene2, { parent: realRoot, lights: false, focusX: 15 });
  renderer.localClippingEnabled = true;
  const clip = [new THREE.Plane(new THREE.Vector3(0, 0, -1), 0.7), new THREE.Plane(new THREE.Vector3(0, -1, 0), 7.5)];
  const clipped = /* @__PURE__ */ new Map();
  realRoot.traverse((m) => {
    if (!m.isMesh) return;
    const mats = Array.isArray(m.material) ? m.material : [m.material];
    const nm = mats.map((x) => {
      if (!clipped.has(x)) {
        const c = x.clone();
        c.clippingPlanes = clip;
        c.clipIntersection = true;
        c.clipShadows = true;
        clipped.set(x, c);
      }
      return clipped.get(x);
    });
    m.material = Array.isArray(m.material) ? nm : nm[0];
  });
  {
    const ledge = new THREE.Mesh(new THREE.BoxGeometry(110, 0.14, 0.85), STD({ color: "#eef2f8", roughness: 0.8 }));
    ledge.position.set(5, 7.51, 1.03);
    ledge.receiveShadow = true;
    scene2.add(ledge);
  }
  const streetL = new THREE.PointLight("#ffb060", 26, 18, 1.5);
  streetL.position.set(37, 4, 4);
  scene2.add(streetL);
  const fillL = new THREE.PointLight("#8090ff", 18, 40, 1.2);
  fillL.position.set(18, 14, 10);
  scene2.add(fillL);
  const ray = new THREE.Raycaster(), roofMeshes = [];
  for (const i of RS.info) {
    let n = i.m, hidden = false;
    while (n) {
      if (i.tag === "street" && n.name === "no39" || n.visible === false) hidden = true;
      n = n.parent;
    }
    if (!hidden && i.b.max.y > 6.5) roofMeshes.push(i.m);
  }
  const roofY = (x) => {
    let best = -99;
    for (const z of [-0.25, 0, 0.25]) {
      ray.set(new THREE.Vector3(x, 14, z), new THREE.Vector3(0, -1, 0));
      for (const h of ray.intersectObjects(roofMeshes, false)) if (h.point.y < 11 && h.point.y > 6.5) {
        best = Math.max(best, h.point.y);
        break;
      }
    }
    return best;
  };
  const HOLES = [[4, 5.4, "sky"], [13.6, 15, "sky"], [17, 21, "strip"], [22.6, 25, "crumble"], [32.5, 34, "sky"]];
  const profile = [];
  const plat = (x0, x1, y, hz2 = 0.32, m = snowM, th = 0.3) => {
    const b = box(x1 - x0, th, hz2 * 2, m, (x0 + x1) / 2, y - th / 2, 0, scene2);
    W3.add(x0, y - th, -hz2, x1, y, hz2);
    return b;
  };
  const chimney = (x, top, w = 0.8, d = 0.8) => {
    box(w, top - 6, d, brickM, x, 6 + (top - 6) / 2, 0, scene2);
    box(w + 0.1, 0.12, d + 0.1, snowM, x, top + 0.06, 0, scene2);
    for (const px of [-0.2, 0.2]) cyl(0.08, 0.1, 0.35, STD({ color: "#8a4a2a" }), x + px, top + 0.18, 0, scene2);
    W3.add(x - w / 2, 0, -d / 2, x + w / 2, top, d / 2);
  };
  W3.add(-2.6, 0, -4, -2.4, 12, 4);
  const ICE = [[6.2, 8.6], [10.4, 12.6], [26, 27.2], [29.4, 31.2]];
  for (let x = -2.4; x < 36.6; x += 0.1) profile.push([x, roofY(x + 0.05)]);
  for (let i = profile.length - 2; i >= 0; i--) if (profile[i][1] > 6.5 && profile[i + 1][1] > 6.5) profile[i][1] = Math.max(profile[i][1], profile[i + 1][1] - 0.08);
  for (let i = 1; i < profile.length; i++) if (profile[i][1] > 6.5 && profile[i - 1][1] > 6.5) profile[i][1] = Math.max(profile[i][1], profile[i - 1][1] - 0.08);
  for (const [x, y] of profile) {
    if (y < 6.5 || HOLES.some(([h0, h1]) => x + 0.05 > h0 && x + 0.05 < h1)) continue;
    const b = W3.add(x, y - 0.4, -0.4, x + 0.1, y + 0.06, 0.4);
    if (ICE.some(([a, c]) => x >= a && x < c)) b.ice = true;
  }
  {
    const iceM = new THREE.MeshStandardMaterial({ color: "#bfe6ff", roughness: 0.05, metalness: 0.1, emissive: "#3a7aa0", emissiveIntensity: 0.35 });
    const ribbon = (pts, m, th, dep) => {
      const pos = [], idx = [];
      pts.forEach(([x, y], i) => {
        pos.push(x, y + th, -dep, x, y + th, dep, x, y - 0.05, dep);
        if (i) {
          const a = (i - 1) * 3, b = i * 3;
          idx.push(a, a + 1, b, b, a + 1, b + 1, a + 1, a + 2, b + 1, b + 1, a + 2, b + 2);
        }
      });
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setIndex(idx);
      g.computeVertexNormals();
      const mesh = new THREE.Mesh(g, m);
      mesh.receiveShadow = true;
      scene2.add(mesh);
    };
    let run = [], kind = null;
    const flush = () => {
      if (run.length > 1) ribbon(run, kind === "ice" ? iceM : snowM, kind === "ice" ? 0.05 : 0.09, kind === "ice" ? 0.55 : 0.75);
      run = [];
    };
    const vis = [];
    for (let x = -32; x < 62; x += 0.2) vis.push([x, x >= -2.4 && x < 36.5 ? (profile.find((p) => p[0] >= x - 0.05) || [0, 8])[1] : roofY(x + 0.1)]);
    for (let i = vis.length - 2; i >= 0; i--) if (vis[i][1] > 6.5 && vis[i + 1][1] > 6.5) vis[i][1] = Math.max(vis[i][1], vis[i + 1][1] - 0.16);
    for (let i = 1; i < vis.length; i++) if (vis[i][1] > 6.5 && vis[i - 1][1] > 6.5) vis[i][1] = Math.max(vis[i][1], vis[i - 1][1] - 0.16);
    for (const [x, y] of vis) {
      const hole = y < 6.5 || HOLES.some(([h0, h1]) => x + 0.05 > h0 && x + 0.05 < h1), k2 = hole ? null : ICE.some(([a, c]) => x >= a && x < c) ? "ice" : "snow";
      if (k2 !== kind) {
        if (run.length && k2) run.push([x, y]);
        flush();
        kind = k2;
      }
      if (k2) run.push([x + 0.1, y]);
    }
    flush();
    {
      const pos = [], idx = [];
      let n = 0;
      for (let i = 0; i < vis.length - 1; i++) {
        const [x0, y0] = vis[i], [x1, y1] = vis[i + 1];
        if (y0 < 6.5 || y1 < 6.5 || HOLES.some(([h0, h1]) => x0 + 0.1 > h0 && x0 + 0.1 < h1)) continue;
        pos.push(x0 + 0.1, 7.3, 0, x1 + 0.1, 7.3, 0, x1 + 0.1, y1 - 0.02, 0, x0 + 0.1, y0 - 0.02, 0);
        idx.push(n, n + 1, n + 2, n, n + 2, n + 3);
        n += 4;
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setIndex(idx);
      g.computeVertexNormals();
      const wall = new THREE.Mesh(g, STD({ color: "#2a2e3a", roughness: 0.85, side: THREE.DoubleSide }));
      wall.position.z = 0.66;
      wall.receiveShadow = true;
      scene2.add(wall);
    }
  }
  const yAt = (x) => (profile.find((p) => p[0] >= x - 0.05) || [0, 8])[1];
  const glassM = new THREE.MeshStandardMaterial({ color: "#6080a0", transparent: true, opacity: 0.35, roughness: 0.1 });
  for (const [h0, h1, kind] of HOLES) {
    const y = Math.min(yAt(h0), yAt(h1));
    box(h1 - h0, 0.6, 1.2, STD({ color: "#05060a" }), (h0 + h1) / 2, y - 0.25, 0, scene2);
    if (kind === "sky") for (const s of [-1, 1]) {
      const g = box(0.5, 0.04, 0.9, glassM, (s < 0 ? h0 : h1) + s * 0.05, y + 0.06, 0, scene2);
      g.rotation.z = s * 0.5;
    }
    if (kind === "strip") {
      for (let x = h0 + 0.2; x < h1; x += 0.45) box(0.08, 0.08, 1.3, STD({ color: "#6a4a2a" }), x, y - 0.1, 0, scene2);
      box(h1 - h0, 0.02, 0.5, STD({ color: "#2a5ad0", roughness: 0.6 }), (h0 + h1) / 2, y + 0.05, -0.9, scene2);
    }
  }
  const CR = { x: 19, y: 8.1, w: 1.3 };
  const cradle = new THREE.Group();
  box(CR.w, 0.12, 0.9, STD({ color: "#c8ccd4", metalness: 0.6, roughness: 0.4 }), 0, -0.06, 0, cradle);
  for (const sx of [-1, 1]) {
    box(0.05, 0.9, 0.05, STD({ color: "#e0c020" }), sx * CR.w / 2, 0.45, 0.4, cradle);
    cyl(0.01, 0.01, 4, STD({ color: "#222" }), sx * CR.w / 2, 2.4, 0, cradle);
  }
  box(CR.w, 0.05, 0.05, STD({ color: "#e0c020" }), 0, 0.9, 0.4, cradle);
  scene2.add(cradle);
  const crBox = W3.add(CR.x - CR.w / 2, CR.y - 0.15, -0.45, CR.x + CR.w / 2, CR.y, 0.45);
  const slateM2 = STD({ color: "#3a4050", roughness: 0.7 });
  const crumbles = [22.95, 23.8, 24.65].map((x) => {
    const y = yAt(x) + 0.05;
    const m = box(0.6, 0.1, 0.8, slateM2, x, y - 0.05, 0, scene2);
    return { x, y, m, b: W3.add(x - 0.3, y - 0.1, -0.4, x + 0.3, y, 0.4), t: -1, back: 0 };
  });
  const cat = new THREE.Group();
  const catM = STD({ color: "#111", roughness: 0.8 });
  box(0.42, 0.18, 0.16, catM, 0, 0.22, 0, cat);
  const ch = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), catM);
  ch.position.set(0.24, 0.34, 0);
  cat.add(ch);
  for (const ez of [-0.04, 0.04]) {
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 4), GLOW("#60ff60", 2));
    e.position.set(0.33, 0.36, ez);
    cat.add(e);
  }
  for (const ez of [-0.05, 0.05]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.08, 4), catM);
    ear.position.set(0.25, 0.45, ez);
    cat.add(ear);
  }
  const tail = cyl(0.015, 0.02, 0.35, catM, -0.26, 0.38, 0, cat);
  tail.rotation.z = 0.5;
  for (const lx of [-0.15, 0.15]) box(0.05, 0.14, 0.12, catM, lx, 0.07, 0, cat);
  cat.scale.setScalar(1.4);
  scene2.add(cat);
  let catX = 25.8, catDir = 1, bumpT = 0;
  const coinGeo = new THREE.CylinderGeometry(0.15, 0.15, 0.04, 18);
  coinGeo.rotateX(Math.PI / 2);
  const coinM = new THREE.MeshStandardMaterial({ color: "#ffd84a", metalness: 0.6, roughness: 0.3, emissive: "#ffb000", emissiveIntensity: 1.1 });
  const BULB_COL = ["#ff3040", "#30ff60", "#3080ff", "#ffd23f", "#ff60d0", "#ff9020"], capM = STD({ color: "#c0c4cc", metalness: 0.8, roughness: 0.3 }), bulbGeo = new THREE.SphereGeometry(0.09, 12, 10);
  bulbGeo.scale(1, 1.35, 1);
  const coins = [];
  for (let x = 1.2; x < 34.4; x += 1.4) {
    const inHole = HOLES.find(([a, b]) => x > a - 0.3 && x < b + 0.3);
    const yy = inHole ? Math.max(yAt(inHole[0]), yAt(inHole[1])) + 1 + Math.sin((x - inHole[0]) / (inHole[1] - inHole[0]) * Math.PI) * 0.8 : yAt(x) + 0.7;
    if (inHole && inHole[2] === "strip") continue;
    const c = new THREE.Group();
    const gb = new THREE.Mesh(bulbGeo, GLOW(BULB_COL[coins.length % BULB_COL.length], 1.8));
    c.add(gb);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.07, 10), capM);
    cap.position.y = 0.14;
    c.add(cap);
    c.rotation.z = 0.35;
    c.position.set(x, yy, 0);
    scene2.add(c);
    coins.push(c);
  }
  let coinsGot2 = 0;
  for (const ax of [9.2, 31.6]) {
    const aerial = new THREE.Group();
    cyl(0.03, 0.03, 1.6, STD({ color: "#888", metalness: 0.8 }), 0, 0.8, 0, aerial);
    for (let i = 0; i < 5; i++) box(0.04, 0.04, 0.9 - i * 0.12, STD({ color: "#888", metalness: 0.8 }), 0, 1.2 + i * 0.08, 0, aerial);
    const ay = yAt(ax);
    aerial.position.set(ax, ay, 0);
    scene2.add(aerial);
    W3.add(ax - 0.05, ay, -0.45, ax + 0.05, ay + 1.15, 0.45);
  }
  const CHECK = [[0, 8.1], [7.2, yAt(7.4) + 0.2], [16, yAt(16.2) + 0.2], [21.3, yAt(21.5) + 0.2], [25.3, yAt(25.5) + 0.2], [30, yAt(30.2) + 0.2]];
  const snag = new THREE.Group();
  scene2.add(snag);
  const tree = new THREE.Group();
  tree.position.set(-0.6, 8, -2.6);
  tree.scale.setScalar(3.4);
  scene2.add(tree);
  let k = 0;
  const bulbPts = [];
  for (let layer = 0; layer < 9; layer++) {
    const r = 0.55 - layer * 0.058, n = Math.max(3, Math.round(r * 26));
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2 + layer * 0.3;
      const c = can(...CANS[k++ % CANS.length]);
      c.position.set(Math.cos(a) * r, 0.06 + layer * 0.122, Math.sin(a) * r);
      tree.add(c);
      if (i % 2 === 0) bulbPts.push(new THREE.Vector3(Math.cos(a) * (r + 0.04), 0.1 + layer * 0.122, Math.sin(a) * (r + 0.04)));
    }
  }
  const mm = midnightMass();
  mm.position.y = 9 * 0.122 + 0.06;
  mm.scale.setScalar(1.4);
  tree.add(mm);
  const lights = fairyLights(bulbPts);
  lights.visible = false;
  tree.add(lights);
  const treeGlow = new THREE.PointLight("#ffd080", 0, 6, 1.5);
  treeGlow.position.set(0, 0.8, 0.6);
  tree.add(treeGlow);
  const cablePts = [new THREE.Vector3(0.6, 8.3, -1.6), new THREE.Vector3(10, 9.2, -0.6), new THREE.Vector3(22, 9.2, -0.6), new THREE.Vector3(35.65, 9.9, -0.4)];
  let cable = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cablePts), 80, 0.02, 5), STD({ color: "#111" }));
  scene2.add(cable);
  const plug = new THREE.Group();
  box(0.3, 0.5, 0.2, STD({ color: "#ddd" }), 0, 0, 0, plug);
  const plugLed = box(0.06, 0.06, 0.02, GLOW("#ff3030", 2), 0, 0.12, 0.11, plug);
  plug.position.set(37.6, 0.8, 3.6);
  cyl(0.07, 0.09, 4.6, STD({ color: "#222" }), 37.6, 1.7, 3.9, scene2);
  const lampHead = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), GLOW("#ffb060", 2.2));
  lampHead.position.set(37.6, 4, 3.6);
  scene2.add(lampHead);
  scene2.add(plug);
  const sn = snow(scene2, 40, 1800);
  cable.castShadow = false;
  const crowd = [];
  try {
    for (const [w, x] of [["adam", 34.6], ["nathan", 35.6]]) {
      const m = await gothHenshaw(w, 1.7);
      m.position.set(x, -0.6, 6.5);
      m.rotation.y = Math.PI * 0.85;
      scene2.add(m);
      crowd.push(m);
    }
  } catch (e) {
  }
  const me = await gothHenshaw("adz", 1.6);
  me.position.set(1, 8.1, 0);
  scene2.add(me);
  const rim = new THREE.PointLight("#9fe0ff", 9, 4.5, 1.4);
  scene2.add(rim);
  const walker = new Walker(me, W3, { r: 0.22, h: 1.5, speed: 3.6, camYaw: Math.PI, jumpV: 8.6, gravity: 22, step: 0.25, floorY: -50 });
  walker.yaw = Math.PI / 2;
  walker.lockZ = { z: 0 };
  camera2.position.set(0.6, 11, 9);
  makeComposer(scene2, camera2, 0.6, 0.45, 0.8);
  let lives = D().lives || 0, clockS = D().roofStart, state = "run", t = 0, checkpoint = 0, slideT = 0, plugged = false, fw = [], shake = 0, lastBeat = -1;
  const slideCurve = new THREE.CatmullRomCurve3([new THREE.Vector3(35.65, 10.1, -0.3), new THREE.Vector3(36, 9.3, 1.3), new THREE.Vector3(36.6, 6.6, 2.4), new THREE.Vector3(37.2, 3.2, 3.2), new THREE.Vector3(37.5, 1.1, 3.6)]);
  const hook = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.015, 6, 16, Math.PI * 1.5), STD({ color: "#ccc", metalness: 0.9, roughness: 0.2 }));
  hook.visible = false;
  scene2.add(hook);
  const sparkV = Array.from({ length: 90 }, () => {
    const v = new THREE.Vector3(0, -100, 0);
    v.life = 0;
    v.vel = new THREE.Vector3();
    v.spawn = function(p) {
      this.copy(p);
      this.vel.set((Math.random() - 0.5) * 3, Math.random() * 2, (Math.random() - 0.5) * 3);
      this.life = 0.3 + Math.random() * 0.5;
    };
    v.step = function(dt) {
      if (this.life <= 0) {
        this.y = -100;
        return;
      }
      this.life -= dt;
      this.vel.y -= 9 * dt;
      this.addScaledVector(this.vel, dt);
    };
    return v;
  });
  const sparks = new THREE.Points(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(90 * 3), 3)), new THREE.PointsMaterial({ color: new THREE.Color("#ffc040").multiplyScalar(3), size: 0.035, toneMapped: false, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  sparks.frustumCulled = false;
  scene2.add(sparks);
  const clockStr = (s) => {
    s = Math.floor(s) % 86400;
    return `${String(Math.floor(s / 3600)).padStart(2, "0")}:${String(Math.floor(s / 60) % 60).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
  };
  say("HOME WITH THE MIDNIGHT MASS, MINUTES BEFORE MIDNIGHT\u2026 BUT THE CABLE\u2019S SNAGGED ON A CHIMNEY DOWN THE ROW! RUN RIGHT ALONG THE ROOFS. JUMP WITH J (OR SPACE). GRAB THE BULBS FOR THE TREE. AT MIDNIGHT YOU\u2019LL PRESS SPACE TO PLUG IN. RIDE THE WINDOW CLEANER\u2019S CRADLE, MIND THE ICE, THE LOOSE SLATES AND THE CAT!", 6);
  function fireworks() {
    for (let i = 0; i < 6; i++) {
      const n = 120, p = new Float32Array(n * 3), v = [];
      const c = new THREE.Color().setHSL(Math.random(), 1, 0.6);
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.BufferAttribute(p, 3));
      const pts = new THREE.Points(g, new THREE.PointsMaterial({ color: c.multiplyScalar(2), size: 0.18, transparent: true, toneMapped: false, depthWrite: false, blending: THREE.AdditiveBlending }));
      const o = new THREE.Vector3(-6 + Math.random() * 20, 14 + Math.random() * 6, -10 - Math.random() * 10);
      for (let j = 0; j < n; j++) {
        p.set([o.x, o.y, o.z], j * 3);
        const d = new THREE.Vector3().randomDirection().multiplyScalar(3 + Math.random() * 3);
        v.push(d);
      }
      pts.userData = { v, life: 0, delay: i * 0.5 + Math.random() * 0.4 };
      scene2.add(pts);
      fw.push(pts);
    }
  }
  let rocket = null;
  const litN = () => Math.max(Math.ceil(lights.bulbs.length * 0.3), Math.round(lights.bulbs.length * coinsGot2 / coins.length));
  function win() {
    state = "done";
    plugged = true;
    bigMsg("");
    say("", 0);
    controls("none");
    if (coinsGot2 >= coins.length) rocket = { t: 0, vy: 0 };
    lights.visible = true;
    treeGlow.intensity = 8;
    plugLed.material = GLOW("#30ff60", 2.5);
    const merry = { title: "THE TREE IS LIT", body: `${coinsGot2} of ${coins.length} bulbs${coinsGot2 < coins.length ? " (find them all for a secret ending)" : ""}. The can tree lights up the whole of Henshaw Street, the Midnight Mass shining on top. Down in the front room, Gareth opens one eye, looks out of the window, and says: \u201C\u2026nice.\u201D` };
    if (!rocket) {
      ctx.finish(true, merry);
      return;
    }
    playClips([hasClip("l4_end_game") ? "l4_end_game" : "l4_end"]).then(() => {
      state = "win";
      sfx("win");
      fireworks();
      say(`ALL ${coins.length} BULBS! THE TREE IS BLAZING\u2026 WAIT, WHAT\u2019S IT DOING?!`, 6);
      setTimeout(() => ctx.finish(true, { title: "THE CAN TREE HAS LEFT THE BUILDING", body: "Every bulb blazing, the can tree lifts off the roof of no. 39 and rockets over Henshaw Street into the snow, the Midnight Mass leading the way like a comet. Down in the front room, Gareth opens one eye, watches it go, and says: \u201C\u2026nice.\u201D" }, { noClip: true }), 8e3);
    });
  }
  const big = document.createElement("div");
  big.style.cssText = "position:fixed;left:0;right:0;top:30%;text-align:center;pointer-events:none;z-index:25;font:bold clamp(40px,9vw,110px) monospace;color:#ffd23f;text-shadow:0 0 20px #000,0 4px 0 #000";
  document.body.appendChild(big);
  const bigMsg = (h) => {
    big.innerHTML = h;
  };
  const plugKey = () => matchMedia("(pointer: coarse)").matches ? "TAP J" : "PRESS SPACE";
  function lose(text) {
    if (state === "lose" || state === "win") return;
    state = "lose";
    bigMsg("");
    sfx("bad");
    say(text, 3);
    setTimeout(() => ctx.finish(false, { title: "THE LIGHTS STAYED OFF", body: text + " Gareth woke up, saw the cans all over the roof, and binned the lot." }), 2200);
  }
  return { scene: scene2, camera: camera2, testWin() {
    if (state === "run" || state === "slide" || state === "plug") {
      clockS = 24 * 3600;
      win();
    }
  }, progress: () => `BULBS: ${coinsGot2} OF ${coins.length}. ${state === "run" ? "GET TO THE SNAGGED CABLE." : state === "plug" ? "PLUG IN AT MIDNIGHT!" : ""}`, dbg: { me, profile, W: W3, CR, walker, get state() {
    return state;
  }, get catX() {
    return catX;
  }, get coins() {
    return coinsGot2;
  }, set coins(v) {
    coinsGot2 = v;
  }, get nBulbs() {
    return coins.length;
  }, get state() {
    return state;
  }, get clock() {
    return clockS;
  }, set clock(v) {
    clockS = v;
  }, win: () => win() }, update(dt) {
    t += dt;
    if (state !== "win") clockS += dt;
    if (D().hints) hint(state === "run" ? Math.abs(me.position.x - catX) < 3 && me.position.x < catX ? "CAT AHEAD! JUMP OVER IT (" + plugKey() + ")." : `RUN RIGHT \u25B6\uFE0E ALONG THE ROOFS TO THE SNAGGED CABLE (${Math.max(0, Math.ceil(34.8 - me.position.x))} M TO GO). JUMP THE GAPS: ${plugKey()}. BULBS ARE A BONUS.` : state === "plug" ? "WATCH THE COUNTDOWN. " + plugKey() + " WHEN IT SAYS NOW, NOT BEFORE." : "");
    if (state === "run") {
      const ox = CR.x;
      CR.x = 19 + Math.sin(t * 0.9) * 1.25;
      const dx = CR.x - ox;
      crBox.x0 += dx;
      crBox.x1 += dx;
      cradle.position.set(CR.x, CR.y, 0);
      if (walker.groundBox === crBox) me.position.x += dx;
      for (const k2 of crumbles) {
        if (k2.t < 0 && walker.groundBox === k2.b) {
          k2.t = 0;
          sfx("tick");
        }
        if (k2.t >= 0) {
          k2.t += dt;
          k2.m.position.x = k2.x + (k2.t < 0.45 ? Math.sin(t * 60) * 0.02 : 0);
          if (k2.t > 0.45) {
            k2.b.off = true;
            k2.m.position.y -= dt * 6;
          }
          if (k2.t > 3) {
            k2.t = -1;
            k2.b.off = false;
            k2.m.position.set(k2.x, k2.y - 0.05, 0);
          }
        }
      }
      catX += catDir * dt * 0.9;
      if (catX > 28.6 || catX < 25.6) catDir *= -1;
      cat.position.set(catX, yAt(catX), 0);
      cat.rotation.y = catDir > 0 ? 0 : Math.PI;
      tail.rotation.z = 0.5 + Math.sin(t * 4) * 0.3;
      bumpT -= dt;
      if (bumpT <= 0 && Math.abs(me.position.x - catX) < 0.4 && Math.abs(me.position.y - cat.position.y) < 0.6) {
        bumpT = 1;
        const sgn = me.position.x < catX ? -1 : 1;
        walker.vel.x = sgn * 7;
        walker.vy = 6;
        walker.onGround = false;
        sfx("bad");
        say("MIAOW! NEXT DOOR\u2019S CAT!", 1.4);
      }
      for (const c of coins) {
        if (!c.visible) continue;
        c.rotation.y += dt * 2;
        c.position.y += Math.sin(t * 3 + c.position.x) * 2e-3;
        if (Math.abs(c.position.x - me.position.x) < 0.4 && c.position.y - me.position.y > -0.3 && c.position.y - me.position.y < 1.7) {
          c.visible = false;
          coinsGot2++;
          sfx("tick");
        }
      }
      walker.update(dt);
      rim.position.set(me.position.x - 0.8, me.position.y + 2.2, me.position.z - 1.4);
      me.capeAir && me.capeAir(dt, !walker.onGround);
      if (walker.jumped) {
        sfx("jump");
        walker.jumped = false;
      }
      if (walker.groundBox && walker.groundBox.ice && Math.abs(walker.vel.x) > 1 && Math.random() < dt * 2) say("WHOA, ICE!", 0.6);
      for (let i = 0; i < CHECK.length; i++) if (me.position.x > CHECK[i][0] && walker.onGround) checkpoint = Math.max(checkpoint, i);
      if (me.position.y < 6.2 && lives && --lives <= 0) {
        me.position.y = 7;
        walker.vy = 0;
        lose("Out of lives! Back to the start of the rooftops.");
      } else if (me.position.y < 6.2) {
        say(lives ? `SLIPPED! ${lives} ${lives === 1 ? "LIFE" : "LIVES"} LEFT\u2026` : "SLIPPED! BACK UP YOU GO\u2026", 1.5);
        sfx("bad");
        const [cx, cy] = CHECK[checkpoint];
        me.position.set(cx + 0.3, cy + 0.3, 0);
        walker.vel.set(0, 0);
        walker.vy = 0;
      }
      if (me.position.x > 34.8 && walker.onGround) {
        state = "slide";
        slideT = 0;
        sfx("pick");
        say("FREED IT! GRAB THE CABLE AND SLIDE!", 2.5);
        scene2.remove(cable);
        cable = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([cablePts[0], new THREE.Vector3(12, 8, 2), new THREE.Vector3(30, 9.4, -0.5), new THREE.Vector3(35.65, 10.1, -0.3), new THREE.Vector3(36.6, 6.6, 2.4), new THREE.Vector3(37.5, 1.1, 3.6)]), 100, 0.02, 5), STD({ color: "#111" }));
        scene2.add(cable);
      }
      if (clockS >= 24 * 3600 - 10) lose("Too slow across the roofs. Midnight came before you freed the cable.");
      followCam(camera2, me.position, 6.6, 1.4, Math.PI, dt, 1.2, 5);
    } else if (state === "slide") {
      me.capeAir && me.capeAir(dt, true);
      slideT += dt;
      const hold = 0.8, dur = 4.2, k2 = Math.max(0, Math.min(1, (slideT - hold) / dur)), e = k2 < 0.5 ? 2 * k2 * k2 : 1 - Math.pow(-2 * k2 + 2, 2) / 2;
      const hand = slideCurve.getPointAt(e), tan = slideCurve.getTangentAt(Math.min(0.999, e));
      me.position.set(hand.x, hand.y - 1.55, hand.z);
      me.rotation.y = Math.atan2(tan.x, tan.z);
      me.rotation.x = 0.25 + Math.sin(slideT * 6) * 0.12 * k2;
      me.rotation.z = Math.sin(slideT * 4) * 0.15;
      hook.position.copy(hand);
      hook.visible = true;
      const sp = sparks.geometry.attributes.position.array;
      for (let i = 0; i < sparkV.length; i++) {
        if (sparkV[i].life <= 0 && slideT > hold && k2 < 1) {
          sparkV[i].spawn(hand);
        }
        sparkV[i].step(dt);
        sp[i * 3] = sparkV[i].x;
        sp[i * 3 + 1] = sparkV[i].y;
        sp[i * 3 + 2] = sparkV[i].z;
      }
      sparks.geometry.attributes.position.needsUpdate = true;
      const behind = hand.clone().addScaledVector(tan, 0.6).add(new THREE.Vector3(-2, -0.7, 1.7));
      camera2.position.lerp(slideT < hold ? new THREE.Vector3(33.4, 11, 4) : behind, Math.min(1, dt * (slideT < hold ? 3 : 6)));
      camera2.position.x += (Math.random() - 0.5) * 0.12 * k2;
      camera2.position.y += (Math.random() - 0.5) * 0.12 * k2;
      camera2.fov += ((slideT < hold ? 50 : 50 + 28 * Math.sin(k2 * Math.PI)) - camera2.fov) * Math.min(1, dt * 5);
      camera2.updateProjectionMatrix();
      camera2.lookAt(hand.x, hand.y - 0.9, hand.z);
      if (slideT > hold && Math.floor(slideT * 10) !== Math.floor((slideT - dt) * 10)) sfx("tick");
      if (k2 >= 1) {
        state = "plug";
        hook.visible = false;
        shake = 0.6;
        sfx("bad");
        clockS = 24 * 3600 - 10;
        lastBeat = -1;
        me.rotation.set(0, Math.PI * 0.9, 0);
        me.position.set(37.1, -0.6, 4.2);
        say("LANDED! PLUG IT IN AT EXACTLY MIDNIGHT!", 2.4);
      }
    } else if (state === "plug") {
      camera2.fov += (55 - camera2.fov) * Math.min(1, dt * 3);
      camera2.updateProjectionMatrix();
      camera2.position.lerp(new THREE.Vector3(35, 1.8, 8.2), dt * 2);
      camera2.lookAt(37.4, 1, 3.6);
      if (shake > 0) {
        shake -= dt;
        camera2.position.y += (Math.random() - 0.5) * shake * 0.6;
        camera2.position.x += (Math.random() - 0.5) * shake * 0.6;
      }
      const left = Math.ceil(24 * 3600 - clockS);
      if (left !== lastBeat && left >= 0) {
        lastBeat = left;
        if (left > 0) sfx("beep");
      }
      {
        const d = clockS - 24 * 3600;
        bigMsg(d >= -D().plugEarly ? `<span style="color:#39ff7a">NOW! ${plugKey()}!</span>` : `WAIT\u2026 ${left}<div style="font-size:0.28em;color:#fff">DON\u2019T PLUG IN YET: ${plugKey()} ON MIDNIGHT</div>`);
      }
      if (input.aHit) {
        const d = clockS - 24 * 3600;
        if (d >= -D().plugEarly && d <= D().plugLate) win();
        else if (d < -D().plugEarly) lose("Plugged in too early. The fuse blew with a bang.");
      }
      if (clockS - 24 * 3600 > D().plugLate) lose("Too late! You missed the stroke of midnight.");
    } else if (state === "win") {
      const ln = rocket ? lights.bulbs.length : litN();
      lights.bulbs.forEach((b, i) => b.visible = i < ln && (rocket || Math.sin(t * 4 + i * 0.9) > -0.5));
      if (rocket) {
        rocket.t += dt;
        if (rocket.t > 2.2) {
          rocket.vy += dt * 9;
          tree.position.y += rocket.vy * dt;
          tree.rotation.y += dt * rocket.vy * 0.3;
          if (!rocket.flame) {
            rocket.flame = new THREE.Mesh(new THREE.ConeGeometry(0.6, 2.2, 16), GLOW("#ff8020", 3));
            rocket.flame.rotation.x = Math.PI;
            rocket.flame.position.y = -1.1;
            tree.add(rocket.flame);
            sfx("jump");
          }
          rocket.flame.scale.set(1 + Math.sin(t * 40) * 0.15, 1 + Math.sin(t * 33) * 0.3, 1);
        }
      }
      mm.star.rotation.y += dt * 2;
      treeGlow.intensity = 6 + Math.sin(t * 5) * 2;
      camera2.fov += (55 - camera2.fov) * Math.min(1, dt * 3);
      camera2.updateProjectionMatrix();
      const ty = rocket ? Math.min(tree.position.y, tree.position.y * 0.6 + 6) : 0;
      camera2.position.lerp(new THREE.Vector3(4.5, 10.8 + ty * 0.5, 9.5 + ty * 0.2), dt * (rocket ? 1.5 : 0.6));
      camera2.lookAt(-0.6, 10 + ty, -2.6);
      crowd.forEach((m, i) => {
        m.position.y = -0.6 + Math.abs(Math.sin(t * 6 + i)) * 0.25;
      });
      for (const f of fw) {
        const u = f.userData;
        u.delay -= dt;
        if (u.delay > 0) continue;
        u.life += dt;
        const a = f.geometry.attributes.position.array;
        for (let j = 0; j < u.v.length; j++) {
          a[j * 3] += u.v[j].x * dt;
          a[j * 3 + 1] += u.v[j].y * dt - u.life * 0.6 * dt;
          a[j * 3 + 2] += u.v[j].z * dt;
          u.v[j].multiplyScalar(0.985);
        }
        f.geometry.attributes.position.needsUpdate = true;
        f.material.opacity = Math.max(0, 1 - u.life / 2.2);
        if (u.life > 2.4) {
          u.life = 0;
          u.delay = Math.random() * 0.8;
          const o = new THREE.Vector3(-6 + Math.random() * 20, 14 + Math.random() * 6, -10 - Math.random() * 10);
          for (let j = 0; j < u.v.length; j++) {
            a.set([o.x, o.y, o.z], j * 3);
            u.v[j].randomDirection().multiplyScalar(3 + Math.random() * 3);
          }
          f.material.color.setHSL(Math.random(), 1, 0.6).multiplyScalar(2);
        }
      }
    }
    crowd.forEach((m) => m.step(dt, 0));
    sn.tick(dt, me.position.x, 0);
    const until = 24 * 3600 - clockS;
    hud(`<div class="chip big">\u{1F552} <b style="color:${until < 10 && !plugged ? "#ff3f3f" : "#ffd23f"}">${clockStr(clockS)}</b> \xB7 \u{1F4A1} <b>${coinsGot2}/${coins.length}</b>${D().lives ? ' \xB7 <b style="color:#ff4f6a">' + "\u2665".repeat(Math.max(0, lives)) + '</b><b style="opacity:.3">' + "\u2665".repeat(Math.max(0, D().lives - lives)) + "</b>" : ""}</div>`);
  }, dispose() {
    renderer.localClippingEnabled = false;
    hud("");
    big.remove();
  } };
} };

// src/ticks.js
var JOBS = ["COLLECT 13 CANS", "GET GOTH CLOTHES", "FIND THE MIDNIGHT MASS", "PLUG IN THE TREE"];
var CSS2 = `#tick64{position:fixed;inset:0;z-index:60;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:clamp(6px,2vmin,14px);background:radial-gradient(ellipse at 50% 40%,#0b1a3a,#02040c 75%);color:#e8f6ff;font-family:'Russo One',sans-serif;padding:max(10px,env(safe-area-inset-top)) 16px max(10px,env(safe-area-inset-bottom));box-sizing:border-box;opacity:0;transition:opacity .25s}
#tick64.on{opacity:1}
#tick64 h2{margin:0;font-family:'Monoton','Russo One',sans-serif;font-weight:400;font-size:clamp(20px,6.5vmin,42px);letter-spacing:.08em;color:#bff8ff;text-shadow:0 0 6px #00d0ff,0 0 18px #00a0ff}
#tick64 .sub{font-size:clamp(10px,2.6vmin,13px);letter-spacing:.18em;color:#ff7ad0;text-shadow:0 0 6px #ff3fa4}
#tick64 ul{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:clamp(4px,1.6vmin,10px);width:min(560px,92vw)}
#tick64 li{display:flex;align-items:center;gap:14px;font-size:clamp(14px,4.4vmin,24px);letter-spacing:.06em;padding:clamp(4px,1.2vmin,8px) 14px;border:2px solid #5ef0ff33;border-radius:12px;background:#050b18c0;color:#7f93b0;position:relative}
#tick64 li.done{color:#e8f6ff;border-color:#5ef0ff88;box-shadow:0 0 10px #00d0ff33}
#tick64 li.next{color:#ffe14a;border-color:#ffe14a;box-shadow:0 0 14px #ffd23f66;animation:tk-pulse 1s ease-in-out infinite}
#tick64 li.lock{opacity:.55}
#tick64 li.film{font-size:clamp(12px,3.6vmin,19px)}
#tick64 .box{flex:none;width:1.4em;height:1.4em;border:2px solid currentColor;border-radius:6px;position:relative}
#tick64 svg{position:absolute;left:-.25em;top:-.55em;width:2em;height:2em;overflow:visible}
#tick64 svg path{fill:none;stroke:#39ff7a;stroke-width:5;stroke-linecap:round;stroke-linejoin:round;filter:drop-shadow(0 0 4px #39ff7a) drop-shadow(0 0 10px #39ff7a);stroke-dasharray:60;stroke-dashoffset:0}
#tick64 li.draw svg path{animation:tk-draw .45s ease-out both}
#tick64 .tap{font-size:clamp(10px,2.6vmin,13px);letter-spacing:.2em;color:#9fd0ff;opacity:0;transition:opacity .3s}
#tick64 .tap.on{opacity:1;animation:tk-blink 1.2s step-end infinite}
#tick64.shake{animation:tk-shake .35s}
#tick64.all h2{color:#fff3a8;text-shadow:0 0 6px #ffd23f,0 0 22px #ff9a00}
#tick64 .code{margin-top:4px;text-align:center;font-size:clamp(11px,3vmin,15px);line-height:1.5;color:#e8f6ff}
#tick64 .code b{display:inline-block;margin-top:4px;font-family:'VT323',monospace;font-size:clamp(26px,8vmin,46px);letter-spacing:.2em;color:#39ff7a;text-shadow:0 0 8px #39ff7a}
#tick64 li.go{cursor:pointer;transform:scale(1.04);transition:transform .25s}
#tick64 li.go .play{margin-left:auto;font-size:.8em;padding:.25em .7em;border:2px solid #ffe14a;border-radius:8px;background:#ffe14a22;animation:tk-blink 1.2s step-end infinite}
#tick64 li .lk{transition:transform .5s,opacity .5s}
#tick64 li.go .lk{transform:scale(1.8) rotate(-20deg);opacity:0}
#tick64 .endb{font:inherit;font-size:clamp(15px,4.6vmin,22px);letter-spacing:.08em;color:#ffe14a;background:#050b18e0;border:2px solid #ffe14a;border-radius:12px;padding:12px 26px;margin-top:8px;opacity:0;pointer-events:none;transition:opacity .4s;cursor:pointer;box-shadow:0 0 14px #ffd23f66}
#tick64 .endb.ready{opacity:1;pointer-events:auto}
@keyframes tk-draw{from{stroke-dashoffset:60}to{stroke-dashoffset:0}}
@keyframes tk-pulse{50%{box-shadow:0 0 24px #ffd23faa}}
@keyframes tk-blink{50%{opacity:.25}}
@keyframes tk-shake{20%{transform:translate(-6px,3px)}40%{transform:translate(5px,-4px)}60%{transform:translate(-4px,2px)}80%{transform:translate(3px,-1px)}}`;
var TICK = '<svg viewBox="0 0 40 40"><path d="M6 21 L16 31 L35 6"/></svg>';
function buzz() {
  const ac3 = audio();
  if (!ac3) return;
  const t = ac3.currentTime, o = ac3.createOscillator(), g = ac3.createGain(), f = ac3.createBiquadFilter();
  o.type = "sawtooth";
  o.frequency.value = 110;
  f.type = "lowpass";
  f.frequency.value = 900;
  o.connect(f);
  f.connect(g);
  g.connect(ac3.destination);
  g.gain.setValueAtTime(1e-4, t);
  g.gain.exponentialRampToValueAtTime(0.18, t + 0.02);
  g.gain.exponentialRampToValueAtTime(1e-4, t + 0.35);
  o.start(t);
  o.stop(t + 0.4);
}
function tickList({ done, just = 0, locked: locked2 = () => false, extra = "", title, auto = 0, next = 0, endBtn = "" }) {
  if (!document.getElementById("tick64css")) {
    const st = document.createElement("style");
    st.id = "tick64css";
    st.textContent = CSS2;
    document.head.appendChild(st);
  }
  return new Promise((res) => {
    const all = done.every(Boolean), el = document.createElement("div");
    el.id = "tick64";
    if (all && just) el.classList.add("all");
    const nextN = done.findIndex((d) => !d) + 1;
    const pick = !!(next || endBtn);
    if (pick) locked2 = (m) => next ? m >= next : false;
    el.innerHTML = `<div class="sub">CHRISTMAS EVE 2005 \xB7 THE NIGHT\u2019S LIST</div><h2>${title || (all ? "THE NIGHT IS SAVED" : just ? "LEVEL " + just + " DONE" : "TO DO")}</h2><ul>${JOBS.map((j, i) => {
      const n = i + 1, d = done[i] && n !== just;
      return `<li data-n="${n}" class="${d ? "done" : ""} ${locked2(n) && !done[i] ? "lock" : ""}"><span class="box">${d ? TICK : ""}</span><span>${j}</span>${locked2(n) && !done[i] ? '<span class="lk" style="margin-left:auto">\u{1F512}</span>' : ""}</li>`;
    }).join("")}<li class="${all ? "done" : "lock"} film"><span class="box"></span><span>${all ? "SCHEDULE A SCREENING" : "THE SHORT MOVIE"}</span><span style="margin-left:auto">${all ? "\u{1F513}" : "\u{1F512}"}</span></li></ul>${extra}${endBtn ? `<button class="endb">${endBtn}</button>` : ""}<div class="tap">${pick ? "" : auto ? "TAP TO SKIP" : "TAP TO CARRY ON"}</div>`;
    document.body.appendChild(el);
    requestAnimationFrame(() => el.classList.add("on"));
    let ready3 = false;
    const go = () => {
      if (!ready3) return;
      ready3 = false;
      removeEventListener("keydown", key, true);
      el.classList.remove("on");
      setTimeout(() => el.remove(), 260);
      res();
    };
    const key = (e) => {
      if (/Space|Enter|KeyE|KeyJ|Escape/.test(e.code)) {
        e.preventDefault();
        go();
      }
    };
    if (!pick) el.addEventListener("pointerdown", go);
    addEventListener("keydown", key, true);
    const arm2 = () => {
      ready3 = true;
      const b = next ? el.querySelector(`li[data-n="${next}"]`) : el.querySelector(".endb");
      if (!b) {
        el.addEventListener("pointerdown", go);
        return;
      }
      if (next) {
        b.classList.remove("lock");
        b.classList.add("next", "go");
        const lk = b.querySelector(".lk");
        if (lk) lk.textContent = "\u{1F513}";
        b.insertAdjacentHTML("beforeend", '<span class="play">PLAY \u25B6\uFE0E</span>');
        setTimeout(() => {
          const l2 = b.querySelector(".lk");
          if (l2) l2.remove();
        }, 700);
      }
      b.classList.add("ready");
      b.addEventListener("click", (e) => {
        e.stopPropagation();
        go();
      });
      for (const ev of ["pointerup", "touchend", "click"]) el.addEventListener(ev, (e) => {
        if (e.target.closest && e.target.closest("a")) return;
        go();
      }, { passive: true });
    };
    const arm = (ms) => setTimeout(() => {
      ready3 = true;
      el.querySelector(".tap").classList.add("on");
    }, ms);
    if (auto) setTimeout(() => {
      ready3 = true;
      go();
    }, auto);
    if (!just) {
      if (pick) setTimeout(arm2, 300);
      else arm(300);
      return;
    }
    setTimeout(() => {
      const wait = music.hit && music.hit() || 0;
      setTimeout(() => {
        const li = el.querySelector(`li[data-n="${just}"]`);
        if (!li) return;
        li.classList.add("done", "draw");
        li.querySelector(".box").innerHTML = TICK;
        buzz();
        el.classList.add("shake");
        setTimeout(() => el.classList.remove("shake"), 400);
        setTimeout(() => {
          const nx = el.querySelector(`li[data-n="${nextN && nextN !== just ? nextN : done.findIndex((d, i) => !d && i + 1 !== just) + 1}"]`);
          if (pick) {
            arm2();
            return;
          }
          if (nx && !all) {
            nx.classList.remove("lock");
            const lk = nx.lastElementChild;
            if (lk && lk.textContent === "\u{1F512}") lk.textContent = "\u{1F513}";
            nx.classList.add("next");
          }
        }, 600);
      }, wait * 1e3);
    }, 500);
    if (!pick) arm(auto ? 900 : 2800);
  });
}

// src/main.js
music.init();
var FILM_ORDER = ["l1_house", "l1_end", "l2_start", "l2_suitup", "l3_start", "l3_end", "l4_start", "l4_end"];
var filmList = () => FILM_ORDER.map((n) => n === "l2_suitup" && !hasClip(n) ? "l2_gothboy" : n).filter(hasClip);
var LEVELS = [
  { n: 1, key: "house", title: "39 HENSHAW STREET", desc: "Adam\u2019s can tree is 13 cans short. Find them all around the house before Gareth wakes up on the sofa and bins the lot.", mod: l1_house_default },
  { n: 2, key: "bus", title: "THE NIGHT BUS", desc: "Ride on the ROOF of the night bus to King\u2019s Cross. Jump for goth gear on the washing lines, duck the bridges, dodge the naff washing.", mod: l2_bus_default },
  { n: 3, key: "egg", title: "EGG, KING\u2019S CROSS", desc: "Goth night at Egg. Talk to the goths, get their questions right for clues and extra time, and find the Midnight Mass up in the Loft.", href: "egg.html" },
  { n: 4, key: "roof", title: "THE ROOFTOPS AT MIDNIGHT", desc: "Home with the Midnight Mass, just in time, but the tree cable snagged. Platform across the rooftops, then slide down the cable and plug in at exactly 12:00.", mod: l5_roof_default }
];
n64(true);
var FINAL = true;
var SCREEN_MSG = "MOVIE UNLOCKED! CONTACT ADAM TO SCHEDULE A SCREENING.";
var SCREEN_POP = "After a hugely successful opening day, the movie has gone back for redevelopment.<br><br>The studio is currently searching for writers, voice actors and a composer.<br><br>Think you've got what it takes?<br><span style='display:block;margin-top:6px;line-height:1.5'>APPLY NOW AT:<br><b>Henshaws Studios</b><br><b>The Henshaws WhatsApp Group Chat</b></span>";
var ROLES = [["WRITER", "a writer"], ["VOICE ACTOR", "a voice actor"], ["COMPOSER", "the composer"]];
function applyFor(role) {
  const text = `I finished The Henshaws! I hear the movie has gone back for redevelopment, and I'd like to apply to be ${role}.`;
  const thanks = () => card("APPLICATION SENT?", "Post it to Henshaws Studios (The Henshaws WhatsApp Group Chat), and the studio will be in touch.", [["OK", () => {
  }]]);
  if (navigator.share) {
    navigator.share({ text }).then(thanks, (e) => {
      if (e && e.name === "AbortError") return;
      window.open("https://wa.me/?text=" + encodeURIComponent(text), "_blank");
      thanks();
    });
    return;
  }
  window.open("https://wa.me/?text=" + encodeURIComponent(text), "_blank");
  thanks();
}
var roles = () => card("WHICH ROLE?", "Pick the job you want. Your phone opens a ready-made message to send to:<br><span style='display:block;margin-top:6px;line-height:1.5'><b>Henshaws Studios</b><br><b>The Henshaws WhatsApp Group Chat</b></span>", [...ROLES.map(([l, r]) => [l, () => applyFor(r)]), ["BACK", () => screening(), "alt"]]);
var screening = () => card("SCHEDULE A SCREENING", SCREEN_POP, [["I'M INTERESTED", roles], ["OK", () => {
}, "alt"]]);
var filmHtml = () => '<div class="code">\u{1F513} MOVIE UNLOCKED!<br>' + SCREEN_POP + "</div>";
var SAVE_KEY = FINAL ? "henshaws_final" : "henshaws";
var save = JSON.parse(localStorage.getItem(SAVE_KEY) || "{}");
var doneArr = () => [1, 2, 3, 4].map((n) => !!save["done" + n]);
var locked = (n) => FINAL && n > 1 && !save["done" + (n - 1)] && !save["done" + n];
async function ticked(n) {
  const all = doneArr().every(Boolean), first = all && !save.allShown;
  if (first) {
    save.allShown = true;
    store();
  }
  const next = n < 4 ? n === 2 ? 3 : n + 1 : 0;
  const film = !next && all;
  await tickList({ done: doneArr(), just: n, locked, extra: film ? filmHtml() : "", next, endBtn: next ? "" : "THE END \u25B6\uFE0E" });
}
var who = "adam";
var store = () => localStorage.setItem(SAVE_KEY, JSON.stringify(save));
var scene = null;
var camera = new THREE.PerspectiveCamera(55, 1, 0.1, 100);
var current = null;
function hubPage(p) {
  $("hub").dataset.page = p;
  const f = $("hub").querySelector(`#hub${p === "main" ? "Main" : p === "diff" ? "Diff" : "Levels"} button`);
  if (f && matchMedia("(hover:hover)").matches) f.focus({ preventScroll: true });
}
$("playBtn").onclick = () => hubPage("diff");
$("selBtn").onclick = () => hubPage("levels");
$("goBtn").onclick = () => startLevel(FINAL ? doneArr().indexOf(false) + 1 || 1 : 1);
document.querySelectorAll("#hub [data-back]").forEach((b) => b.onclick = () => hubPage(b.dataset.back));
function showHub(page = "main") {
  renderer.clippingPlanes = [];
  music.stop();
  testBtn(false);
  n64(true);
  setWatchable(false);
  hubPage(typeof page === "string" ? page : "main");
  controls("none");
  $("hub").classList.add("show");
  $("back").hidden = true;
  hud("");
  hideCard();
  const Df = $("diff");
  Df.innerHTML = "";
  for (const d of Object.keys(DIFFS)) {
    const b = document.createElement("button");
    b.textContent = DIFFS[d].label;
    if (d === diffName()) b.className = "sel";
    b.onclick = () => {
      setDiff(d);
      Df.querySelectorAll("button").forEach((x) => x.classList.toggle("sel", x === b));
      $("diffBlurb").textContent = DIFFS[d].blurb;
    };
    Df.appendChild(b);
  }
  $("diffBlurb").textContent = DIFFS[diffName()].blurb;
  hint("");
  {
    const pb = $("playBtn");
    pb.style.display = "none";
    let box2 = $("diffMain");
    if (!box2) {
      box2 = document.createElement("div");
      box2.id = "diffMain";
      pb.after(box2);
    }
    box2.innerHTML = '<div class="dl">SELECT DIFFICULTY</div><div class="dr"></div>';
    const row = box2.querySelector(".dr");
    for (const d of Object.keys(DIFFS)) {
      const b = document.createElement("button");
      b.className = "dp" + (d === diffName() ? " sel" : "");
      b.textContent = DIFFS[d].label;
      b.onclick = () => {
        setDiff(d);
        row.querySelectorAll("button").forEach((x) => x.classList.toggle("sel", x === b));
      };
      row.appendChild(b);
    }
    let go = $("startMain");
    if (!go) {
      go = document.createElement("button");
      go.id = "startMain";
      go.className = "m64 sel";
      go.textContent = "START GAME";
      box2.after(go);
    }
    go.onclick = () => hubPage("levels");
    $("selBtn").classList.remove("sel");
  }
  const L = $("levels");
  L.innerHTML = "";
  if (FINAL) {
    const ob = document.getElementById("watchBtn");
    if (ob) ob.remove();
    const all = doneArr().every(Boolean), wb = document.createElement("button");
    wb.id = "watchBtn";
    wb.className = "m64 alt" + (all ? " open" : " locked");
    const label = () => all ? "\u{1F3AC} SCHEDULE A SCREENING<small>MOVIE UNLOCKED! CONTACT ADAM</small>" : "\u{1F512} THE SHORT MOVIE<small>COMPLETE THE GAME TO UNLOCK IT</small>";
    wb.innerHTML = label();
    let tmo = 0;
    wb.onclick = () => {
      if (all) {
        screening();
        return;
      }
      wb.classList.add("nudge");
      clearTimeout(tmo);
      tmo = setTimeout(() => wb.classList.remove("nudge"), 600);
    };
    $("watchSlot").appendChild(wb);
  } else cineReady.then(() => {
    {
      const ob = document.getElementById("watchBtn");
      if (ob) return;
    }
    const f = filmFile(), list = filmList();
    if (!f && !list.length) return;
    const wb = document.createElement("button");
    wb.id = "watchBtn";
    wb.className = "m64 alt";
    wb.textContent = "WATCH THE FILM";
    wb.onclick = async () => {
      $("hub").classList.remove("show");
      if (f) await playFilm(f);
      else await playClips(list);
      showHub();
    };
    $("watchSlot").appendChild(wb);
  });
  const nextUp = (LEVELS.find((l) => !locked(l.n) && !save["done" + l.n]) || {}).n;
  for (const l of LEVELS) {
    const b = document.createElement("button");
    b.className = "lv";
    const lk = locked(l.n), dn = save["done" + l.n];
    if (lk) b.classList.add("locked");
    if (dn) b.classList.add("ticked");
    b.innerHTML = `<span class="n">LEVEL ${l.n} \xB7 ${["COLLECT 13 CANS", "GET GOTH CLOTHES", "FIND THE MIDNIGHT MASS", "PLUG IN THE TREE"][l.n - 1]}</span><span class="t">${l.title}</span><span class="d">${lk ? "LOCKED. FINISH LEVEL " + (l.n - 1) + " TO UNLOCK IT." : l.desc}</span>${dn ? '<span class="tk">\u2713</span>' : lk ? '<span class="pad">\u{1F512}</span>' : ""}`;
    if (l.n === nextUp) b.classList.add("next");
    b.onclick = () => {
      if (!locked(l.n)) startLevel(l.n);
    };
    L.appendChild(b);
  }
  if (FINAL) {
    const all = doneArr().every(Boolean), b = document.createElement("button");
    b.className = "lv film" + (all ? "" : " locked");
    b.innerHTML = `<span class="n">THE REWARD \xB7 ONE CAN SHORT</span><span class="t">${all ? "SCHEDULE A SCREENING" : "THE SHORT MOVIE"}</span><span class="d">${all ? SCREEN_MSG : "LOCKED. COMPLETE THE GAME TO UNLOCK THE SHORT MOVIE."}</span><span class="pad">${all ? "\u{1F3AC}" : "\u{1F512}"}</span>`;
    b.onclick = () => {
      if (all) screening();
    };
    L.appendChild(b);
  }
  if (FINAL) {
    let rb = $("restartAll");
    if (rb) rb.remove();
    if (doneArr().some(Boolean)) {
      rb = document.createElement("button");
      rb.id = "restartAll";
      rb.className = "m64 alt";
      rb.textContent = "\u21BA RESTART FROM THE BEGINNING";
      rb.onclick = () => card("START AGAIN?", "This locks the levels and the short movie again, and you play from level 1.", [["YES, START AGAIN", () => {
        for (const n of [1, 2, 3, 4]) delete save["done" + n];
        store();
        showHub("levels");
      }], ["NO", () => {
      }]]);
      $("hubLevels").querySelector(".row64").before(rb);
    }
  }
  $("hubLevels").classList.toggle("alldone", doneArr().every(Boolean));
  if (current && current.dispose) current.dispose();
  current = null;
  scene = null;
  curtain(false);
}
var CANTREE = '<svg width="84" height="84" viewBox="0 0 70 74" aria-hidden="true"><g transform="translate(0,4)"><rect x="4" y="10" width="62" height="60" rx="30" fill="#ffd23f" opacity="0"><animate attributeName="opacity" values="0;0;.18;.1;0" keyTimes="0;0.7;0.76;0.9;1" dur="3.4s" repeatCount="indefinite"/></rect><g opacity="0"><rect x="11" y="54" width="10" height="13" rx="2" fill="#d9dee6"/><rect x="11" y="58" width="10" height="3" fill="#fff" opacity=".55"/><ellipse cx="16" cy="55" rx="5" ry="1.6" fill="#f4f6f8"/><animate attributeName="opacity" values="0;0;1;1;0" keyTimes="0;0.0;0.04;0.92;1" dur="3.4s" repeatCount="indefinite"/></g><g opacity="0"><rect x="23" y="54" width="10" height="13" rx="2" fill="#3fae5a"/><rect x="23" y="58" width="10" height="3" fill="#fff" opacity=".55"/><ellipse cx="28" cy="55" rx="5" ry="1.6" fill="#f4f6f8"/><animate attributeName="opacity" values="0;0;1;1;0" keyTimes="0;0.062;0.102;0.92;1" dur="3.4s" repeatCount="indefinite"/></g><g opacity="0"><rect x="35" y="54" width="10" height="13" rx="2" fill="#d9dee6"/><rect x="35" y="58" width="10" height="3" fill="#fff" opacity=".55"/><ellipse cx="40" cy="55" rx="5" ry="1.6" fill="#f4f6f8"/><animate attributeName="opacity" values="0;0;1;1;0" keyTimes="0;0.124;0.164;0.92;1" dur="3.4s" repeatCount="indefinite"/></g><g opacity="0"><rect x="47" y="54" width="10" height="13" rx="2" fill="#3fae5a"/><rect x="47" y="58" width="10" height="3" fill="#fff" opacity=".55"/><ellipse cx="52" cy="55" rx="5" ry="1.6" fill="#f4f6f8"/><animate attributeName="opacity" values="0;0;1;1;0" keyTimes="0;0.186;0.226;0.92;1" dur="3.4s" repeatCount="indefinite"/></g><g opacity="0"><rect x="17" y="40" width="10" height="13" rx="2" fill="#d9dee6"/><rect x="17" y="44" width="10" height="3" fill="#fff" opacity=".55"/><ellipse cx="22" cy="41" rx="5" ry="1.6" fill="#f4f6f8"/><animate attributeName="opacity" values="0;0;1;1;0" keyTimes="0;0.248;0.288;0.92;1" dur="3.4s" repeatCount="indefinite"/></g><g opacity="0"><rect x="29" y="40" width="10" height="13" rx="2" fill="#3fae5a"/><rect x="29" y="44" width="10" height="3" fill="#fff" opacity=".55"/><ellipse cx="34" cy="41" rx="5" ry="1.6" fill="#f4f6f8"/><animate attributeName="opacity" values="0;0;1;1;0" keyTimes="0;0.31;0.35;0.92;1" dur="3.4s" repeatCount="indefinite"/></g><g opacity="0"><rect x="41" y="40" width="10" height="13" rx="2" fill="#d9dee6"/><rect x="41" y="44" width="10" height="3" fill="#fff" opacity=".55"/><ellipse cx="46" cy="41" rx="5" ry="1.6" fill="#f4f6f8"/><animate attributeName="opacity" values="0;0;1;1;0" keyTimes="0;0.372;0.412;0.92;1" dur="3.4s" repeatCount="indefinite"/></g><g opacity="0"><rect x="23" y="26" width="10" height="13" rx="2" fill="#3b7bd8"/><rect x="23" y="30" width="10" height="3" fill="#fff" opacity=".55"/><ellipse cx="28" cy="27" rx="5" ry="1.6" fill="#f4f6f8"/><animate attributeName="opacity" values="0;0;1;1;0" keyTimes="0;0.434;0.474;0.92;1" dur="3.4s" repeatCount="indefinite"/></g><g opacity="0"><rect x="35" y="26" width="10" height="13" rx="2" fill="#e0413a"/><rect x="35" y="30" width="10" height="3" fill="#fff" opacity=".55"/><ellipse cx="40" cy="27" rx="5" ry="1.6" fill="#f4f6f8"/><animate attributeName="opacity" values="0;0;1;1;0" keyTimes="0;0.496;0.536;0.92;1" dur="3.4s" repeatCount="indefinite"/></g><g opacity="0"><rect x="29" y="12" width="10" height="13" rx="2" fill="#e0413a"/><rect x="29" y="16" width="10" height="3" fill="#fff" opacity=".55"/><ellipse cx="34" cy="13" rx="5" ry="1.6" fill="#f4f6f8"/><animate attributeName="opacity" values="0;0;1;1;0" keyTimes="0;0.558;0.598;0.92;1" dur="3.4s" repeatCount="indefinite"/></g></g><g opacity="0"><polygon points="35,0 37.4,6 43.5,6 38.6,9.6 40.5,15.5 35,12 29.5,15.5 31.4,9.6 26.5,6 32.6,6" fill="#ffe14a" style="filter:drop-shadow(0 0 4px #ffd23f)"/><animate attributeName="opacity" values="0;0;1;1;0" keyTimes="0;0.68;0.72;0.92;1" dur="3.4s" repeatCount="indefinite"/></g></svg>';
function curtain(on2) {
  let c = document.getElementById("curtain");
  if (!c) {
    c = document.createElement("div");
    c.id = "curtain";
    c.style.cssText = "position:fixed;inset:0;background:#000;z-index:19;pointer-events:none;opacity:0;transition:opacity .25s;display:grid;place-items:center";
    document.body.appendChild(c);
    c.innerHTML = '<div style="text-align:center">' + CANTREE + '<div style="margin-top:14px;font:13px Russo One,sans-serif;letter-spacing:.2em;color:#bff8ff;text-shadow:0 0 8px #00d0ff">LOADING</div></div>';
  }
  c.style.transition = on2 ? "none" : "opacity .25s";
  c.style.opacity = on2 ? 1 : 0;
}
async function startLevel(n, opts = {}) {
  testBtn(false);
  curtain(true);
  setWatchable(false);
  music.stop();
  clearHolds();
  hint("");
  renderer.clippingPlanes = [];
  if (current && current.dispose) current.dispose();
  current = null;
  scene = null;
  const l = LEVELS[n - 1];
  if (opts.before) {
    $("hub").classList.remove("show");
    await playClips(opts.before);
    const m = /^l(\d)_end$/.exec(opts.before[0]);
    if (m) {
      save["done" + m[1]] = true;
      store();
      await ticked(+m[1]);
    }
  }
  if (opts.clips !== false) {
    $("hub").classList.remove("show");
    await playClips(["l" + n + "_start"]);
  }
  const hero = await heroCard(n);
  if (l.href) {
    leaving = true;
    location.href = `${l.href}?who=${who}&from=hub`;
    return;
  }
  $("hub").classList.remove("show");
  $("back").hidden = false;
  curN = n;
  setWatchable(false);
  card("LEVEL " + n, l.title + "<br><br>LOADING\u2026", []);
  const ctx = {
    who: hero,
    chosen: who,
    // each level has its own hero (user, 25 Dec): Adam in the house and on the bus, Nathan in Egg, Adz on the roofs
    async finish(win, text, o = {}) {
      hint("");
      setWatchable(false);
      testBtn(false);
      if (win) {
        save["done" + n] = true;
        store();
        if (!o.noClip) await playClips([hasClip("l" + n + "_end_game") ? "l" + n + "_end_game" : "l" + n + "_end"]);
        await ticked(n);
      }
      const next = n === 2 ? 3 : n + 1;
      if (win) {
        if (n < 4) startLevel(next);
        else showHub();
        return;
      }
      const btns = win ? n < 4 ? [["NEXT LEVEL \u25B6\uFE0E", () => startLevel(next)], ["PLAY AGAIN", () => startLevel(n, { clips: false }), "alt"], ["LEVELS", showHub, "alt"]] : [["PLAY AGAIN", () => startLevel(4, { clips: false })], ["LEVELS", showHub, "alt"]] : [["TRY AGAIN", () => startLevel(n, { clips: false })], ["LEVELS", showHub, "alt"]];
      card(win ? text.title : text.title, text.body, btns);
    }
  };
  const slow = setTimeout(() => {
    if (curN === n && !current) {
      curtain(false);
      card("LEVEL " + n, l.title + "<br><br>STILL LOADING\u2026<br><small>A slow connection can take a minute.</small>", [["TRY AGAIN", () => location.reload()], ["LEVELS", showHub, "alt"]]);
    }
  }, 3e4);
  try {
    current = await l.mod.start(ctx);
  } catch (e) {
    clearTimeout(slow);
    console.error(e);
    curtain(false);
    card("OOPS", "This level didn\u2019t load. Check the connection and try again.<br><small>" + String(e && e.message || e).replace(/[<>&]/g, "") + "</small>", [["TRY AGAIN", () => startLevel(n, { clips: false })], ["LEVELS", showHub, "alt"]]);
    return;
  }
  clearTimeout(slow);
  scene = current.scene;
  camera = current.camera;
  resize(camera);
  for (let i = 0; i < 3; i++) {
    try {
      current.update(1 / 60);
    } catch (e) {
      console.error(e);
    }
    draw(scene, camera, 1 / 60);
    await new Promise((r) => requestAnimationFrame(r));
  }
  hideCard();
  curtain(false);
  setWatchable(true);
  testBtn(true);
}
function testBtn(on2) {
  let b = document.getElementById("testWin");
  if (FINAL) return;
  if (!b) {
    b = document.createElement("button");
    b.id = "testWin";
    b.textContent = "TEST: FINISH LEVEL";
    b.style.cssText = 'position:fixed;z-index:25;left:50%;top:calc(8px + env(safe-area-inset-top));transform:translateX(-50%);font:10px "Russo One",sans-serif;letter-spacing:.06em;color:#ffe14a;background:#050b18cc;border:1px dashed #ffe14a88;border-radius:8px;padding:6px 10px';
    document.body.appendChild(b);
    b.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (current && current.testWin) {
        current.testWin();
        testBtn(false);
      }
    });
  }
  b.style.display = on2 ? "" : "none";
}
try {
  localStorage.setItem("henshaws_build", FINAL ? "final" : "test");
} catch (e) {
}
var HEROES = { adam: ["ADAM", "THE BOY WONDER", "GOTH BOY"], nathan: ["NATHAN", "THE SERIOUS ONE", "GOTH NAT"], adz: ["HAIRY ADZ", "THE ADVENTURER", "GOTH HAIRY ADAM"] };
var LEVEL_HERO = { 1: "adam", 3: "nathan", 4: "adz" };
var PORTRAIT = (w) => `models/faces/${w}.webp`;
function heroCard(n) {
  return new Promise((res) => {
    const el = document.createElement("div");
    el.id = "hero64";
    document.body.appendChild(el);
    hideCard();
    const done = (w2) => {
      el.classList.add("out");
      setTimeout(() => el.remove(), 250);
      removeEventListener("keydown", key, true);
      res(w2);
    };
    let key = () => {
    };
    if (n === 2) {
      const order = ["adam", "nathan", "adz"];
      let sel2 = Math.max(0, order.indexOf(save.busWho || "adam"));
      el.innerHTML = `<div class="h64t">PICK YOUR HENSHAW</div><div class="h64sub">WHO RIDES THE NIGHT BUS?</div><div class="h64row">${order.map((w2) => `<button class="h64c" data-w="${w2}"><span class="h64face f-${w2}"></span><b>${HEROES[w2][0]}</b><i>${HEROES[w2][1]}</i></button>`).join("")}</div><div class="h64tip">${matchMedia("(pointer: coarse)").matches ? "TAP ONE" : "TAP ONE \xB7 OR \u25C0\uFE0E \u25B6\uFE0E AND SPACE"}</div>`;
      const btns = [...el.querySelectorAll(".h64c")];
      el.querySelectorAll(".h64face").forEach((x) => x.style.backgroundImage = `url(${PORTRAIT(x.className.match(/f-(\w+)/)[1])})`);
      const mark = () => btns.forEach((b, i) => b.classList.toggle("sel", i === sel2));
      mark();
      const pick = (w2) => {
        save.busWho = w2;
        store();
        done(w2);
      };
      btns.forEach((b, i) => b.addEventListener("click", () => pick(order[i])));
      key = (e) => {
        if (e.repeat) return;
        if (/Arrow(Left|Right)|Key[AD]/.test(e.code)) {
          sel2 = (sel2 + (/Right|KeyD/.test(e.code) ? 1 : 2)) % 3;
          mark();
        } else if (/Space|Enter|KeyE/.test(e.code)) pick(order[sel2]);
        else return;
        e.preventDefault();
        e.stopImmediatePropagation();
      };
      addEventListener("keydown", key, true);
      return;
    }
    const w = LEVEL_HERO[n] || "adam";
    el.innerHTML = `<div class="h64sub">LEVEL ${n}</div><div class="h64sub">YOU ARE PLAYING AS</div><div class="h64face big f-${w}"></div><div class="h64t">${n >= 3 ? HEROES[w][2] : HEROES[w][0]}</div><div class="h64sub">${n >= 3 ? HEROES[w][0] : HEROES[w][1]}</div><div class="h64mis">${(LEVELS[n - 1] || {}).desc || ""}</div><div class="h64tip">TAP TO GO</div>`;
    el.querySelector(".h64face").style.backgroundImage = `url(${PORTRAIT(n >= 3 ? w + "_goth" : w)})`;
    const t = setTimeout(() => done(w), 4800);
    el.addEventListener("pointerdown", () => {
      clearTimeout(t);
      done(w);
    });
    key = (e) => {
      if (/Space|Enter|KeyE|Escape/.test(e.code)) {
        e.preventDefault();
        e.stopImmediatePropagation();
        clearTimeout(t);
        done(w);
      }
    };
    addEventListener("keydown", key, true);
  });
}
var curN = 0;
var leaving = false;
var quit = () => {
  clearHolds();
  hint("");
  if (current && current.dispose) current.dispose();
  current = null;
  showHub();
};
setupWatch({
  items: () => [["RESUME", () => {
  }], ...current && current.view ? [["VIEW: " + current.view.name() + " \u25B8", () => current.view.toggle()]] : [], ...curN === 2 ? [["MUSIC: " + (music.on ? "ON" : "OFF") + " \u25B8", () => music.toggle()]] : [], ["RESTART", () => startLevel(curN, { clips: false })], ["LEVEL SELECT", () => {
    quit();
    hubPage("levels");
  }], ["TITLE", quit]],
  clock: () => {
    const d = current && current.dbg;
    return d && typeof d.clock === "number" ? d.clock : null;
  },
  mission: () => {
    const l = LEVELS[curN - 1];
    if (!l) return "";
    const esc = (t) => String(t).replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]);
    const prog = current && current.progress && current.progress() || "";
    const touch = matchMedia("(pointer: coarse)").matches, C = touch ? { move: "JOYSTICK", jump: "J", pause: "S", duck: "PULL THE JOYSTICK DOWN", plug: "J" } : { move: "WASD / ARROWS", jump: "SPACE", pause: "ESC / P", duck: "SHIFT / DOWN", plug: "SPACE" };
    const ctl = [[C.move, "MOVE"], [C.jump, curN === 4 ? "JUMP, AND PLUG IN AT MIDNIGHT" : "JUMP"], ...curN === 2 ? [[C.duck, "DUCK / DROP FLAT"]] : [], ...curN === 1 && !touch ? [["C", "EYES / ABOVE VIEW"]] : [], [C.pause, "PAUSE (THIS SCREEN)"]];
    return `<h4>MISSION \xB7 LEVEL ${curN}</h4><p>${esc(l.desc || l.blurb || l.title || "")}</p>${prog ? `<p class="pg">${esc(prog)}</p>` : ""}${mission.tip ? `<p class="tp">\u2192 ${esc(mission.tip)}</p>` : ""}<h4 style="margin-top:10px">CONTROLS</h4><p class="ctl">${ctl.map(([k, v]) => `<b>${k}</b> ${v}`).join("<br>")}</p>`;
  },
  label: () => "LV " + curN
});
$("back").onclick = () => {
  clearHolds();
  hint("");
  if (current && current.dispose) current.dispose();
  current = null;
  showHub();
};
addEventListener("resize", () => resize(camera));
for (const ev of ["orientationchange", "pageshow", "fullscreenchange", "webkitfullscreenchange"]) addEventListener(ev, () => setTimeout(() => resize(camera), 120));
if (window.visualViewport) visualViewport.addEventListener("resize", () => resize(camera));
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) setTimeout(() => resize(camera), 120);
});
{
  let lw = 0, lh = 0;
  setInterval(() => {
    if (innerWidth !== lw || innerHeight !== lh) {
      lw = innerWidth;
      lh = innerHeight;
      resize(camera);
    }
  }, 500);
}
var last = performance.now();
function loop(t) {
  const dt = Math.min(0.05, (t - last) / 1e3);
  last = t;
  pollInput();
  music.setPaused(pause.on || watch.open);
  if (current) {
    try {
      if (!pause.on && !watch.open) current.update(dt);
      else if (current.idle) current.idle();
    } catch (e) {
      console.error(e);
    }
  }
  if (scene && camera) draw(scene, camera, dt);
  clearHits();
  requestAnimationFrame(loop);
}
var q = new URLSearchParams(location.search);
var startAt = +(location.hash.match(/level=(\d)/) || [])[1];
if (startAt && LEVELS[startAt - 1] && !LEVELS[startAt - 1].href) {
  const after = q.get("after");
  startLevel(startAt, after ? { before: ["l" + after + "_end"] } : { clips: false });
} else {
  n64(true);
  showHub();
}
var goFull = () => {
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
addEventListener("keyup", (e) => {
  if (e.code === "Enter" || e.code === "Space") goFull();
}, true);
var wake = () => {
  const a = audio();
  if (a && a.state === "suspended") a.resume();
  removeEventListener("pointerdown", wake, true);
  removeEventListener("keydown", wake, true);
};
addEventListener("pointerdown", wake, true);
addEventListener("keydown", wake, true);
requestAnimationFrame((t) => {
  last = t;
  loop(t);
});
{
  let idle = 0;
  setInterval(() => {
    const vis = (id) => {
      const e = document.getElementById(id);
      return !!(e && e.isConnected);
    };
    const busy = document.hidden || !!current || vis("tick64") || vis("hero64") || vis("errbox") || !!document.querySelector("video") || $("hub").classList.contains("show") || $("card").classList.contains("show") || watch.open || leaving;
    idle = busy ? 0 : idle + 1;
    if (idle >= 10) {
      idle = 0;
      console.warn("safety net: nothing on screen, back to the levels");
      try {
        clearHolds();
        hideCard();
        curtain(false);
        showHub("levels");
      } catch (e) {
        location.reload();
      }
    }
  }, 1e3);
}
window.__hs = { startLevel, showHub, tick: (n) => ticked(n), save, get current() {
  return current;
}, input };
