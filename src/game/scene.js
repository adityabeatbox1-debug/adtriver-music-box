import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import * as kit from "../lib/scene3d.js";

const ASSET_FALLBACKS = {
  BOX_WOOD_TEXTURE: "/generated-assets/box_wood_texture.webp",
  DESK_WOOD_TEXTURE: "/generated-assets/desk_wood_texture.webp",
  SUNSET_WINDOW_BACKDROP: "/generated-assets/sunset_window_backdrop.webp",
};

function assetUrl(assets, key) {
  try {
    return assets?.get(key) || ASSET_FALLBACKS[key];
  } catch {
    return ASSET_FALLBACKS[key];
  }
}

function configureTexture(texture, { repeat = [1, 1], colorSpace = THREE.SRGBColorSpace, wrap = THREE.RepeatWrapping } = {}) {
  texture.colorSpace = colorSpace;
  texture.wrapS = wrap;
  texture.wrapT = wrap;
  texture.repeat.set(repeat[0], repeat[1]);
  return texture;
}

function loadTexture(url, options) {
  return new Promise((resolve, reject) => {
    new THREE.TextureLoader().load(
      url,
      (texture) => resolve(configureTexture(texture, options)),
      undefined,
      reject,
    );
  });
}

function woodFallbackTexture(options, { base, plank, grain }) {
  const texture = makeCanvasTexture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, w, h);
    const plankHeight = h / plank;
    for (let y = 0; y <= h; y += plankHeight) {
      ctx.strokeStyle = "rgba(0, 0, 0, 0.14)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    ctx.strokeStyle = grain;
    for (let i = 0; i < 40; i += 1) {
      const y = (i / 40) * h + (plankHeight / 2) * ((i % 2) - 0.5);
      ctx.globalAlpha = 0.12 + ((i * 7) % 10) / 40;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, y);
      for (let x = 0; x <= w; x += w / 6) {
        ctx.lineTo(x, y + Math.sin(x * 0.02 + i) * 6);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  });
  return configureTexture(texture, options);
}

function sunsetFallbackTexture(options) {
  const texture = makeCanvasTexture(512, 768, (ctx, w, h) => {
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, "#5a3a63");
    sky.addColorStop(0.35, "#c8623f");
    sky.addColorStop(0.6, "#f2a35a");
    sky.addColorStop(1, "#3a2a1c");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);
    const sunY = h * 0.42;
    const glow = ctx.createRadialGradient(w / 2, sunY, 10, w / 2, sunY, w * 0.6);
    glow.addColorStop(0, "rgba(255, 232, 170, 0.9)");
    glow.addColorStop(1, "rgba(255, 232, 170, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#ffe6a8";
    ctx.beginPath();
    ctx.arc(w / 2, sunY, w * 0.22, 0, Math.PI * 2);
    ctx.fill();
  });
  return configureTexture(texture, { ...options, wrap: THREE.ClampToEdgeWrapping });
}

async function loadTextureWithFallback(url, options, makeFallback) {
  try {
    return await loadTexture(url, options);
  } catch {
    return makeFallback();
  }
}

export async function loadSceneAssets(assets) {
  const [boxWood, deskWood, backdrop] = await Promise.all([
    loadTextureWithFallback(
      assetUrl(assets, "BOX_WOOD_TEXTURE"),
      { repeat: [1.6, 1.2] },
      () => woodFallbackTexture({ repeat: [1.6, 1.2] }, { base: "#caa06a", plank: 6, grain: "#7a4f28" }),
    ),
    loadTextureWithFallback(
      assetUrl(assets, "DESK_WOOD_TEXTURE"),
      { repeat: [4.5, 3.2] },
      () => woodFallbackTexture({ repeat: [4.5, 3.2] }, { base: "#8a5a34", plank: 8, grain: "#4a2f1a" }),
    ),
    loadTextureWithFallback(
      assetUrl(assets, "SUNSET_WINDOW_BACKDROP"),
      { repeat: [1, 1] },
      () => sunsetFallbackTexture({ repeat: [1, 1] }),
    ),
  ]);
  return { boxWood, deskWood, backdrop };
}

