// ===== Absolute Arches — upper-arch STL reconstructed as glowing particles =====
// Reusable: new ArchParticleHero(container, options). The solid STL is sampled once
// and is never added to the scene; every visible surface is rendered as THREE.Points.
(() => {
 const reducedQuery = matchMedia('(prefers-reduced-motion: reduce)');

 const VERT = `
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uSize;
  uniform float uDisplace;
  uniform float uScanX;
  attribute vec3 aNormal;
  attribute vec3 aColor;
  attribute float aSize;
  attribute float aSeed;
  varying vec3 vColor;
  varying vec3 vNormal;
  varying float vSeed;
  varying float vDepth;
  varying float vSpark;
  varying float vScanD;
  void main(){
    vec3 n = normalize(aNormal);
    float wave = sin(uTime * 0.8 + aSeed * 6.2831853 + position.x * 4.0 + position.y * 2.5);
    vec3 p = position + n * wave * uDisplace;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    float depth = max(-mv.z, 0.02);
    // index2: dsw = p[0] - sX0, in the cloud's own space so the wave travels
    // with the arch as it sways.
    vScanD = position.x - uScanX;
    float scanNear = 1.0 - smoothstep(0.0, 0.06, abs(vScanD));
    gl_PointSize = clamp(aSize * uSize * uPixelRatio * (2.15 / depth), 1.0, 6.0 * uPixelRatio);
    gl_PointSize *= 1.0 + scanNear * 0.30;
    vColor = aColor;
    vNormal = normalize(normalMatrix * n);
    vSeed = aSeed;
    vDepth = depth;
    vSpark = 0.86 + 0.14 * sin(uTime * 2.2 + aSeed * 37.0);
  }
 `;

 const FRAG = `
  uniform float uOpacity;
  uniform float uHalo;
  varying vec3 vColor;
  varying vec3 vNormal;
  varying float vSeed;
  varying float vDepth;
  varying float vSpark;
  varying float vScanD;
  void main(){
    vec2 q = gl_PointCoord - 0.5;
    float r = length(q) * 2.0;
    if (r > 1.0) discard;

    vec3 N = normalize(vNormal);
    float key = max(dot(N, normalize(vec3(-0.38, 0.62, 0.68))), 0.0);
    float fill = max(dot(N, normalize(vec3(0.75, -0.25, 0.55))), 0.0);
    float rim = pow(1.0 - max(dot(N, vec3(0.0, 0.0, 1.0)), 0.0), 2.4);
    float light = 0.30 + 0.95 * key + 0.32 * fill + 0.50 * rim;
    float depthFade = 1.0 - smoothstep(1.2, 5.6, vDepth) * 0.38;

    vec3 col = vColor * light * vSpark;
    col = mix(col, vec3(0.42, 0.78, 1.0), rim * 0.16);
    col *= mix(0.72, 1.0, depthFade);

    // ===== Scan wave (index2's dsw logic) =====
    // dsw < 0  : ahead of the plane -> coloured lift
    // dsw ~ 0  : the plane itself   -> saturated cyan edge
    // dsw > 0  : behind the plane   -> dimmed
    // index2 hard-cuts on the sign; smoothsteps keep it flowing instead of banding.
    float a      = abs(vScanD);
    float core   = 1.0 - smoothstep(0.0, 0.05, a);
    float sideA  = 1.0 - smoothstep(-0.03, 0.03, vScanD);   // 1 ahead, 0 behind
    float ahead  = (1.0 - smoothstep(0.0, 0.62, max(-vScanD, 0.0))) * sideA;
    float behind = (1.0 - smoothstep(0.0, 0.62, max( vScanD, 0.0))) * (1.0 - sideA);
    // The additive halo layer must not bloom into a white blob, so it takes no
    // wave at all; the solid core layer carries the effect.
    float lit    = 1.0 - uHalo;

    // Keep each particle's own hue: normalise its palette colour so the wave
    // lifts red/purple/blue saturation instead of washing everything cyan-white.
    float hueMax = max(max(vColor.r, vColor.g), max(vColor.b, 0.001));
    vec3 tint = vColor / hueMax;

    // Add light instead of scaling it: the base palette is too dark for a
    // multiplier to read. Small amounts keep it colourful, not blown out.
    col += tint * (0.34 * ahead + 0.16 * core) * lit;
    col += vec3(0.060, 0.300, 0.440) * core * lit * 0.55;
    col *= 1.0 - 0.45 * behind * lit;

    float coreMask = (1.0 - smoothstep(0.72, 1.0, r)) * 0.96;
    float glow = pow(max(1.0 - r, 0.0), 2.6) * 0.055;
    float alpha = mix(coreMask, glow, uHalo) * uOpacity;
    alpha *= 1.0 + (ahead * 0.30 + core * 0.45) * lit;
    alpha = min(alpha, 1.0);

    gl_FragColor = vec4(col, alpha);
    #include <tonemapping_fragment>
    #include <encodings_fragment>
  }
 `;

 const srgb = v => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
 const COL = {
  // Dark theme: red, blue, purple at ~35% brightness
  deepBlue:    [srgb(8),   srgb(15),  srgb(60)],    // very dark blue
  midBlue:     [srgb(12),  srgb(25),  srgb(90)],    // dark blue
  brightBlue:  [srgb(15),  srgb(35),  srgb(120)],   // slightly brighter blue
  deepPurple:  [srgb(35),  srgb(8),   srgb(65)],    // dark purple
  midPurple:   [srgb(55),  srgb(12),  srgb(95)],    // dark purple
  brightPurple:[srgb(75),  srgb(18),  srgb(125)],   // slightly brighter purple
  deepRed:     [srgb(45),  srgb(5),   srgb(25)],    // dark red
  midRed:      [srgb(70),  srgb(8),   srgb(35)],    // dark red
  brightRed:   [srgb(95),  srgb(12),  srgb(45)],    // slightly brighter red
  baseDark:    [srgb(3),   srgb(3),   srgb(15)],    // near black base
 };
 const lerp = (a,b,t) => a + (b-a) * t;
 const clamp01 = v => v < 0 ? 0 : (v > 1 ? 1 : v);

 class ArchParticleHero {
  constructor(container, options){
   this.container = container;
   this.options = Object.assign({
    modelUrl: 'stlfiles/Teeth.stl',
    desktopParticles: 280000,
    mobileParticles: 140000,
    autoRotate: false,
    onProgress: null,
    onReady: null,
    onError: null
   }, options || {});
   this.mobile = matchMedia('(max-width: 760px), (pointer: coarse)').matches;
   this.lowPower = (navigator.hardwareConcurrency || 8) <= 4;
   this.reduced = reducedQuery.matches;
   this.ready = false;
   this._time = 0;
   this._interacting = false;
   this._hasInteracted = false;
   this._inView = true;

   // Fixed composition: distance, FOV and object scale never change. Panning
   // is expressed as a bounded view-offset shift, so it translates the arch
   // without dollying the camera or resizing the model.
   this._fitDistance = null;
   this._panFX = 0;
   this._panFY = 0;
   this._panBounds = this.mobile ? {x: 0.18, y: 0.12} : {x: 0.12, y: 0.10};
   this._boundsSamples = null;
   this._projVec = new THREE.Vector3();
   this._panPointer = null;
   this._panLastX = 0;
   this._panLastY = 0;
   this._touchPan = false;
   this._touchLastX = 0;
   this._touchLastY = 0;

   this.renderer = new THREE.WebGLRenderer({alpha:true, antialias:true, powerPreference:'high-performance'});
   this.renderer.setClearColor(0x000000, 0);
   this.renderer.outputEncoding = THREE.sRGBEncoding;
   this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
   this.renderer.toneMappingExposure = 1.12;
   this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, this.mobile ? 1.5 : 1.75));
   this.container.appendChild(this.renderer.domElement);
   this.canvas = this.renderer.domElement;

   this.scene = new THREE.Scene();
   this.camera = new THREE.PerspectiveCamera(38, 1, 0.01, 80);
   this.camera.position.set(0, 0, 4);

   this.controls = new THREE.OrbitControls(this.camera, this.canvas);
   this.controls.enableDamping = true;
   this.controls.dampingFactor = 0.055;
   this.controls.rotateSpeed = 0.62;
   this.controls.enableZoom = false;
   this.controls.enablePan = false;
   this.controls.enableKeys = false;
   this.controls.minPolarAngle = 0.02;
   this.controls.maxPolarAngle = Math.PI - 0.02;
   this.controls.minDistance = 1.32;
   this.controls.maxDistance = 6.8;
   this.controls.autoRotate = false;
   this.controls.autoRotateSpeed = 0;
   this.controls.target.set(0, 0, 0);

   this._onStart = () => {
    this._interacting = true;
    this.controls.autoRotate = false;
    if (!this._hasInteracted) {
     this._hasInteracted = true;
     this.container.dispatchEvent(new CustomEvent('archinteract'));
    }
   };
   this._onEnd = () => {
    this._interacting = false;
   };
   this.controls.addEventListener('start', this._onStart);
   this.controls.addEventListener('end', this._onEnd);

   // Wheel and gesture zoom are fully disabled. Normal wheel scrolling is left
   // alone; only Ctrl/Cmd+wheel (browser page zoom) is swallowed over the arch.
   this._onWheel = event => {
    if (event.ctrlKey || event.metaKey) event.preventDefault();
   };
   this._onGesture = event => event.preventDefault();
   this.canvas.addEventListener('wheel', this._onWheel, {passive: false});
   this.canvas.addEventListener('gesturestart', this._onGesture, {passive: false});
   this.canvas.addEventListener('gesturechange', this._onGesture, {passive: false});
   this.canvas.addEventListener('gestureend', this._onGesture, {passive: false});

   this._ro = new ResizeObserver(() => this._resize());
   this._ro.observe(this.container);
   this._resize();

   this._io = new IntersectionObserver(entries => {
    this._inView = entries[0].isIntersecting;
    this._syncLoop();
   }, {threshold: 0.01});
   this._io.observe(this.container);

   this._visibility = () => this._syncLoop();
   document.addEventListener('visibilitychange', this._visibility);
   this._motion = e => {
    this.reduced = e.matches;
    if (this.reduced) this.controls.autoRotate = false;
   };
   if (reducedQuery.addEventListener) reducedQuery.addEventListener('change', this._motion);
   else if (reducedQuery.addListener) reducedQuery.addListener(this._motion);

   this.canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this._stopLoop(); });
   this.canvas.addEventListener('webglcontextrestored', () => { this._startLoop(); });

   this._load();
  }

  _progress(phase, progress){
   if (typeof this.options.onProgress === 'function') {
    this.options.onProgress({phase, progress: clamp01(progress)});
   }
  }

  _fail(err){
   console.error('[ArchParticleHero]', err);
   this._stopLoop();
   if (this.canvas) this.canvas.style.display = 'none';
   if (typeof this.options.onError === 'function') this.options.onError(err);
  }

  _load(){
   if (!window.THREE || !THREE.STLLoader) { this._fail(new Error('Three.js / STLLoader unavailable')); return; }
   const loader = new THREE.STLLoader();
   loader.load(this.options.modelUrl, geo => {
    this._sourceFacets = geo.attributes.position.count / 3;
    this._progress('mapping', 0.88);
    setTimeout(() => {
     try { this._build(geo); }
     catch (err) { this._fail(err); }
     finally { geo.dispose(); }
    }, 30);
   }, ev => {
    if (ev && ev.total) this._progress('download', (ev.loaded / ev.total) * 0.84);
    else this._progress('download', 0.08);
   }, err => this._fail(err));
  }

  _build(src){
   src.computeBoundingBox();
   const rawMin = src.boundingBox.min, rawMax = src.boundingBox.max;
   const facets = src.attributes.position.count / 3;
   const srcPos = src.attributes.position.array;
   const areas = new Float64Array(facets);
   const cdf = new Float64Array(facets);
   const faceN = new Float32Array(facets * 3);
   let totalArea = 0;

   for (let f = 0; f < facets; f++){
    const o = f * 9;
    const ax = srcPos[o],     ay = srcPos[o + 1], az = srcPos[o + 2];
    const bx = srcPos[o + 3], by = srcPos[o + 4], bz = srcPos[o + 5];
    const cx = srcPos[o + 6], cy = srcPos[o + 7], cz = srcPos[o + 8];
    const e1x = bx - ax, e1y = by - ay, e1z = bz - az;
    const e2x = cx - ax, e2y = cy - ay, e2z = cz - az;
    let nx = e1y * e2z - e1z * e2y;
    let ny = e1z * e2x - e1x * e2z;
    let nz = e1x * e2y - e1y * e2x;
    const len = Math.sqrt(nx * nx + ny * ny + nz * nz);
    if (len > 0){ nx /= len; ny /= len; nz /= len; }
    const area = len * 0.5;
    totalArea += area;
    cdf[f] = totalArea;
    faceN[f * 3] = nx; faceN[f * 3 + 1] = ny; faceN[f * 3 + 2] = nz;
   }

   // Put the arch in a Y-up display space: roots up, occlusal surfaces down,
   // anterior teeth toward +Z. Uniform scale only, so proportions are untouched.
   const dispMinX = rawMin.x, dispMaxX = rawMax.x;
   const dispMinY = rawMin.z, dispMaxY = rawMax.z;
   const dispMinZ = -rawMax.y, dispMaxZ = -rawMin.y;
   const centerX = (dispMinX + dispMaxX) / 2;
   const centerY = (dispMinY + dispMaxY) / 2;
   const centerZ = (dispMinZ + dispMaxZ) / 2;
   let radius2 = 0;
   for (let xi = 0; xi < 2; xi++) for (let yi = 0; yi < 2; yi++) for (let zi = 0; zi < 2; zi++){
    const dx = (xi ? dispMaxX : dispMinX) - centerX;
    const dy = (yi ? dispMaxY : dispMinY) - centerY;
    const dz = (zi ? dispMaxZ : dispMinZ) - centerZ;
    radius2 = Math.max(radius2, dx * dx + dy * dy + dz * dz);
   }
   const scale = 1 / Math.sqrt(radius2);
   const rawRangeY = rawMax.y - rawMin.y;
   const rawRangeZ = rawMax.z - rawMin.z;

   const count = this.mobile
    ? this.options.mobileParticles
    : (this.lowPower ? Math.round(this.options.desktopParticles * 0.72) : this.options.desktopParticles);

   const positions = new Float32Array(count * 3);
   const normals = new Float32Array(count * 3);
   const colors = new Float32Array(count * 3);
   const sizes = new Float32Array(count);
   const seeds = new Float32Array(count);

   for (let i = 0; i < count; i++){
    const u = totalArea * ((i + Math.random()) / count);
    let lo = 0, hi = facets - 1;
    while (lo < hi){
     const mid = (lo + hi) >> 1;
     if (cdf[mid] < u) lo = mid + 1; else hi = mid;
    }
    const f = lo;
    const o = f * 9;
    const ax = srcPos[o],     ay = srcPos[o + 1], az = srcPos[o + 2];
    const bx = srcPos[o + 3], by = srcPos[o + 4], bz = srcPos[o + 5];
    const cx = srcPos[o + 6], cy = srcPos[o + 7], cz = srcPos[o + 8];
    const r1 = Math.sqrt(Math.random());
    const r2 = Math.random();
    const w0 = 1 - r1;
    const w1 = r1 * (1 - r2);
    const w2 = r1 * r2;
    const px = ax * w0 + bx * w1 + cx * w2;
    const py = ay * w0 + by * w1 + cy * w2;
    const pz = az * w0 + bz * w1 + cz * w2;

    positions[i * 3]     = (px - centerX) * scale;
    positions[i * 3 + 1] = (pz - centerY) * scale;
    positions[i * 3 + 2] = (-py - centerZ) * scale;

    const nx = faceN[f * 3], ny = faceN[f * 3 + 1], nz = faceN[f * 3 + 2];
    normals[i * 3]     = nx;
    normals[i * 3 + 1] = nz;
    normals[i * 3 + 2] = -ny;

    // Dark theme gradient: deepBlue -> midBlue -> brightBlue -> deepPurple -> midPurple -> brightPurple -> deepRed -> midRed -> brightRed
    // Very low brightness (~35%), cohesive dark theme
    const frontT = clamp01((py - rawMin.y) / rawRangeY);      // anterior to posterior
    const rootT = clamp01((pz - rawMin.z) / rawRangeZ);       // crown to root
    const lateral = clamp01(Math.abs(px) / 30);                // center to sides
    
    // Gradient position along arch (0=back/molars, 1=front/anterior)
    const gradPos = clamp01(frontT * 0.85 + lateral * 0.15);
    
    // 9-stop dark gradient: blue -> purple -> red
    let r, g, b;
    if (gradPos < 0.125) {
      // deepBlue -> midBlue
      const t = gradPos / 0.125;
      r = lerp(COL.deepBlue[0], COL.midBlue[0], t);
      g = lerp(COL.deepBlue[1], COL.midBlue[1], t);
      b = lerp(COL.deepBlue[2], COL.midBlue[2], t);
    } else if (gradPos < 0.25) {
      // midBlue -> brightBlue
      const t = (gradPos - 0.125) / 0.125;
      r = lerp(COL.midBlue[0], COL.brightBlue[0], t);
      g = lerp(COL.midBlue[1], COL.brightBlue[1], t);
      b = lerp(COL.midBlue[2], COL.brightBlue[2], t);
    } else if (gradPos < 0.375) {
      // brightBlue -> deepPurple
      const t = (gradPos - 0.25) / 0.125;
      r = lerp(COL.brightBlue[0], COL.deepPurple[0], t);
      g = lerp(COL.brightBlue[1], COL.deepPurple[1], t);
      b = lerp(COL.brightBlue[2], COL.deepPurple[2], t);
    } else if (gradPos < 0.5) {
      // deepPurple -> midPurple
      const t = (gradPos - 0.375) / 0.125;
      r = lerp(COL.deepPurple[0], COL.midPurple[0], t);
      g = lerp(COL.deepPurple[1], COL.midPurple[1], t);
      b = lerp(COL.deepPurple[2], COL.midPurple[2], t);
    } else if (gradPos < 0.625) {
      // midPurple -> brightPurple
      const t = (gradPos - 0.5) / 0.125;
      r = lerp(COL.midPurple[0], COL.brightPurple[0], t);
      g = lerp(COL.midPurple[1], COL.brightPurple[1], t);
      b = lerp(COL.midPurple[2], COL.brightPurple[2], t);
    } else if (gradPos < 0.75) {
      // brightPurple -> deepRed
      const t = (gradPos - 0.625) / 0.125;
      r = lerp(COL.brightPurple[0], COL.deepRed[0], t);
      g = lerp(COL.brightPurple[1], COL.deepRed[1], t);
      b = lerp(COL.brightPurple[2], COL.deepRed[2], t);
    } else if (gradPos < 0.875) {
      // deepRed -> midRed
      const t = (gradPos - 0.75) / 0.125;
      r = lerp(COL.deepRed[0], COL.midRed[0], t);
      g = lerp(COL.deepRed[1], COL.midRed[1], t);
      b = lerp(COL.deepRed[2], COL.midRed[2], t);
    } else {
      // midRed -> brightRed (anterior tips)
      const t = (gradPos - 0.875) / 0.125;
      r = lerp(COL.midRed[0], COL.brightRed[0], t);
      g = lerp(COL.midRed[1], COL.brightRed[1], t);
      b = lerp(COL.midRed[2], COL.brightRed[2], t);
    }
    
    // Root fade to baseDark
    const rootMix = Math.max(0, (rootT - 0.2) / 0.8) * 0.6;
    r = lerp(r, COL.baseDark[0], rootMix);
    g = lerp(g, COL.baseDark[1], rootMix);
    b = lerp(b, COL.baseDark[2], rootMix);
    
    // Subtle accents (8% particles) - slightly brighter variants
    const rand = Math.random();
    if (rand < 0.03) {
      r = COL.brightBlue[0]; g = COL.brightBlue[1]; b = COL.brightBlue[2];
    } else if (rand < 0.05) {
      r = COL.brightPurple[0]; g = COL.brightPurple[1]; b = COL.brightPurple[2];
    } else if (rand < 0.07) {
      r = COL.brightRed[0]; g = COL.brightRed[1]; b = COL.brightRed[2];
    } else if (rand < 0.08) {
      r = COL.midBlue[0]; g = COL.midBlue[1]; b = COL.midBlue[2];
    }
    
    colors[i * 3] = r; colors[i * 3 + 1] = g; colors[i * 3 + 2] = b;

    let size = 0.78 + Math.random() * 0.46;
    if (Math.random() < 0.055) size *= 1.5;
    sizes[i] = size;
    seeds[i] = Math.random();
   }

   // Keep a small point sample for accurate on-screen bounds while panning.
   const stride = Math.max(1, Math.floor(count / 4000));
   const sampleCount = Math.ceil(count / stride);
   this._boundsSamples = new Float32Array(sampleCount * 3);
   for (let i = 0, s = 0; i < count && s < sampleCount; i += stride, s++){
    this._boundsSamples[s * 3] = positions[i * 3];
    this._boundsSamples[s * 3 + 1] = positions[i * 3 + 1];
    this._boundsSamples[s * 3 + 2] = positions[i * 3 + 2];
   }

   const geometry = new THREE.BufferGeometry();
   geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
   geometry.setAttribute('aNormal', new THREE.BufferAttribute(normals, 3));
   geometry.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
   geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
   geometry.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));
   geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), 1.02);

   this._makeMaterials();
   this._geometry = geometry;
   this._core = new THREE.Points(geometry, this._coreMat);
   this._core.renderOrder = 2;
   this._halo = new THREE.Points(geometry, this._haloMat);
   this._halo.renderOrder = 3;
   // Everything lives in one group so the arch can sway in place (index2).
   this._cloud = new THREE.Group();
   this._cloud.add(this._core, this._halo);
   this.scene.add(this._cloud);
   // Gentle index2-style sway: +/-14deg about the origin, ~24s per cycle.
   this._swayAmp = 0.244;
   this._swayPeriod = 3800;   // radians/sec divisor: sin(now / 3800)
   this.points = this._core;
   this.stats = {facets, particleCount: count, teeth: 14, area: totalArea};

   this.ready = true;
   this._progress('ready', 1);
   this._fitInitial();
   this._reveal = 0;
   this._revealStart = performance.now();
   this._startLoop();
   this._clock.start();
   if (typeof this.options.onReady === 'function') this.options.onReady(this.stats);
  }

  _makeMaterials(){
   const make = halo => new THREE.ShaderMaterial({
    uniforms: {
     uTime: {value: 0},
     uPixelRatio: {value: this.renderer.getPixelRatio()},
     uSize: {value: halo ? 5.6 : 2.22},
     uDisplace: {value: 0.0032},
     uOpacity: {value: 0},
     uHalo: {value: halo ? 1 : 0},
     uScanX: {value: -1.12}
    },
    vertexShader: VERT,
    fragmentShader: FRAG,
    transparent: true,
    depthTest: true,
    depthWrite: !halo,
    blending: halo ? THREE.AdditiveBlending : THREE.NormalBlending,
    toneMapped: true
   });
   this._coreMat = make(false);
   this._haloMat = make(true);
   this.materials = [this._coreMat, this._haloMat];
   // Scan wave state. One clock drives both the particle wave and the 2D
   // scanline so they can never drift apart.
   // index2: sweep = ((t*0.38) % 1.6) - 0.3, sX0 = sweep*4 - 2.2
   // That is a 0.38 Hz sawtooth: one left-to-right pass every 4.21s.
   // Travel is clamped to the arch (+~10% lead) so the wave crosses the teeth
   // on every pass instead of sitting off-model like index2's ±3 units.
   this._scanStart = performance.now();
   this._scanMin = -1.12;
   this._scanMax = 1.12;
   this._scanX = this._scanMin;
  }

  _calcFitDistance(){
   const vFov = this.camera.fov * Math.PI / 180;
   const hFov = 2 * Math.atan(Math.tan(vFov / 2) * this.camera.aspect);
   const vertical = 1 / Math.sin(vFov / 2);
   const horizontal = 1 / Math.sin(hFov / 2);
   // +7% locked visual size relative to the previous composition.
   return Math.max(vertical, horizontal) * (this.mobile ? 1.10 : 1.06) / 1.28;
  }

  // Desktop composition sits the arch slightly right of centre, leaving a calm
  // scrim on the left for the headline. Mobile stays optically centred.
  _applyViewOffset(){
   const w = this.container.clientWidth, h = this.container.clientHeight;
   if (!w || !h) return;
   const baseX = this.mobile ? 0 : -0.19;
   const baseY = this.mobile ? 0 : -0.08;
   this.camera.setViewOffset(w, h, (baseX + this._panFX) * w, (baseY + this._panFY) * h, w, h);
   this.camera.updateProjectionMatrix();
  }

  
  
  _fitInitial(){
   this._fitDistance = this._calcFitDistance();
   // Lock the orbit radius. Zoom is disabled and the distance cannot drift.
   this.controls.minDistance = this._fitDistance;
   this.controls.maxDistance = this._fitDistance;
   this.controls.enableZoom = false;
   this._applyViewOffset();
   this.setView(this._defaultTheta, this._defaultPhi);
   this.controls.autoRotate = false;
   this.controls.autoRotateSpeed = 0;
  }

  // Distance is intentionally ignored: callers cannot dolly the camera.
  setView(theta, phi){
   if (this._defaultTheta === undefined){ this._defaultTheta = theta; }
   if (this._defaultPhi === undefined){ this._defaultPhi = phi; }
   const d = this._fitDistance || this._calcFitDistance();
   const sinPhi = Math.sin(phi);
   this.camera.position.set(
    sinPhi * Math.sin(theta) * d,
    Math.cos(phi) * d,
    sinPhi * Math.cos(theta) * d
   );
   this.controls.target.set(0, 0, 0);
   this.controls.update();
   this.renderer.render(this.scene, this.camera);
  }

  resetView(){ this.setView(this._defaultTheta, this._defaultPhi); }

  _resize(){
   const w = this.container.clientWidth, h = this.container.clientHeight;
   if (!w || !h) return;
   const dpr = Math.min(devicePixelRatio || 1, this.mobile ? 1.5 : 1.75);
   if (this.renderer.getPixelRatio() !== dpr) this.renderer.setPixelRatio(dpr);
   this.renderer.setSize(w, h, false);
   this.camera.aspect = w / h;
   this.camera.updateProjectionMatrix();
   this._applyViewOffset();
   if (this.materials){
    for (const m of this.materials) m.uniforms.uPixelRatio.value = this.renderer.getPixelRatio();
   }
   // No resize refit: the camera distance and object scale stay fixed.
  }

  _syncLoop(){
   const shouldRun = this._inView && !document.hidden;
   if (shouldRun) this._startLoop(); else this._stopLoop();
  }

  _startLoop(){
   if (this._raf || !this.ready) return;
   this._clock = this._clock || new THREE.Clock();
   this._clock.start();
   this._raf = requestAnimationFrame(this._tick);
  }

  _stopLoop(){
   if (this._raf){ cancelAnimationFrame(this._raf); this._raf = null; }
  }

  _tick = () => {
   this._raf = requestAnimationFrame(this._tick);
   const dt = Math.min(this._clock.getDelta(), 0.05);
   if (!this.reduced){
    this._time += dt;
    for (const m of this.materials) m.uniforms.uTime.value = this._time;
   }
   // Scan wave: 0.38 Hz sawtooth, one left-to-right pass every 4.21s (index2).
   // Driven by wall-clock time, exactly like index2's now/1000, so the speed is
   // identical at any frame rate.
   const scanNow = (performance.now() - this._scanStart) / 1000;
   const scanU = ((scanNow * 0.38) % 1.6) / 1.6;   // 0 -> 1
   this._scanX = this._scanMin + scanU * (this._scanMax - this._scanMin);
   for (const m of this.materials) m.uniforms.uScanX.value = this._scanX;

   const now = performance.now();
   // In-place sway (index2's slow rotY oscillation), frozen for reduced motion.
   if (!this.reduced){
    this._cloud.rotation.y = this._swayAmp * Math.sin(now / this._swayPeriod);
   }
   if (this._reveal !== undefined && this._reveal < 1){
    const t = clamp01((now - this._revealStart) / (this.reduced ? 300 : 900));
    const eased = 1 - Math.pow(1 - t, 3);
    this._reveal = eased;
    for (const m of this.materials) m.uniforms.uOpacity.value = eased;
   }
   // No idle auto-rotation. Damping keeps release inertia, then holds still.
   this.controls.autoRotate = false;
   this.controls.update();
   this.renderer.render(this.scene, this.camera);
  };

  dispose(){
   this._stopLoop();
   this.controls.removeEventListener('start', this._onStart);
   this.controls.removeEventListener('end', this._onEnd);
   this.canvas.removeEventListener('wheel', this._onWheel);
   this.canvas.removeEventListener('gesturestart', this._onGesture);
   this.canvas.removeEventListener('gesturechange', this._onGesture);
   this.canvas.removeEventListener('gestureend', this._onGesture);
   if (this._ro) this._ro.disconnect();
   if (this._io) this._io.disconnect();
   document.removeEventListener('visibilitychange', this._visibility);
   if (reducedQuery.removeEventListener) reducedQuery.removeEventListener('change', this._motion);
   else if (reducedQuery.removeListener) reducedQuery.removeListener(this._motion);
   if (this._geometry) this._geometry.dispose();
   if (this._coreMat) this._coreMat.dispose();
   if (this._haloMat) this._haloMat.dispose();
   if (this.renderer) this.renderer.dispose();
   if (this.canvas && this.canvas.parentNode) this.canvas.parentNode.removeChild(this.canvas);
  }
 }

 // Default view: slightly below and in front of the arch, so the occlusal
 // surfaces, cusps and the full U-shape read immediately.
 ArchParticleHero.prototype._defaultTheta = 0.42;
 ArchParticleHero.prototype._defaultPhi = 2.60;

 window.ArchParticleHero = ArchParticleHero;

 const container = document.getElementById('hero3d');
 const fallback = document.getElementById('heroFallback');
 const hudName = document.getElementById('hudName');
 const loadWrap = document.getElementById('archLoad');
 const loadText = document.getElementById('archLoadText');
 const loadBar = document.getElementById('archLoadBar');
 const loadPct = document.getElementById('archLoadPct');
 const dragHint = document.querySelector('.drag');

 if (!container) return;
 if (!window.THREE || !THREE.STLLoader || !THREE.OrbitControls){
  if (fallback) fallback.style.display = 'block';
  if (loadWrap) loadWrap.classList.add('gone');
  return;
 }

 const paintProgress = ({phase, progress}) => {
  const pct = Math.round(progress * 100);
  if (loadPct) loadPct.textContent = pct + '%';
  if (loadBar) loadBar.style.width = pct + '%';
  if (loadText) loadText.textContent = phase === 'download' ? 'Loading upper arch'
   : phase === 'mapping' ? 'Mapping tooth surface'
   : phase === 'ready' ? 'Surface mapped' : 'Building particles';
 };

 let hero;
 try {
  hero = new ArchParticleHero(container, {
   modelUrl: 'stlfiles/Teeth.stl',
   onProgress: paintProgress,
   onReady: stats => {
    if (hudName) hudName.textContent = 'Upper arch · ' + stats.teeth + ' teeth';
    if (loadText) loadText.textContent = 'Surface mapped';
    if (loadBar) loadBar.style.width = '100%';
    if (loadPct) loadPct.textContent = '100%';
    setTimeout(() => { if (loadWrap) loadWrap.classList.add('gone'); }, 550);
   },
   onError: () => {
    if (fallback) fallback.style.display = 'block';
    if (loadWrap) loadWrap.classList.add('gone');
   }
  });
 } catch (err){
  console.error('[ArchParticleHero]', err);
  if (fallback) fallback.style.display = 'block';
  if (loadWrap) loadWrap.classList.add('gone');
  return;
 }

 container.addEventListener('archinteract', () => {
  if (dragHint) dragHint.classList.add('fade');
 }, {once: true});

 window.__archHero = hero;

  // ===== index2-style 2D scanline: the line that rides the scan plane =====
  // The 3D wave (shader) and this line share hero._scanX, so they stay locked.
  (() => {
   const scanCanvas = document.getElementById("heroScan");
   const hero3d = document.getElementById("hero3d");
   if (!scanCanvas || !hero3d) return;
   const ctx = scanCanvas.getContext("2d");
   let W = 0, H = 0, dpr = 1;

   const size = () => {
    dpr = Math.min(devicePixelRatio || 1, 2);
    W = hero3d.clientWidth;
    H = hero3d.clientHeight;
    if (!W || !H) return;
    scanCanvas.width = Math.round(W * dpr);
    scanCanvas.height = Math.round(H * dpr);
    scanCanvas.style.width = W + "px";
    scanCanvas.style.height = H + "px";
   };

   const ro = new ResizeObserver(size);
   ro.observe(hero3d);
   size();

   // Reused scratch vectors - no per-frame allocation.
   const pMid = new THREE.Vector3();

   const drawScan = () => {
    if (!W || !H) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    const hero = window.__archHero;
    if (!hero || !hero.ready) return;

    // Position comes from the same wall-clock sawtooth as the shader, so the
    // line stays exact even when the 3D loop drops frames.
    const cam = hero.camera;
    const scanT = (performance.now() - hero._scanStart) / 1000;
    const scanU = ((scanT * 0.38) % 1.6) / 1.6;
    const x = hero._scanMin + scanU * (hero._scanMax - hero._scanMin);
    // Follow the arch's sway: local (x,0,0) rotated about Y is
    // (x*cos, 0, -x*sin) in world space.
    const sway = hero._cloud ? hero._cloud.rotation.y : 0;
    pMid.set(x * Math.cos(sway), 0, -x * Math.sin(sway)).project(cam);
    if (pMid.z > 1) return;                       // plane behind the eye

    const sx = (pMid.x * 0.5 + 0.5) * W;
    if (sx < -80 || sx > W + 80) return;          // fully off-frame
    const cy = (-pMid.y * 0.5 + 0.5) * H;

    // Constant-height band around the plane (index2 uses cy-sc*.7 .. cy+sc*.5),
    // so it reads as a scan plane rather than a segment of the arch.
    const y0 = cy - H * 0.30;
    const y1 = cy + H * 0.22;
    const h = Math.max(y1 - y0, 1);

    // Soft leading glow, then the core (index2's two-layer plane).
    const gradW = 56;
    const grad = ctx.createLinearGradient(sx - gradW, 0, sx + 4, 0);
    grad.addColorStop(0, "rgba(95,208,230,0)");
    grad.addColorStop(1, "rgba(95,208,230,0.10)");
    ctx.fillStyle = grad;
    ctx.fillRect(sx - gradW, y0, gradW + 4, h);

    // 280k particles drown a 1px hairline, so the core is 2px - but blended
    // normally and only softly blurred, so it stays cyan instead of blooming.
    const lineGrad = ctx.createLinearGradient(0, y0, 0, y1);
    lineGrad.addColorStop(0, "rgba(150,235,255,0)");
    lineGrad.addColorStop(0.5, "rgba(150,235,255,0.55)");
    lineGrad.addColorStop(1, "rgba(150,235,255,0)");
    ctx.save();
    ctx.shadowColor = "rgba(110,215,255,0.45)";
    ctx.shadowBlur = 4;
    ctx.fillStyle = lineGrad;
    ctx.fillRect(sx - 1, y0, 2, h);
    ctx.restore();
   };

   const loop = () => {
    drawScan();
    requestAnimationFrame(loop);
   };
   requestAnimationFrame(loop);
  })();
})();
