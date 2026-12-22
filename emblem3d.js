// Interactive 3D MEDEVIS Emblem powered by Three.js (r128)
// Matches the glossy beveled blue cross + blue/red elliptical orbit arrow
(function () {
  'use strict';

  const host = document.querySelector('.emblem .floating');
  if (!host || typeof THREE === 'undefined') return;

  // Create container for WebGL canvas
  const canvasWrap = document.createElement('span');
  canvasWrap.className = 'model-canvas';
  canvasWrap.style.cssText =
    'position:absolute;inset:0;display:block;opacity:1;pointer-events:auto;';
  host.insertBefore(canvasWrap, host.querySelector('.glints'));

  // Renderer
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
  } catch (e) {
    canvasWrap.remove();
    return;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;
  canvasWrap.appendChild(renderer.domElement);

  const scene = new THREE.Scene();

  // Camera
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
  camera.position.set(0, 0.15, 8.8);

  // Procedural studio softbox environment map for crisp glossy reflections
  function createStudioEnvMap() {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 256;
    const ctx = c.getContext('2d');

    // Deep glossy sky-navy base
    const grad = ctx.createLinearGradient(0, 0, 0, c.height);
    grad.addColorStop(0.0, '#dff3ff');
    grad.addColorStop(0.32, '#8ac6f5');
    grad.addColorStop(0.55, '#1d4c86');
    grad.addColorStop(0.78, '#0c2348');
    grad.addColorStop(1.0, '#e8f5ff');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, c.width, c.height);

    // Bright softbox strips (gives those sharp metallic white streaks)
    function softbox(x, y, w, h, alpha) {
      ctx.save();
      ctx.globalAlpha = alpha;
      const rg = ctx.createLinearGradient(x, y, x + w, y + h);
      rg.addColorStop(0, 'rgba(255,255,255,0)');
      rg.addColorStop(0.5, 'rgba(255,255,255,1)');
      rg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = rg;
      ctx.fillRect(x, y, w, h);
      ctx.restore();
    }

    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.fillRect(40, 22, 130, 36);
    ctx.fillRect(280, 14, 175, 42);
    ctx.fillRect(160, 110, 60, 90);
    softbox(0, 58, 512, 24, 0.85);
    softbox(0, 170, 512, 18, 0.45);

    const tex = new THREE.CanvasTexture(c);
    tex.mapping = THREE.EquirectangularReflectionMapping;
    tex.encoding = THREE.sRGBEncoding;

    const pmrem = new THREE.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();
    const envRT = pmrem.fromEquirectangular(tex);
    tex.dispose();
    pmrem.dispose();
    return envRT.texture;
  }

  scene.environment = createStudioEnvMap();

  // Studio Lights
  scene.add(new THREE.AmbientLight(0xd9ecff, 0.55));

  const keyLight = new THREE.DirectionalLight(0xffffff, 1.85);
  keyLight.position.set(5, 6, 7);
  scene.add(keyLight);

  const rimLeft = new THREE.DirectionalLight(0x88d4ff, 1.35);
  rimLeft.position.set(-7, 3, 4);
  scene.add(rimLeft);

  const fillBottom = new THREE.DirectionalLight(0xaad8ff, 0.65);
  fillBottom.position.set(0, -6, 4);
  scene.add(fillBottom);

  const backLight = new THREE.DirectionalLight(0xffffff, 1.1);
  backLight.position.set(-2, 4, -7);
  scene.add(backLight);

  // Materials (high-gloss clearcoat enamel / metallic look matching screenshot)
  const blueMat = new THREE.MeshPhysicalMaterial({
    color: 0x0b63d6,
    emissive: 0x031a40,
    emissiveIntensity: 0.25,
    metalness: 0.42,
    roughness: 0.14,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    reflectivity: 1.0,
  });

  const redMat = new THREE.MeshPhysicalMaterial({
    color: 0xe61c24,
    emissive: 0x3b0406,
    emissiveIntensity: 0.22,
    metalness: 0.36,
    roughness: 0.13,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    reflectivity: 1.0,
  });

  // Root emblem group
  const emblemGroup = new THREE.Group();
  // Diagonal tilt matching the screenshot (top-left to bottom-right)
  emblemGroup.rotation.set(0.18, -0.32, 0);
  scene.add(emblemGroup);

  // ------------------------------------------------------------------
  // 1. Center 3D Rounded Cross ("+")
  // ------------------------------------------------------------------
  function buildCrossMesh() {
    const w = 0.44; // half arm thickness
    const l = 1.24; // half total length
    const r = 0.11; // corner rounding

    const s = new THREE.Shape();
    s.moveTo(-w + r, l);
    s.lineTo(w - r, l);
    s.quadraticCurveTo(w, l, w, l - r);
    s.lineTo(w, w);
    s.lineTo(l - r, w);
    s.quadraticCurveTo(l, w, l, w - r);
    s.lineTo(l, -w + r);
    s.quadraticCurveTo(l, -w, l - r, -w);
    s.lineTo(w, -w);
    s.lineTo(w, -l + r);
    s.quadraticCurveTo(w, -l, w - r, -l);
    s.lineTo(-w + r, -l);
    s.quadraticCurveTo(-w, -l, -w, -l + r);
    s.lineTo(-w, -w);
    s.lineTo(-l + r, -w);
    s.quadraticCurveTo(-l, -w, -l, -w + r);
    s.lineTo(-l, w - r);
    s.quadraticCurveTo(-l, w, -l + r, w);
    s.lineTo(-w, w);
    s.lineTo(-w, l - r);
    s.quadraticCurveTo(-w, l, -w + r, l);

    const extrudeSettings = {
      depth: 0.46,
      bevelEnabled: true,
      bevelThickness: 0.11,
      bevelSize: 0.085,
      bevelSegments: 8,
      curveSegments: 16,
    };

    const geo = new THREE.ExtrudeGeometry(s, extrudeSettings);
    geo.center();
    const mesh = new THREE.Mesh(geo, blueMat);
    mesh.position.set(-0.08, 0.05, 0.08);
    return mesh;
  }

  emblemGroup.add(buildCrossMesh());

  // ------------------------------------------------------------------
  // 2. Outer Tilted Elliptical Orbit Arrow (Blue left + Red right)
  // ------------------------------------------------------------------
  const orbitGroup = new THREE.Group();
  // Tilted diagonally so left/top is raised and right/bottom sweeps down
  orbitGroup.rotation.z = -0.58;
  orbitGroup.rotation.x = 0.22;
  orbitGroup.position.set(0.05, -0.02, -0.02);
  emblemGroup.add(orbitGroup);

  const RX = 2.68; // outer ellipse x radius
  const RY = 1.62; // outer ellipse y radius

  function buildArcSegment(startDeg, endDeg, outerOffset, innerOffset, roundStart, roundEnd, segments) {
    const startRad = (startDeg * Math.PI) / 180;
    const endRad = (endDeg * Math.PI) / 180;
    const outerPts = [];
    const innerPts = [];

    for (let i = 0; i <= segments; i++) {
      const t = i / segments;
      const a = startRad + (endRad - startRad) * t;
      // Slightly organic tapered width along the orbit
      const oRX = RX + outerOffset;
      const oRY = RY + outerOffset * 0.9;
      const iRX = RX - innerOffset;
      const iRY = RY - innerOffset * 0.9;
      outerPts.push(new THREE.Vector2(Math.cos(a) * oRX, Math.sin(a) * oRY));
      innerPts.push(new THREE.Vector2(Math.cos(a) * iRX, Math.sin(a) * iRY));
    }

    const shape = new THREE.Shape();
    shape.moveTo(outerPts[0].x, outerPts[0].y);
    for (let i = 1; i < outerPts.length; i++) {
      shape.lineTo(outerPts[i].x, outerPts[i].y);
    }

    if (roundEnd) {
      const oEnd = outerPts[outerPts.length - 1];
      const iEnd = innerPts[innerPts.length - 1];
      const mid = oEnd.clone().add(iEnd).multiplyScalar(0.5);
      const rad = oEnd.distanceTo(iEnd) * 0.5;
      const baseAngle = Math.atan2(oEnd.y - mid.y, oEnd.x - mid.x);
      for (let i = 1; i <= 10; i++) {
        const ang = baseAngle + (Math.PI * i) / 10;
        shape.lineTo(mid.x + Math.cos(ang) * rad, mid.y + Math.sin(ang) * rad);
      }
    } else {
      const lastIn = innerPts[innerPts.length - 1];
      shape.lineTo(lastIn.x, lastIn.y);
    }

    for (let i = innerPts.length - 2; i >= 0; i--) {
      shape.lineTo(innerPts[i].x, innerPts[i].y);
    }

    if (roundStart) {
      const oStart = outerPts[0];
      const iStart = innerPts[0];
      const mid = oStart.clone().add(iStart).multiplyScalar(0.5);
      const rad = oStart.distanceTo(iStart) * 0.5;
      const baseAngle = Math.atan2(iStart.y - mid.y, iStart.x - mid.x);
      for (let i = 1; i <= 10; i++) {
        const ang = baseAngle + (Math.PI * i) / 10;
        shape.lineTo(mid.x + Math.cos(ang) * rad, mid.y + Math.sin(ang) * rad);
      }
    }

    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.42,
      bevelEnabled: true,
      bevelThickness: 0.085,
      bevelSize: 0.06,
      bevelSegments: 7,
      curveSegments: 24,
    });
    geo.translate(0, 0, -0.21);
    return geo;
  }

  // Blue left-side sweep (from bottom-center ~262° around left 180° up to top-center ~96°)
  const blueGeo = buildArcSegment(96, 262, 0.24, 0.22, false, false, 64);
  orbitGroup.add(new THREE.Mesh(blueGeo, blueMat));

  // Red upper-right tail (from top-center ~96° back to rounded cap at ~36°)
  const redTailGeo = buildArcSegment(36, 96, 0.24, 0.22, true, false, 36);
  orbitGroup.add(new THREE.Mesh(redTailGeo, redMat));

  // Red bottom-right sweep leading up to the arrowhead base (from ~262° around bottom-right to ~6°)
  const redBodyGeo = buildArcSegment(262, 364, 0.24, 0.22, false, false, 48);
  orbitGroup.add(new THREE.Mesh(redBodyGeo, redMat));

  // Sharp Red Arrowhead pointing counter-clockwise from ~363° toward the rounded tail cap
  function buildArrowhead() {
    const baseAng = (362 * Math.PI) / 180;
    const tipAng = (386 * Math.PI) / 180;

    const rMid = (RX + RY) * 0.5;
    const midX = Math.cos(baseAng) * RX;
    const midY = Math.sin(baseAng) * RY;

    const outerWingX = Math.cos(baseAng) * (RX + 0.62);
    const outerWingY = Math.sin(baseAng) * (RY + 0.56);

    const innerWingX = Math.cos(baseAng) * (RX - 0.58);
    const innerWingY = Math.sin(baseAng) * (RY - 0.52);

    const tipX = Math.cos(tipAng) * (RX + 0.06);
    const tipY = Math.sin(tipAng) * (RY + 0.04);

    // Slight inward curve notch at the base
    const notchX = Math.cos(baseAng + 0.03) * RX;
    const notchY = Math.sin(baseAng + 0.03) * RY;

    const s = new THREE.Shape();
    s.moveTo(outerWingX, outerWingY);
    s.lineTo(tipX, tipY);
    s.lineTo(innerWingX, innerWingY);
    s.quadraticCurveTo(notchX, notchY, outerWingX, outerWingY);

    const geo = new THREE.ExtrudeGeometry(s, {
      depth: 0.44,
      bevelEnabled: true,
      bevelThickness: 0.09,
      bevelSize: 0.055,
      bevelSegments: 7,
      curveSegments: 16,
    });
    geo.translate(0, 0, -0.22);
    return new THREE.Mesh(geo, redMat);
  }
  orbitGroup.add(buildArrowhead());

  // Subtle glossy white glint dot placement
  const glintsEl = host.querySelector('.glints');
  if (glintsEl) {
    glintsEl.hidden = false;
    glintsEl.style.opacity = '0.9';
  }

  // Hide the static 2D fallback image smoothly once 3D canvas is ready
  const fallback = host.querySelector('.model-fallback');
  if (fallback) {
    fallback.style.opacity = '0';
    fallback.style.pointerEvents = 'none';
  }

  // Sizing
  function resize() {
    const parent = document.querySelector('.emblem') || host;
    const rect = parent.getBoundingClientRect();
    const w = Math.max(rect.width, 320);
    const h = Math.max(rect.height, 280);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    const dom = renderer.domElement;
    dom.style.width = '100%';
    dom.style.height = '100%';
    dom.style.display = 'block';
  }
  resize();
  requestAnimationFrame(resize);
  window.addEventListener('resize', resize);

  // Interactive drag-to-rotate + hover parallax + inertia
  let dragging = false;
  let lastX = 0;
  let lastY = 0;
  let targetRotY = -0.32;
  let targetRotX = 0.18;
  let velY = 0;
  let velX = 0;
  let hoverX = 0;
  let hoverY = 0;

  const hitTarget = document.querySelector('.emblem') || canvasWrap;

  hitTarget.addEventListener('pointerdown', (e) => {
    dragging = true;
    lastX = e.clientX;
    lastY = e.clientY;
    velX = 0;
    velY = 0;
    hitTarget.setPointerCapture?.(e.pointerId);
  });

  hitTarget.addEventListener('pointermove', (e) => {
    const rect = hitTarget.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      hoverX = ((e.clientX - rect.left) / rect.width - 0.5) * 0.28;
      hoverY = ((e.clientY - rect.top) / rect.height - 0.5) * 0.2;
    }
    if (!dragging) return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;
    velY = dx * 0.01;
    velX = dy * 0.008;
    targetRotY += velY;
    targetRotX = Math.max(-0.85, Math.min(0.85, targetRotX + velX));
  });

  function stopDrag() {
    dragging = false;
  }
  hitTarget.addEventListener('pointerup', stopDrag);
  hitTarget.addEventListener('pointercancel', stopDrag);
  hitTarget.addEventListener('pointerleave', () => {
    hoverX = 0;
    hoverY = 0;
  });

  // Animation loop
  let clock = 0;
  let lastTime = performance.now();

  function animate(now) {
    requestAnimationFrame(animate);
    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;

    const paused = document.body.classList.contains('animations-paused');
    if (!paused) {
      clock += dt;
      if (!dragging) {
        // Inertia decay
        targetRotY += velY;
        targetRotX = Math.max(-0.85, Math.min(0.85, targetRotX + velX));
        velY *= 0.94;
        velX *= 0.94;
        // Gentle idle showcase rotation & float
        targetRotY += Math.sin(clock * 0.55) * 0.0022;
      }
      emblemGroup.position.y = Math.sin(clock * 1.6) * 0.14;
    }

    const desiredY = targetRotY + hoverX;
    const desiredX = targetRotX + hoverY + (paused ? 0 : Math.sin(clock * 0.9) * 0.045);

    emblemGroup.rotation.y += (desiredY - emblemGroup.rotation.y) * 0.08;
    emblemGroup.rotation.x += (desiredX - emblemGroup.rotation.x) * 0.08;

    renderer.render(scene, camera);
  }

  requestAnimationFrame(animate);
})();