function makeCanvasTexture(width, height, draw) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  draw(ctx, width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function updateButtonTexture(texture, playing) {
  const canvas = texture.image;
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const gradient = ctx.createRadialGradient(112, 88, 18, 128, 128, 126);
  gradient.addColorStop(0, "#fff0c8");
  gradient.addColorStop(0.48, "#b8793f");
  gradient.addColorStop(1, "#5a301a");
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(128, 128, 120, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 10;
  ctx.strokeStyle = "rgba(255, 236, 189, 0.8)";
  ctx.stroke();
  ctx.fillStyle = "rgba(255, 248, 229, 0.96)";
  if (playing) {
    ctx.fillRect(91, 80, 28, 92);
    ctx.fillRect(137, 80, 28, 92);
  } else {
    ctx.beginPath();
    ctx.moveTo(92, 73);
    ctx.lineTo(92, 183);
    ctx.lineTo(181, 128);
    ctx.closePath();
    ctx.fill();
  }
  texture.needsUpdate = true;
}

function makeNameplateTexture() {
  return makeCanvasTexture(768, 192, (ctx, width, height) => {
    const gradient = ctx.createLinearGradient(0, 0, width, height);
    gradient.addColorStop(0, "#7b4b1c");
    gradient.addColorStop(0.2, "#f4d38a");
    gradient.addColorStop(0.62, "#b07428");
    gradient.addColorStop(1, "#fff0aa");
    ctx.fillStyle = gradient;
    ctx.roundRect(16, 22, width - 32, height - 44, 22);
    ctx.fill();
    ctx.strokeStyle = "rgba(71, 37, 12, 0.62)";
    ctx.lineWidth = 8;
    ctx.stroke();
    ctx.fillStyle = "#4c2912";
    ctx.font = "700 74px 'Cormorant Garamond', Georgia, serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("from adtriver", width / 2, height / 2 + 4);
  });
}

function cylinderBetween(start, end, radius, material, segments = 18) {
  const direction = end.clone().sub(start);
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, direction.length(), segments), material);
  mesh.position.copy(start).add(end).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function createHeartGeometry() {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0.32);
  shape.bezierCurveTo(-0.62, 0.88, -1.25, 0.18, -0.7, -0.42);
  shape.bezierCurveTo(-0.36, -0.78, 0, -1.02, 0, -1.12);
  shape.bezierCurveTo(0, -1.02, 0.36, -0.78, 0.7, -0.42);
  shape.bezierCurveTo(1.25, 0.18, 0.62, 0.88, 0, 0.32);
  return new THREE.ShapeGeometry(shape);
}

function createFerrisWheel(materials) {
  const group = new THREE.Group();
  group.name = "rotating wooden ferris wheel";
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.035, 12, 96), materials.wheel);
  ring.castShadow = true;
  group.add(ring);

  for (let i = 0; i < 10; i += 1) {
    const angle = (i / 10) * Math.PI * 2;
    const end = new THREE.Vector3(Math.cos(angle) * 1.02, Math.sin(angle) * 1.02, 0);
    group.add(cylinderBetween(new THREE.Vector3(0, 0, 0), end, 0.015, materials.wheel, 10));
  }

  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.18, 32), materials.brass);
  hub.rotation.x = Math.PI / 2;
  group.add(hub);

  const cabins = new THREE.Group();
  cabins.name = "tiny ferris cabins";
  for (let i = 0; i < 6; i += 1) {
    const angle = (i / 6) * Math.PI * 2;
    const cabin = new THREE.Group();
    const roof = kit.box({ width: 0.28, height: 0.06, depth: 0.12, color: 0xc78c43, roughness: 0.55 });
    const bucket = kit.box({ width: 0.24, height: 0.18, depth: 0.14, color: 0x8b4f2a, roughness: 0.7 });
    bucket.position.y = -0.12;
    cabin.add(roof, bucket);
    cabin.position.set(Math.cos(angle) * 0.92, Math.sin(angle) * 0.92, 0.05);
    cabin.userData.angle = angle;
    cabins.add(cabin);
  }
  group.add(cabins);
  return { group, cabins };
}

