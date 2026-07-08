/* ============================================================
   NORTH CONTRACTING GROUP — WebGL hero
   Layer 1: domain-warped FBM "liquid" (molten copper / abyssal sea)
   Layer 2: copper pipe-knot with custom analytic metal shader
   ============================================================ */
import * as THREE from '/assets/js/vendor/three.module.min.js';

const canvas = document.getElementById('gl-hero');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

if (canvas) init();

function init() {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 50);
  camera.position.set(0, 0, 7);

  /* ---------- pointer state (lerped for fluid response) ---------- */
  const mouse = new THREE.Vector2(0.5, 0.5);
  const mouseLerp = new THREE.Vector2(0.5, 0.5);
  let mouseSpeed = 0;
  window.addEventListener('pointermove', (e) => {
    const nx = e.clientX / window.innerWidth;
    const ny = 1 - e.clientY / window.innerHeight;
    mouseSpeed = Math.min(1, mouseSpeed + Math.hypot(nx - mouse.x, ny - mouse.y) * 6);
    mouse.set(nx, ny);
  }, { passive: true });

  /* ---------- layer 1: fullscreen liquid ---------- */
  const liquidUniforms = {
    uTime: { value: 0 },
    uRes: { value: new THREE.Vector2(1, 1) },
    uMouse: { value: mouseLerp },
    uStir: { value: 0 },
  };

  const liquid = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      depthWrite: false,
      depthTest: false,
      uniforms: liquidUniforms,
      vertexShader: /* glsl */`
        void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }
      `,
      fragmentShader: /* glsl */`
        precision highp float;
        uniform float uTime;
        uniform vec2 uRes;
        uniform vec2 uMouse;
        uniform float uStir;

        float hash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
        }
        float noise(vec2 p) {
          vec2 i = floor(p), f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
                     mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
        }
        mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
        float fbm(vec2 p) {
          float v = 0.0, a = 0.55;
          mat2 m = rot(0.62);
          for (int i = 0; i < 5; i++) {
            v += a * noise(p);
            p = m * p * 2.02;
            a *= 0.5;
          }
          return v;
        }

        void main() {
          vec2 uv = gl_FragCoord.xy / uRes;
          vec2 p = (gl_FragCoord.xy - 0.5 * uRes) / min(uRes.x, uRes.y);
          float t = uTime * 0.055;

          // pointer field — a slow gravitational stir around the cursor
          vec2 mp = (uMouse - 0.5) * vec2(uRes.x / min(uRes.x, uRes.y), 1.0);
          float md = length(p - mp);
          float stir = exp(-md * 2.6) * (0.35 + uStir * 1.4);

          // domain-warped fbm: q warps r warps the final field
          vec2 q = vec2(
            fbm(p * 1.6 + vec2(0.0, t)),
            fbm(p * 1.6 + vec2(5.2, t * 1.3))
          );
          vec2 r = vec2(
            fbm(p * 1.9 + 2.4 * q + vec2(1.7, 9.2) + t * 0.7 + stir),
            fbm(p * 1.9 + 2.4 * q + vec2(8.3, 2.8) - t * 0.5)
          );
          float v = fbm(p * 2.1 + 3.0 * r - stir * 0.8);

          // palette — abyssal navy floor, copper currents, rare flame glints
          vec3 abyss  = vec3(0.020, 0.035, 0.059);
          vec3 deep   = vec3(0.039, 0.071, 0.110);
          vec3 copper = vec3(0.788, 0.486, 0.247);
          vec3 ember  = vec3(0.541, 0.294, 0.133);
          vec3 flame  = vec3(0.373, 0.831, 1.000);

          vec3 col = mix(abyss, deep, smoothstep(0.1, 0.62, v));
          float vein = smoothstep(0.46, 0.75, v) * smoothstep(0.95, 0.62, v);
          col = mix(col, ember, vein * 0.85);
          float crest = smoothstep(0.62, 0.78, v * (0.75 + q.y * 0.5));
          col = mix(col, copper, crest * 0.9);
          float glint = pow(smoothstep(0.68, 0.88, r.x * v), 3.0);
          col += flame * glint * 0.45;
          col += copper * stir * 0.22;

          // depth shading + vignette
          col *= 0.72 + 0.5 * smoothstep(-0.7, 0.9, p.y + q.x * 0.4);
          float vig = smoothstep(1.45, 0.35, length(p * vec2(0.85, 1.1)));
          col *= 0.55 + 0.45 * vig;

          // fine grain to kill banding
          col += (hash(gl_FragCoord.xy) - 0.5) * 0.012;

          gl_FragColor = vec4(col, 1.0);
        }
      `,
    })
  );
  liquid.frustumCulled = false;
  liquid.renderOrder = -1;
  scene.add(liquid);

  /* ---------- layer 2: copper pipe-knot ---------- */
  const knotUniforms = {
    uTime: { value: 0 },
  };
  const knot = new THREE.Mesh(
    new THREE.TorusKnotGeometry(1.05, 0.34, 420, 72, 2, 3),
    new THREE.ShaderMaterial({
      uniforms: knotUniforms,
      vertexShader: /* glsl */`
        varying vec3 vN;
        varying vec3 vV;
        varying vec3 vP;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vN = normalize(mat3(modelMatrix) * normal);
          vV = normalize(cameraPosition - wp.xyz);
          vP = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: /* glsl */`
        precision highp float;
        uniform float uTime;
        varying vec3 vN;
        varying vec3 vV;
        varying vec3 vP;

        void main() {
          vec3 n = normalize(vN);
          vec3 v = normalize(vV);

          vec3 copper     = vec3(0.72, 0.42, 0.20);
          vec3 copperHi   = vec3(1.00, 0.72, 0.45);
          vec3 copperDeep = vec3(0.16, 0.07, 0.035);
          vec3 flame      = vec3(0.37, 0.83, 1.00);

          // base ramp — light falls from above
          float up = n.y * 0.5 + 0.5;
          vec3 col = mix(copperDeep, copper, up);

          // two orbiting key lights for that molten, turning sheen
          vec3 l1 = normalize(vec3(cos(uTime * 0.4), 0.7, sin(uTime * 0.4)));
          vec3 l2 = normalize(vec3(cos(uTime * 0.23 + 2.6), -0.35, sin(uTime * 0.23 + 2.6)));
          float s1 = pow(max(dot(reflect(-l1, n), v), 0.0), 42.0);
          float s2 = pow(max(dot(reflect(-l2, n), v), 0.0), 24.0);
          col += copperHi * s1 * 1.5;
          col += flame * s2 * 0.35;

          // fresnel rim — reads as reflected sky
          float fres = pow(1.0 - max(dot(n, v), 0.0), 2.6);
          col += mix(copperHi, flame, 0.35) * fres * 0.55;

          // soft self-occlusion from position noise
          col *= 0.82 + 0.18 * sin(vP.x * 2.0 + vP.y * 3.0);

          gl_FragColor = vec4(col, 1.0);
        }
      `,
    })
  );
  knot.position.set(2.1, 0.55, 0);
  scene.add(knot);

  /* ---------- sizing ---------- */
  function resize() {
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    liquidUniforms.uRes.value.set(
      w * renderer.getPixelRatio(),
      h * renderer.getPixelRatio()
    );
    // pull the knot inboard on narrow screens
    const nx = w < 760 ? 0.0 : w < 1100 ? 1.4 : 2.1;
    knot.position.x = nx;
    knot.visible = w >= 560;
  }
  resize();
  window.addEventListener('resize', resize);

  /* ---------- render loop ---------- */
  const clock = new THREE.Clock();
  let running = true;

  const io = new IntersectionObserver(([entry]) => {
    running = entry.isIntersecting;
  });
  io.observe(canvas);

  function frame() {
    if (running && !document.hidden) {
      const t = clock.getElapsedTime();
      mouseLerp.lerp(mouse, 0.045);
      mouseSpeed *= 0.94;
      liquidUniforms.uTime.value = t;
      liquidUniforms.uStir.value = mouseSpeed;
      knotUniforms.uTime.value = t;

      knot.rotation.x = t * 0.14 + (mouseLerp.y - 0.5) * 0.5;
      knot.rotation.y = t * 0.1 + (mouseLerp.x - 0.5) * 0.7;
      knot.position.y = 0.55 + Math.sin(t * 0.5) * 0.12;

      renderer.render(scene, camera);
    }
    if (!reduceMotion) requestAnimationFrame(frame);
  }

  if (reduceMotion) {
    // single still frame — the composition, without the motion
    liquidUniforms.uTime.value = 14;
    knotUniforms.uTime.value = 14;
    renderer.render(scene, camera);
    window.addEventListener('resize', () => renderer.render(scene, camera));
  } else {
    requestAnimationFrame(frame);
  }
}
