// 3D globe: every PUMO hub with light arcs flowing out from the KCT branch.
import * as THREE from 'three';

const R = 2;
function toVec(lat, lon, r = R) {
  const phi = (90 - lat) * Math.PI / 180, theta = (lon + 180) * Math.PI / 180;
  return new THREE.Vector3(-r * Math.sin(phi) * Math.cos(theta), r * Math.cos(phi), r * Math.sin(phi) * Math.sin(theta));
}

// A faint arc with a bright comet travelling from KCT to the hub.
function arcMaterial(len) {
  return new THREE.ShaderMaterial({
    uniforms: { uT: { value: 0 }, uLen: { value: len } },
    vertexShader: 'attribute float lineDistance; varying float vD; void main(){ vD = lineDistance; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: `uniform float uT; uniform float uLen; varying float vD;
      void main(){ float k = fract(uT) - vD/uLen; float head = k > 0.0 ? exp(-k*9.0) : 0.0;
        vec3 c = mix(vec3(1.0,0.55,0.1), vec3(1.0,0.9,0.6), head);
        gl_FragColor = vec4(c, 0.18 + head*0.9); }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
}

export function initGlobe({ canvas, tipEl, locations }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
  camera.position.set(0, 0, 8.6);

  const globe = new THREE.Group();
  scene.add(globe);

  // Base sphere + night-earth texture (falls back to plain if it can't load)
  const baseMat = new THREE.MeshBasicMaterial({ color: '#0b1430' });
  globe.add(new THREE.Mesh(new THREE.SphereGeometry(R * 0.995, 64, 64), baseMat));
  new THREE.TextureLoader().load('https://unpkg.com/three-globe@2.31.0/example/img/earth-dark.jpg', (tex) => {
    tex.colorSpace = THREE.SRGBColorSpace;
    baseMat.map = tex; baseMat.color.set('#ffffff'); baseMat.needsUpdate = true;
  });

  // Dot shell
  const n = 2200, dp = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const y = 1 - (i / (n - 1)) * 2, r = Math.sqrt(1 - y * y), th = i * Math.PI * (3 - Math.sqrt(5));
    dp.set([Math.cos(th) * r * R * 1.01, y * R * 1.01, Math.sin(th) * r * R * 1.01], i * 3);
  }
  const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(dp, 3));
  globe.add(new THREE.Points(dg, new THREE.PointsMaterial({ color: '#3b5bdb', size: 0.018, transparent: true, opacity: 0.45 })));

  // Atmosphere
  const atm = new THREE.Mesh(
    new THREE.SphereGeometry(R * 1.12, 64, 64),
    new THREE.ShaderMaterial({
      vertexShader: 'varying vec3 vN; void main(){ vN = normalize(normalMatrix*normal); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
      fragmentShader: 'varying vec3 vN; void main(){ float i = pow(0.62 - dot(vN, vec3(0,0,1.0)), 3.0); gl_FragColor = vec4(1.0,0.62,0.2,1.0)*i*0.8; }',
      blending: THREE.AdditiveBlending, side: THREE.BackSide, transparent: true, depthWrite: false,
    })
  );
  scene.add(atm);

  // Markers + arcs
  const home = locations.find((l) => l.home);
  const homeV = toVec(home.lat, home.lon);
  const markers = [];
  const hits = [];
  const arcs = [];
  locations.forEach((l) => {
    const p = toVec(l.lat, l.lon, R * 1.01);
    const color = l.home ? '#f5a91c' : '#22d3ee';
    const m = new THREE.Mesh(new THREE.SphereGeometry(l.home ? 0.055 : 0.035, 16, 16), new THREE.MeshBasicMaterial({ color }));
    m.position.copy(p); m.userData = l;
    globe.add(m); markers.push(m);
    const hit = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), new THREE.MeshBasicMaterial());
    hit.visible = false; hit.userData = l; m.add(hit); hits.push(hit);
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.05, 0.065, 32), new THREE.MeshBasicMaterial({ color, transparent: true, side: THREE.DoubleSide }));
    ring.position.copy(p); ring.lookAt(p.clone().multiplyScalar(2)); ring.userData.pulse = Math.random() * 2;
    globe.add(ring); m.userData.ring = ring;

    if (!l.home) {
      const dist = homeV.distanceTo(p);
      const mid = homeV.clone().add(p).multiplyScalar(0.5).normalize().multiplyScalar(R + dist * 0.35 + 0.05);
      const curve = new THREE.QuadraticBezierCurve3(homeV.clone().multiplyScalar(1.01), mid, p);
      const geo = new THREE.BufferGeometry().setFromPoints(curve.getPoints(80));
      const line = new THREE.Line(geo, arcMaterial(curve.getLength()));
      line.computeLineDistances();
      globe.add(line); arcs.push(line);
    }
  });

  // Face India
  const target = { y: -Math.atan2(homeV.x, homeV.z) - 0.35, x: 0.3 };
  globe.rotation.set(target.x, target.y, 0);

  // Drag with inertia
  let dragging = false, lx = 0, ly = 0, vx = 0, vy = 0, idle = 0;
  canvas.addEventListener('pointerdown', (e) => { dragging = true; lx = e.clientX; ly = e.clientY; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointerup', () => (dragging = false));
  canvas.addEventListener('pointermove', (e) => {
    if (dragging) {
      vx = (e.clientX - lx) * 0.005; vy = (e.clientY - ly) * 0.003; lx = e.clientX; ly = e.clientY; idle = 0;
    }
    hover(e);
  });

  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  function show(l) { tipEl.innerHTML = `${l.name}<small>${l.home ? 'Your branch · Coimbatore' : 'PUMO hub'}</small>`; }
  function hover(e) {
    const b = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(hits)[0];
    if (hit) show(hit.object.userData);
  }
  show(home);
  let cycle = 0;
  setInterval(() => { if (idle > 120) show(locations[(cycle = (cycle + 1) % locations.length)]); }, 1800);

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  resize(); addEventListener('resize', resize);

  let visible = false;
  new IntersectionObserver(([e]) => (visible = e.isIntersecting)).observe(canvas);
  const clock = new THREE.Clock();
  (function tick() {
    requestAnimationFrame(tick);
    if (!visible) return;
    const t = clock.getElapsedTime();
    idle++;
    if (!dragging) {
      vx *= 0.94; vy *= 0.94;
      // When left alone, ease back and sway around India.
      if (idle > 180) {
        globe.rotation.y += (target.y + Math.sin(t * 0.25) * 0.45 - globe.rotation.y) * 0.015;
        globe.rotation.x += (target.x - globe.rotation.x) * 0.015;
      }
    }
    globe.rotation.y += vx;
    globe.rotation.x = Math.max(-0.8, Math.min(0.9, globe.rotation.x + vy));
    arcs.forEach((a, i) => (a.material.uniforms.uT.value = t * 0.45 + i * 0.13));
    markers.forEach((m) => {
      const r = m.userData.ring, k = ((t + r.userData.pulse) % 2) / 2;
      r.scale.setScalar(1 + k * 1.6); r.material.opacity = 1 - k;
    });
    renderer.render(scene, camera);
  })();
}