function createMusicBox(materials) {
  const root = new THREE.Group();
  root.name = "retro TV music box";
  const frontZ = 1.1;

  const cabinet = kit.box({ width: 4.8, height: 4.45, depth: 2.1, color: 0xffffff, roughness: 0.72 });
  cabinet.material = materials.wood;
  cabinet.position.y = 2.58;
  root.add(cabinet);

  const screenBack = kit.box({ width: 3.58, height: 2.32, depth: 0.08, color: 0x2b170d, roughness: 0.9 });
  screenBack.position.set(0, 3.16, frontZ + 0.012);
  root.add(screenBack);

  const framePieces = [
    { w: 4.12, h: 0.32, x: 0, y: 4.54 },
    { w: 4.12, h: 0.32, x: 0, y: 1.78 },
    { w: 0.34, h: 2.46, x: -2.06, y: 3.16 },
    { w: 0.34, h: 2.46, x: 2.06, y: 3.16 },
  ];
  for (const piece of framePieces) {
    const mesh = kit.box({ width: piece.w, height: piece.h, depth: 0.18, color: 0xffffff, roughness: 0.66 });
    mesh.material = materials.wood;
    mesh.position.set(piece.x, piece.y, frontZ + 0.09);
    root.add(mesh);
  }

  const glass = new THREE.Mesh(new THREE.PlaneGeometry(3.58, 2.32), materials.glass);
  glass.position.set(0, 3.16, frontZ + 0.18);
  root.add(glass);

  const ferris = createFerrisWheel(materials);
  ferris.group.position.set(0, 3.18, frontZ + 0.08);
  root.add(ferris.group);

  const supportA = cylinderBetween(new THREE.Vector3(-0.55, 2.0, frontZ + 0.07), new THREE.Vector3(0, 3.18, frontZ + 0.07), 0.035, materials.wheel);
  const supportB = cylinderBetween(new THREE.Vector3(0.55, 2.0, frontZ + 0.07), new THREE.Vector3(0, 3.18, frontZ + 0.07), 0.035, materials.wheel);
  const rail = kit.box({ width: 2.55, height: 0.055, depth: 0.1, color: 0xbf7b39 });
  rail.position.set(0, 1.95, frontZ + 0.08);
  root.add(supportA, supportB, rail);

  const fairyLights = new THREE.Group();
  fairyLights.name = "warm fairy lights";
  for (let i = 0; i < 14; i += 1) {
    const angle = (i / 14) * Math.PI * 2;
    const light = kit.sphere({ radius: 0.045, segments: 12, color: 0xffd26d, roughness: 0.22 });
    light.material = materials.light.clone();
    light.position.set(Math.cos(angle) * 1.05, Math.sin(angle) * 1.05, 0.09);
    light.userData.phase = angle;
    fairyLights.add(light);
  }
  ferris.group.add(fairyLights);

  const buttonTexture = makeCanvasTexture(256, 256, () => {});
  updateButtonTexture(buttonTexture, false);
  const buttonGroup = new THREE.Group();
  buttonGroup.name = "tactile Play/Pause button";
  buttonGroup.userData.action = "button";
  const button = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.28, 48), materials.button);
  button.rotation.x = Math.PI / 2;
  const buttonFace = new THREE.Mesh(new THREE.CircleGeometry(0.39, 48), new THREE.MeshBasicMaterial({ map: buttonTexture, transparent: true }));
  buttonFace.position.z = 0.151;
  buttonGroup.add(button, buttonFace);
  buttonGroup.position.set(-1.22, 0.93, frontZ + 0.28);
  root.add(buttonGroup);

  const knobGroup = new THREE.Group();
  knobGroup.name = "rotating track knob";
  knobGroup.userData.action = "knob";
  const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.44, 0.42, 48), materials.knob);
  knob.rotation.x = Math.PI / 2;
  knob.castShadow = true;
  knobGroup.add(knob);
  for (let i = 0; i < 16; i += 1) {
    const tick = kit.box({ width: 0.035, height: 0.14, depth: 0.045, color: 0x5d321d });
    const angle = (i / 16) * Math.PI * 2;
    tick.position.set(Math.cos(angle) * 0.43, Math.sin(angle) * 0.43, 0.23);
    tick.rotation.z = angle;
    knobGroup.add(tick);
  }
  const pointer = kit.box({ width: 0.08, height: 0.34, depth: 0.04, color: 0xfff2d0 });
  pointer.position.set(0, 0.14, 0.25);
  knobGroup.add(pointer);
  knobGroup.position.set(1.28, 0.93, frontZ + 0.24);
  root.add(knobGroup);

  const plateTexture = makeNameplateTexture();
  const plate = kit.box({ width: 1.64, height: 0.36, depth: 0.06, color: 0xd69a3b, metalness: 0.42, roughness: 0.32 });
  plate.material = materials.brass;
  plate.position.set(0, 0.38, frontZ + 0.17);
  const plateFace = new THREE.Mesh(new THREE.PlaneGeometry(1.58, 0.32), new THREE.MeshBasicMaterial({ map: plateTexture }));
  plateFace.position.set(0, 0.38, frontZ + 0.204);
  root.add(plate, plateFace);

  const footPositions = [
    [-1.65, 0.1, 0.64],
    [1.65, 0.1, 0.64],
    [-1.65, 0.1, -0.62],
    [1.65, 0.1, -0.62],
  ];
  for (const [x, y, z] of footPositions) {
    const foot = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.28, 6, 16), materials.cream);
    foot.position.set(x, y, z);
    foot.castShadow = true;
    root.add(foot);
  }

  const antennaBase = kit.sphere({ radius: 0.28, segments: 24, color: 0xead9a2, roughness: 0.52 });
  antennaBase.scale.y = 0.45;
  antennaBase.position.set(0, 4.93, 0.08);
  root.add(antennaBase);
  const leftAntenna = cylinderBetween(new THREE.Vector3(-0.12, 5.02, 0.1), new THREE.Vector3(-1.0, 6.42, 0.15), 0.018, materials.metal, 12);
  const rightAntenna = cylinderBetween(new THREE.Vector3(0.12, 5.02, 0.1), new THREE.Vector3(1.0, 6.36, 0.12), 0.018, materials.metal, 12);
  const tipL = kit.sphere({ radius: 0.07, segments: 16, color: 0xece5d7, metalness: 0.5, roughness: 0.28 });
  const tipR = tipL.clone();
  tipL.position.set(-1.0, 6.42, 0.15);
  tipR.position.set(1.0, 6.36, 0.12);
  root.add(leftAntenna, rightAntenna, tipL, tipR);

  return { root, ferris, fairyLights, buttonGroup, knobGroup, buttonTexture };
}

