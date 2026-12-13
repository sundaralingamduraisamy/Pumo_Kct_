// Full-page 3D backdrop: a gold tech-grid floor, floating wireframe solids and gold dust.
// The camera travels down through the scene as the page scrolls.
import * as THREE from 'three';

export function initBackground(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2('#060912', 0.045);
  const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 120);

  const GOLD = new THREE.Color('#f5a91c'), GOLD2 = new THREE.Color('#ffcf5c'), STEEL = new THREE.Color('#6f8fd8');
  const DEPTH = 60; // how far the camera travels over the full page

  // --- Grid floor (shader: glowing lines + a light sweep)
  const gridMat = new THREE.ShaderMaterial({
    uniforms: { uT: { value: 0 }, uScroll: { value: 0 }, uGold: { value: GOLD } },
    vertexShader: 'varying vec2 vUv; varying vec3 vW; void main(){ vUv = uv; vec4 w = modelMatrix*vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }',
    fragmentShader: `
      uniform float uT; uniform float uScroll; uniform vec3 uGold; varying vec2 vUv; varying vec3 vW;
      float line(float v, float w){ float g = abs(fract(v - 0.5) - 0.5) / fwidth(v); return 1.0 - min(g / w, 1.0); }
      void main(){
        vec2 p = vW.xz * 0.5 + vec2(0.0, uScroll * 0.6 + uT * 0.15);
        float g = max(line(p.x, 1.0), line(p.y, 1.0));
        float big = max(line(p.x * 0.25, 1.4), line(p.y * 0.25, 1.4));
        float sweep = exp(-pow(fract(p.y * 0.05 - uT * 0.08) - 0.5, 2.0) * 120.0);
        float fade = smoothstep(38.0, 4.0, length(vW.xz - cameraPosition.xz));
        float a = (g * 0.22 + big * 0.35 + sweep * g * 0.9) * fade;
        gl_FragColor = vec4(uGold * (0.8 + sweep), a);
      }`,
    transparent: true, depthWrite: false, extensions: { derivatives: true },
  });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(120, 120, 1, 1), gridMat);
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);

  // --- Floating solids
  const geos = [
    new THREE.IcosahedronGeometry(1.4, 0), new THREE.OctahedronGeometry(1.3, 0), new THREE.TorusKnotGeometry(0.9, 0.22, 90, 10),
    new THREE.DodecahedronGeometry(1.2, 0), new THREE.TorusGeometry(1.2, 0.08, 10, 60), new THREE.TetrahedronGeometry(1.4, 0),
    new THREE.BoxGeometry(1.6, 1.6, 1.6), new THREE.IcosahedronGeometry(1.1, 1),
  ];
  const solids = [];
  for (let i = 0; i < 16; i++) {
    const geo = geos[i % geos.length];
    const color = i % 3 === 0 ? STEEL : i % 2 ? GOLD : GOLD2;
    const g = new THREE.Group();
    g.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.4 })));
    g.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.045, depthWrite: false })));
    const side = i % 2 ? 1 : -1;
    g.position.set(side * (6 + Math.random() * 6), 1 + Math.random() * 5, -((i / 16) * DEPTH) - 6 - Math.random() * 4);
    g.scale.setScalar(0.6 + Math.random() * 0.9);
    g.userData = { rx: (Math.random() - 0.5) * 0.6, ry: (Math.random() - 0.5) * 0.6, bob: Math.random() * 6, y0: g.position.y };
    scene.add(g); solids.push(g);
  }

  // --- Gold dust
  const N = innerWidth < 700 ? 900 : 2200;
  const pos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) pos.set([(Math.random() - 0.5) * 50, Math.random() * 14, -Math.random() * (DEPTH + 30) + 8], i * 3);
  const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const dust = new THREE.Points(dg, new THREE.PointsMaterial({ color: GOLD2, size: 0.05, transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending }));
  scene.add(dust);

  // --- Light beams rising from the floor
  const beams = [];
  for (let i = 0; i < 10; i++) {
    const h = 6 + Math.random() * 8;
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, h, 6), new THREE.MeshBasicMaterial({ color: i % 3 ? GOLD : STEEL, transparent: true, opacity: 0.5 }));
    m.position.set((Math.random() - 0.5) * 30, h / 2, -Math.random() * DEPTH);
    m.userData.p = Math.random() * 6;
    scene.add(m); beams.push(m);
  }

  function resize() {
    renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  }
  resize(); addEventListener('resize', resize);

  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  addEventListener('pointermove', (e) => { mouse.tx = e.clientX / innerWidth - 0.5; mouse.ty = e.clientY / innerHeight - 0.5; });

  let smooth = 0;
  const clock = new THREE.Clock();
  (function tick() {
    requestAnimationFrame(tick);
    const t = clock.getElapsedTime();
    const max = Math.max(1, document.documentElement.scrollHeight - innerHeight);
    const prog = scrollY / max;
    smooth += (prog - smooth) * 0.06;
    mouse.x += (mouse.tx - mouse.x) * 0.04; mouse.y += (mouse.ty - mouse.y) * 0.04;

    camera.position.set(mouse.x * 2.5, 3.2 - mouse.y * 1.2 + Math.sin(smooth * Math.PI * 4) * 0.6, 8 - smooth * DEPTH);
    camera.lookAt(mouse.x * 4, 2.2, camera.position.z - 12);
    floor.position.z = camera.position.z - 20;
    gridMat.uniforms.uT.value = t;
    gridMat.uniforms.uScroll.value = smooth * DEPTH;

    solids.forEach((s) => {
      s.rotation.x += s.userData.rx * 0.01; s.rotation.y += s.userData.ry * 0.01;
      s.position.y = s.userData.y0 + Math.sin(t * 0.6 + s.userData.bob) * 0.5;
    });
    beams.forEach((b) => (b.material.opacity = 0.15 + 0.35 * (0.5 + 0.5 * Math.sin(t * 1.5 + b.userData.p))));
    dust.rotation.y = Math.sin(t * 0.05) * 0.05;
    renderer.render(scene, camera);
  })();
}
