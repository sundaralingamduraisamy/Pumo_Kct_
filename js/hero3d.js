// Hero: glowing AI core with every course orbiting it as a satellite.
import * as THREE from 'three';

export function initHero({ canvas, labelsEl, courses, onPick }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
  camera.position.set(0, 0, 11);

  const world = new THREE.Group();
  scene.add(world);

  // --- Core: noise-displaced sphere with fresnel glow
  const coreMat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uA: { value: new THREE.Color('#f5a91c') }, uB: { value: new THREE.Color('#2e3a66') }, uC: { value: new THREE.Color('#ffe08a') } },
    vertexShader: /* glsl */ `
      uniform float uTime; varying vec3 vN; varying vec3 vV; varying float vD;
      void main(){
        vec3 p = position;
        float d = sin(p.x*3.0+uTime*1.3)*sin(p.y*3.4+uTime*1.1)*sin(p.z*2.8+uTime*0.9);
        p += normal * d * 0.18; vD = d;
        vec4 mv = modelViewMatrix * vec4(p,1.0);
        vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uA; uniform vec3 uB; uniform vec3 uC; uniform float uTime;
      varying vec3 vN; varying vec3 vV; varying float vD;
      void main(){
        float f = pow(1.0 - max(dot(vN, vV), 0.0), 2.2);
        vec3 col = mix(uB, uA, smoothstep(-0.6, 0.8, vD + sin(uTime*0.5)*0.3));
        col = mix(col, uC, f*0.8);
        gl_FragColor = vec4(col * (0.35 + f*1.6), 0.55 + f*0.45);
      }`,
    transparent: true,
  });
  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(1.35, 48), coreMat);
  world.add(core);

  const wire = new THREE.LineSegments(
    new THREE.WireframeGeometry(new THREE.IcosahedronGeometry(1.85, 1)),
    new THREE.LineBasicMaterial({ color: '#f5a91c', transparent: true, opacity: 0.35 })
  );
  world.add(wire);

  // glow sprite
  const glowTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const g = c.getContext('2d'); const r = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    r.addColorStop(0, 'rgba(255,170,60,.55)'); r.addColorStop(.4, 'rgba(70,90,160,.2)'); r.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = r; g.fillRect(0, 0, 256, 256); return new THREE.CanvasTexture(c);
  })();
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false }));
  glow.scale.set(9, 9, 1);
  world.add(glow);

  // --- Rings
  const rings = [];
  [[2.4, '#8fb3ff', 0.4], [3.1, '#ffd36b', 0.25], [3.8, '#f5a91c', 0.2]].forEach(([r, c, o], i) => {
    const m = new THREE.Mesh(new THREE.TorusGeometry(r, 0.008, 8, 200), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o }));
    m.rotation.set(Math.PI / 2 + (i - 1) * 0.35, i * 0.6, 0);
    rings.push(m); world.add(m);
  });

  // --- Particle field
  const N = innerWidth < 700 ? 1200 : 2600;
  const pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
  const palette = ['#f5a91c', '#8fb3ff', '#ffd36b', '#ffffff'].map((c) => new THREE.Color(c));
  for (let i = 0; i < N; i++) {
    const r = 4 + Math.random() * 14, t = Math.random() * Math.PI * 2, p = Math.acos(2 * Math.random() - 1);
    pos.set([r * Math.sin(p) * Math.cos(t), r * Math.sin(p) * Math.sin(t) * 0.6, r * Math.cos(p) - 4], i * 3);
    const c = palette[Math.random() < 0.6 ? 3 : (Math.random() * 3) | 0];
    col.set([c.r, c.g, c.b], i * 3);
  }
  const pg = new THREE.BufferGeometry();
  pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  pg.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const stars = new THREE.Points(pg, new THREE.PointsMaterial({ size: 0.035, vertexColors: true, transparent: true, opacity: 0.8, depthWrite: false }));
  scene.add(stars);

  // --- Course satellites
  const sats = courses.map((c, i) => {
    const color = new THREE.Color(c.color);
    const g = new THREE.Group();
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.11, 24, 24), new THREE.MeshBasicMaterial({ color }));
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, blending: THREE.AdditiveBlending, depthWrite: false }));
    halo.scale.set(1.1, 1.1, 1);
    g.add(s, halo);
    world.add(g);
    const label = document.createElement('button');
    label.className = 'orbit-label';
    label.style.setProperty('--c', c.color);
    label.textContent = c.short;
    label.addEventListener('click', () => onPick(c.id));
    labelsEl.appendChild(label);
    return { g, label, radius: 2.45 + (i % 3) * 0.7, speed: 0.12 + (i % 4) * 0.025, phase: (i / courses.length) * Math.PI * 2, tilt: ((i % 5) - 2) * 0.22 };
  });

  // --- Interaction
  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  addEventListener('pointermove', (e) => { mouse.tx = e.clientX / innerWidth - 0.5; mouse.ty = e.clientY / innerHeight - 0.5; });

  let w = 0, h = 0, mobile = false;
  function resize() {
    w = canvas.clientWidth; h = canvas.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    mobile = w < 900;
    const halfW = Math.tan((camera.fov * Math.PI) / 360) * 11 * camera.aspect;
    world.position.x = mobile ? 0 : halfW * 0.58;
    world.position.y = mobile ? 1.6 : 0;
    world.scale.setScalar(mobile ? 0.62 : Math.min(1, halfW / 7));
    labelsEl.style.display = mobile ? 'none' : '';
  }
  resize();
  addEventListener('resize', resize);

  let visible = true;
  new IntersectionObserver(([e]) => (visible = e.isIntersecting)).observe(canvas);

  const clock = new THREE.Clock();
  const v = new THREE.Vector3();
  const avoid = [...document.querySelectorAll('.eyebrow, .hero-title .line > span, .hero-sub, .hero-ctas, .hero-chips, .ticker')];
  const intro = { k: 0 };
  function tick() {
    requestAnimationFrame(tick);
    if (!visible) return;
    const t = clock.getElapsedTime();
    intro.k += (1 - intro.k) * 0.03;
    mouse.x += (mouse.tx - mouse.x) * 0.05; mouse.y += (mouse.ty - mouse.y) * 0.05;

    const sp = Math.min(scrollY / innerHeight, 1.2);
    coreMat.uniforms.uTime.value = t;
    core.rotation.y = t * 0.15;
    wire.rotation.set(t * 0.08, -t * 0.12, 0);
    rings.forEach((r, i) => (r.rotation.z = t * (0.1 + i * 0.05) * (i % 2 ? -1 : 1)));
    stars.rotation.y = t * 0.012 + mouse.x * 0.2;
    stars.rotation.x = mouse.y * 0.1;

    world.rotation.y = mouse.x * 0.5;
    world.rotation.x = mouse.y * 0.3 + sp * 0.6;
    const s = intro.k * (1 + sp * 0.35);
    core.scale.setScalar(s); wire.scale.setScalar(s); glow.scale.set(9 * s, 9 * s, 1);
    camera.position.z = 11 + sp * 4;
    camera.position.y = -sp * 1.5;

    // Areas the labels must never cover: the hero text and the offer cards.
    const base = labelsEl.getBoundingClientRect();
    const keepOut = mobile ? [] : avoid.map((el) => {
      const b = el.getBoundingClientRect();
      return [b.left - base.left - 12, b.top - base.top - 10, b.right - base.left + 12, b.bottom - base.top + 10];
    });
    const placed = [];
    // Front-most satellites claim their spot first so labels never stack on each other.
    sats.forEach((o) => {
      const a = o.phase + t * o.speed;
      const r = o.radius * intro.k;
      o.g.position.set(Math.cos(a) * r, Math.sin(a) * r * 0.35 + Math.sin(a) * o.tilt * r, Math.sin(a) * r);
      o.g.getWorldPosition(v);
      o.depth = v.z;
      v.project(camera);
      o.sx = (v.x * 0.5 + 0.5) * w + 14; o.sy = (-v.y * 0.5 + 0.5) * h - 14;
    });
    if (!mobile) {
      [...sats].sort((p, q) => q.depth - p.depth).forEach((o) => {
        o.lw ||= o.label.offsetWidth || 120;
        const box = [o.sx, o.sy, o.sx + o.lw, o.sy + 30];
        const hit = (k) => box[0] < k[2] && box[2] > k[0] && box[1] < k[3] && box[3] > k[1];
        const show = o.depth > -0.4 && box[2] < w - 8 && box[0] > 8 && !keepOut.some(hit) && !placed.some(hit);
        if (show) placed.push(box);
        o.label.style.transform = `translate(${o.sx}px, ${o.sy}px)`;
        o.label.style.opacity = show ? String(intro.k * Math.max(0, 1 - sp * 1.4)) : '0';
        o.label.style.pointerEvents = show ? 'auto' : 'none';
      });
    }
    renderer.render(scene, camera);
  }
  tick();
}