function createDust() {
  const count = 170;
  const positions = new Float32Array(count * 3);
  const velocities = new Float32Array(count * 3);
  for (let i = 0; i < count; i += 1) {
    positions[i * 3] = (Math.random() - 0.5) * 7;
    positions[i * 3 + 1] = Math.random() * 5.8 + 0.8;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 4 + 1.2;
    velocities[i * 3] = (Math.random() - 0.5) * 0.025;
    velocities[i * 3 + 1] = Math.random() * 0.08 + 0.02;
    velocities[i * 3 + 2] = (Math.random() - 0.5) * 0.025;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  const material = new THREE.PointsMaterial({
    color: 0xffd99a,
    size: 0.035,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  return { points: new THREE.Points(geometry, material), velocities };
}

function createHearts() {
  const geometry = createHeartGeometry();
  const pool = [];
  const group = new THREE.Group();
  for (let i = 0; i < 52; i += 1) {
    const material = new THREE.MeshBasicMaterial({
      color: i % 2 === 0 ? 0xff5a84 : 0xff2f45,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.visible = false;
    group.add(mesh);
    pool.push({ mesh, life: 0, maxLife: 1, velocity: new THREE.Vector3(), spin: 0 });
  }
  return { group, pool, spawnClock: 0 };
}

function spawnHeart(hearts) {
  const item = hearts.pool.find((heart) => heart.life <= 0);
  if (!item) return;
  item.life = 1.85 + Math.random() * 0.75;
  item.maxLife = item.life;
  item.velocity.set((Math.random() - 0.5) * 0.34, 0.42 + Math.random() * 0.36, 0.45 + Math.random() * 0.25);
  item.spin = (Math.random() - 0.5) * 1.4;
  item.mesh.position.set((Math.random() - 0.5) * 2.15, 2.72 + Math.random() * 0.72, 1.35);
  item.mesh.rotation.set(0, 0, (Math.random() - 0.5) * 0.8);
  item.mesh.scale.setScalar(0.075 + Math.random() * 0.055);
  item.mesh.material.opacity = 0.78;
  item.mesh.visible = true;
}

export function createMusicBoxScene({ mount, textures, tracks }) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.domElement.className = "game-surface music-box-canvas";
  mount.append(renderer.domElement);

  const scene = new THREE.Scene();
  scene.name = "Adtriver Sunset Music Box Scene";
  scene.background = new THREE.Color(0xb77b4d);
  scene.fog = new THREE.Fog(0x8d5b36, 10, 25);

  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 80);
  camera.position.set(0, 3.15, 14);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(0, 2.7, 0);
  controls.enableDamping = true;
  controls.dampingFactor = 0.075;
  controls.enablePan = false;
  controls.minDistance = 4.2;
  controls.maxDistance = 13.5;
  controls.minPolarAngle = 0.02;
  controls.maxPolarAngle = Math.PI - 0.02;
  controls.enabled = false;

  kit.addDefaultLights(scene, { intensity: 1.05 });
  const sunset = new THREE.DirectionalLight(0xffb26c, 1.9);
  sunset.position.set(4.2, 4.5, -3.8);
  scene.add(sunset);

  const woodMaterial = new THREE.MeshStandardMaterial({ map: textures.boxWood, color: 0xffffff, roughness: 0.64, metalness: 0.02 });
  const materials = {
    wood: woodMaterial,
    wheel: new THREE.MeshStandardMaterial({ color: 0xc88744, roughness: 0.63, metalness: 0.02 }),
    brass: new THREE.MeshStandardMaterial({ color: 0xd89b3a, metalness: 0.42, roughness: 0.28 }),
    metal: new THREE.MeshStandardMaterial({ color: 0xded8cb, metalness: 0.64, roughness: 0.18 }),
    cream: new THREE.MeshStandardMaterial({ color: 0xf1d89a, roughness: 0.44 }),
    button: new THREE.MeshStandardMaterial({ color: 0xa9652f, roughness: 0.35, metalness: 0.12 }),
    knob: new THREE.MeshStandardMaterial({ color: 0x9b572a, roughness: 0.48, metalness: 0.08 }),
    glass: new THREE.MeshPhysicalMaterial({ color: 0xf4d8ac, transparent: true, opacity: 0.28, roughness: 0.05, metalness: 0.03, clearcoat: 1, clearcoatRoughness: 0.05, side: THREE.DoubleSide }),
    light: new THREE.MeshBasicMaterial({ color: 0xffd87b, transparent: true, opacity: 0.45 }),
  };

  const backdrop = new THREE.Mesh(new THREE.PlaneGeometry(10, 15), new THREE.MeshBasicMaterial({ map: textures.backdrop, depthWrite: false }));
  backdrop.position.set(0.7, 5.25, -5.4);
  scene.add(backdrop);

  const desk = kit.ground({ size: 16, color: 0xffffff, roughness: 0.88 });
  desk.material = new THREE.MeshStandardMaterial({ map: textures.deskWood, color: 0xffffff, roughness: 0.82, metalness: 0.02 });
  desk.position.y = -0.02;
  scene.add(desk);

  const box = createMusicBox(materials);
  box.root.position.set(0, 0, 0);
  scene.add(box.root);

  const dust = createDust();
  scene.add(dust.points);
  const hearts = createHearts();
  scene.add(hearts.group);

  const state = {
    playing: false,
    trackIndex: 0,
    buttonPress: 0,
    intro: false,
    introDone: false,
    introTime: 0,
    knobRotation: 0,
    targetKnobRotation: 0,
  };

  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(mount);
  resize();

  function resize() {
    const rect = mount.getBoundingClientRect();
    const width = Math.max(1, rect.width);
    const height = Math.max(1, rect.height);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  }

  function beginIntro() {
    state.intro = true;
    state.introDone = false;
    state.introTime = 0;
    controls.enabled = false;
    camera.position.set(0, 3.1, 13.2);
    controls.target.set(0, 2.74, 0.25);
  }

  function setPlaying(playing) {
    state.playing = playing;
    state.buttonPress = 1;
    updateButtonTexture(box.buttonTexture, playing);
  }

  function setTrack(index) {
    state.trackIndex = index;
    state.targetKnobRotation = index * Math.PI * 0.48;
  }

  function render(delta, elapsed) {
    const track = tracks[state.trackIndex];
    if (state.intro && !state.introDone) {
      state.introTime += delta;
      const t = Math.min(1, state.introTime / 2.35);
      const eased = 1 - (1 - t) ** 3;
      camera.position.lerpVectors(new THREE.Vector3(0, 3.1, 13.2), new THREE.Vector3(0, 2.86, 7.85), eased);
      controls.target.lerpVectors(new THREE.Vector3(0, 2.74, 0.25), new THREE.Vector3(0, 2.64, 0.12), eased);
      if (t >= 1) {
        state.introDone = true;
        controls.enabled = true;
      }
    }

    if (state.playing) {
      box.ferris.group.rotation.z += delta * 0.46;
    }

    for (const cabin of box.ferris.cabins.children) {
      cabin.rotation.z = -box.ferris.group.rotation.z;
    }

    const glow = state.playing ? 0.75 + Math.sin(elapsed * 5.5) * 0.22 : 0.18;
    for (const light of box.fairyLights.children) {
      light.material.opacity = glow;
      light.scale.setScalar(state.playing ? 1 + Math.sin(elapsed * 4 + light.userData.phase) * 0.18 : 0.74);
    }

    state.buttonPress = Math.max(0, state.buttonPress - delta * 7);
    box.buttonGroup.position.z = 1.38 - state.buttonPress * 0.1;
    state.knobRotation += (state.targetKnobRotation - state.knobRotation) * Math.min(1, delta * 12);
    box.knobGroup.rotation.z = state.knobRotation + Math.sin(elapsed * 1.7) * 0.012;

    const dustOpacity = state.playing && track.effect === "dust" ? 0.68 : 0.08;
    dust.points.material.opacity += (dustOpacity - dust.points.material.opacity) * Math.min(1, delta * 4);
    const position = dust.points.geometry.attributes.position;
    for (let i = 0; i < position.count; i += 1) {
      position.array[i * 3] += dust.velocities[i * 3] * delta;
      position.array[i * 3 + 1] += dust.velocities[i * 3 + 1] * delta;
      position.array[i * 3 + 2] += dust.velocities[i * 3 + 2] * delta;
      if (position.array[i * 3 + 1] > 6.7) position.array[i * 3 + 1] = 0.9;
    }
    position.needsUpdate = true;

    hearts.spawnClock += delta;
    if (state.playing && track.effect === "hearts" && hearts.spawnClock > 0.12) {
      hearts.spawnClock = 0;
      spawnHeart(hearts);
      spawnHeart(hearts);
    }
    for (const heart of hearts.pool) {
      if (heart.life <= 0) continue;
      heart.life -= delta;
      if (heart.life <= 0) {
        heart.mesh.visible = false;
        continue;
      }
      heart.mesh.position.addScaledVector(heart.velocity, delta);
      heart.mesh.rotation.z += heart.spin * delta;
      heart.mesh.rotation.y = Math.sin(elapsed * 2 + heart.maxLife) * 0.34;
      const alpha = Math.sin((heart.life / heart.maxLife) * Math.PI);
      heart.mesh.material.opacity = Math.max(0, alpha) * 0.82;
    }

    controls.update();
    renderer.render(scene, camera);
  }

  function dispose() {
    resizeObserver.disconnect();
    controls.dispose();
    scene.traverse((object) => {
      if (object.geometry) object.geometry.dispose();
      if (object.material) {
        const materialsList = Array.isArray(object.material) ? object.material : [object.material];
        for (const material of materialsList) material.dispose();
      }
    });
    renderer.dispose();
    renderer.domElement.remove();
  }

  return {
    canvas: renderer.domElement,
    camera,
    controls,
    beginIntro,
    render,
    dispose,
    setPlaying,
    setTrack,
    introComplete: () => state.introDone,
    getInteractiveTargets: () => [box.buttonGroup, box.knobGroup],
  };
}
