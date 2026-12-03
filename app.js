import * as THREE from
"https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";

import { ENV } from "./env.js";


// -------------------------------
// PLAYER SETUP
// -------------------------------

const $ = id => document.getElementById(id);

const stage = $("stage");
const caption = $("caption");
const shotLabel = $("shot");
const title = $("title");
const timer = $("timer");
const progress = $("progressFill");
const loading = $("loading");

const scene = new THREE.Scene();

scene.background = new THREE.Color(ENV.colors.sky);
scene.fog = new THREE.Fog(ENV.colors.sky, 16, 48);

const camera = new THREE.PerspectiveCamera(
  42,
  9 / 16,
  0.1,
  100
);

const renderer = new THREE.WebGLRenderer({
  antialias: false,
  powerPreference: "low-power"
});

renderer.setPixelRatio(1);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

stage.prepend(renderer.domElement);

const outlineMaterial = new THREE.MeshBasicMaterial({
  color: 0x000000,
  side: THREE.BackSide
});

function addOutline(mesh, scale = 1.05) {
  const outline = new THREE.Mesh(mesh.geometry, outlineMaterial);
  outline.scale.setScalar(scale);
  mesh.add(outline);
}

const originalAdd = THREE.Object3D.prototype.add;
THREE.Object3D.prototype.add = function (...objects) {
  objects.forEach(o => {
    if (o.isMesh && o.material !== outlineMaterial) addOutline(o);
  });
  return originalAdd.apply(this, objects);
};



// -------------------------------
// MATERIALS AND LIGHTING
// -------------------------------

const gradientMap = (() => {
  const data = new Uint8Array([100, 255]);
  const tex = new THREE.DataTexture(data, 2, 1, THREE.RedFormat);
  tex.needsUpdate = true;
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  return tex;
})();

function material(color, emissive = 0x000000) {
  return new THREE.MeshToonMaterial({
    color: color,
    gradientMap: gradientMap
  });
}

const mats = {
  grass: material(ENV.colors.ground),
  tree: material(0x8b5a2b),
  leaves: material(0x4caf50),
  leaves2: material(0x81c784),
  orange: material(0xff9800),
  cream: material(0xffe0b2),
  white: material(0xffffff),
  black: material(0x000000),
  pink: material(0xf48fb1),
  gold: material(0xffeb3b, 0xfbc02d),
  yellow: material(0xffee58, 0xfdd835),
  blue: material(0x42a5f5, 0x1e88e5)
};

scene.add(new THREE.HemisphereLight(
  0xffffff,
  0x8899aa,
  1.5
));

const moonLight = new THREE.DirectionalLight(0xffe2b8, 1.45);
moonLight.position.set(-6, 9, 7);
moonLight.castShadow = true;
moonLight.shadow.mapSize.set(1024, 1024);
moonLight.shadow.camera.near = 1;
moonLight.shadow.camera.far = 40;
moonLight.shadow.camera.left = -12;
moonLight.shadow.camera.right = 12;
moonLight.shadow.camera.top = 12;
moonLight.shadow.camera.bottom = -12;
moonLight.shadow.bias = -0.0005;
scene.add(moonLight);

const fillLight = new THREE.DirectionalLight(0xcfdcee, 0.65);
fillLight.position.set(5, 4, 6);
scene.add(fillLight);

const rimLight = new THREE.DirectionalLight(0xffcf9a, 0.75);
rimLight.position.set(0, 6, -8);
scene.add(rimLight);

const softLight = new THREE.PointLight(0xffdca8, 0.55, 18);
softLight.position.set(0, 5, 3);
scene.add(softLight);

// -------------------------------
// GEOMETRY HELPERS
// -------------------------------

function cube(parent, w, h, d, mat, x, y, z) {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    mat
  );

  mesh.position.set(x, y, z);
  parent.add(mesh);

  return mesh;
}

function sphere(parent, radius, mat, x, y, z, detail = 6) {
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(radius, detail, detail),
    mat
  );

  mesh.position.set(x, y, z);
  parent.add(mesh);

  return mesh;
}

function group(parent = scene) {
  const g = new THREE.Group();
  parent.add(g);
  return g;
}

// -------------------------------
// FOREST ENVIRONMENT
// -------------------------------

const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(100, 100),
  mats.grass
);

ground.rotation.x = -Math.PI / 2;
ground.position.y = -0.1;
ground.receiveShadow = true;
scene.add(ground);

// Forest trees

function makeTree(x, z, scale = 1) {
  const tree = group();
  tree.position.set(x, 0, z);

  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(
      0.18 * scale,
      0.25 * scale,
      1.6 * scale,
      12
    ),
    mats.tree
  );
  trunk.position.y = 0.8 * scale;
  tree.add(trunk);

  const foliage = [
    { x: 0, y: 2.0, z: 0, r: 1.08 },
    { x: -0.52, y: 2.48, z: 0.12, r: 0.76 },
    { x: 0.52, y: 2.55, z: -0.08, r: 0.82 },
    { x: 0, y: 3.08, z: 0, r: 0.78 }
  ];

  foliage.forEach((p, i) => {
    const leaf = new THREE.Mesh(
      new THREE.SphereGeometry(p.r * scale, 16, 12),
      i % 2 === 0 ? mats.leaves : mats.leaves2
    );
    leaf.position.set(p.x * scale, p.y * scale, p.z * scale);
    leaf.scale.y = 1.15;
    tree.add(leaf);
  });

  return tree;
}

[
  [-7,-5,1.2],
  [-5,-10,1.1],
  [6,-7,1.3],
  [8,-12,1.1],
  [-9,2,0.9],
  [9,3,1],
  [-6,7,1.1],
  [7,8,0.9],
  [0,-13,1.3]
].forEach(p => makeTree(...p));
scene.traverse(o => { if (o.isMesh && o.geometry.type === 'SphereGeometry') o.castShadow = true; });

// Small flowers and mushrooms

for (let i = 0; i < 12; i++) {
  const x = Math.sin(i * 5) * 5;
  const z = Math.cos(i * 4) * 5;

  cube(
    scene,
    0.13,
    0.25,
    0.13,
    mats.leaves2,
    x,
    0.1,
    z
  );

  sphere(
    scene,
    0.13,
    i % 2 ? mats.pink : mats.yellow,
    x,
    0.27,
    z
  );
}

// -------------------------------
// CLAYMATION FOX CHARACTER
// -------------------------------

function createFox() {
  const fox = group();

  const body = sphere(fox, 0.58, mats.orange, 0, 0.88, 0, 20);
  body.scale.set(1.0, 0.9, 1.3);

  const belly = sphere(fox, 0.39, mats.cream, 0, 0.83, -0.29, 16);
  belly.scale.set(0.9, 0.95, 0.35);

  const head = group(fox);
  head.position.set(0, 1.62, -0.42);

  sphere(head, 0.58, mats.orange, 0, 0, 0, 24);

  const muzzle = sphere(head, 0.31, mats.cream, 0, -0.22, -0.43, 20);
  muzzle.scale.set(1.18, 0.76, 0.76);

  sphere(head, 0.085, mats.black, 0, -0.12, -0.63, 12);

  for (const x of [-0.32, 0.32]) {
    const ear = sphere(head, 0.28, mats.orange, x, 0.48, 0.02, 16);
    ear.scale.set(0.72, 1.45, 0.62);
    ear.rotation.z = x < 0 ? -0.2 : 0.2;

    const innerEar = sphere(head, 0.16, mats.pink, x, 0.49, -0.105, 12);
    innerEar.scale.set(0.7, 1.2, 0.3);
  }

  const eyes = [];
  for (const x of [-0.20, 0.20]) {
    sphere(head, 0.15, mats.white, x, 0.10, -0.46, 20);
    const pupil = sphere(head, 0.078, mats.black, x, 0.085, -0.575, 16);
    eyes.push(pupil);
    sphere(head, 0.032, mats.white, x - 0.025, 0.135, -0.635, 10);
  }

  for (const x of [-0.36, 0.36]) {
    const cheek = sphere(head, 0.13, mats.pink, x, -0.16, -0.35, 12);
    cheek.scale.set(1.1, 0.65, 0.35);
  }

  const legs = [];
  for (const x of [-0.29, 0.29]) {
    for (const z of [-0.32, 0.32]) {
      const leg = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.13, 0.27, 4, 10),
        mats.orange
      );
      leg.position.set(x, 0.35, z);
      fox.add(leg);
      legs.push(leg);

      sphere(fox, 0.14, mats.cream, x, 0.16, z - 0.035, 12);
    }
  }

  const tail = group(fox);
  tail.position.set(0, 0.95, 0.48);

  const tailBody = sphere(tail, 0.42, mats.orange, 0, 0.12, 0.38, 16);
  tailBody.scale.set(0.85, 0.9, 1.55);

  const tailTip = sphere(tail, 0.28, mats.cream, 0, 0.12, 0.91, 16);
  tailTip.scale.set(0.85, 0.8, 0.75);

  fox.userData = { head, legs, tail, eyes };
  fox.position.set(-3, 0, 1);
  return fox;
}

const fox = createFox();
fox.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });

// -------------------------------
// CLAYMATION FIREFLY
// -------------------------------

const firefly = group();

const flyBody = sphere(firefly, 0.25, mats.yellow, 0, 0, 0, 20);
flyBody.scale.set(1.05, 1.08, 0.9);

for (const x of [-0.09, 0.09]) {
  sphere(firefly, 0.045, mats.black, x, 0.07, -0.18, 12);
  sphere(firefly, 0.014, mats.white, x - 0.012, 0.09, -0.215, 8);
}

const wing1 = sphere(firefly, 0.19, mats.blue, -0.22, 0.12, 0.03, 16);
wing1.scale.set(1.2, 0.45, 0.65);

const wing2 = sphere(firefly, 0.19, mats.blue, 0.22, 0.12, 0.03, 16);
wing2.scale.set(1.2, 0.45, 0.65);

firefly.position.set(3, 1.8, -0.5);

const glow = new THREE.PointLight(0xffe58b, 3, 5);
firefly.add(glow);

// -------------------------------
// THE FALLEN STAR
// -------------------------------

const star = group();

const starShape = new THREE.Shape();

starShape.moveTo(0, 0.65);

for (let i = 1; i < 10; i++) {
  const angle = Math.PI / 2 + i * Math.PI / 5;
  const radius = i % 2 === 0 ? 0.65 : 0.29;

  starShape.lineTo(
    Math.cos(angle) * radius,
    Math.sin(angle) * radius
  );
}

starShape.closePath();

const starGeometry = new THREE.ExtrudeGeometry(starShape, {
  depth: 0.26,
  bevelEnabled: true,
  bevelSegments: 5,
  steps: 1,
  bevelSize: 0.09,
  bevelThickness: 0.08,
  curveSegments: 16
});

const starMesh = new THREE.Mesh(starGeometry, mats.gold);
starMesh.position.z = -0.11;
star.add(starMesh);

star.position.set(2.2, 0.85, -0.2);

const starGlow = new THREE.PointLight(
  0xffd34d,
  2.5,
  6
);

star.add(starGlow);

// -------------------------------
// SMALL PARTICLES
// -------------------------------

const particles = [];

for (let i = 0; i < 14; i++) {
  const p = sphere(
    scene,
    0.045,
    mats.yellow,
    Math.random() * 10 - 5,
    Math.random() * 3 + 0.5,
    Math.random() * 10 - 5
  );

  particles.push(p);
}

// -------------------------------
// ANIMATION ENGINE
// -------------------------------

let elapsed = 0;
let playing = false;
let lastTime = 0;
let animationFrame = null;

const clamp = (v, a, b) =>
  Math.max(a, Math.min(b, v));

const smooth = (a, b, t) => {
  const x = clamp((t - a) / (b - a), 0, 1);
  return x * x * (3 - 2 * x);
};

function animateCharacters(t) {

  // FOX APPROACHES THE STAR
  const approach = smooth(5, 11, t);

  fox.position.x = -3 + approach * 3.8;
  fox.position.z = 1 - approach * 0.9;

  // WALKING MOVEMENT
  const walking = t > 4 && t < 12;

  fox.userData.legs.forEach((leg, i) => {
    leg.rotation.x = walking
      ? Math.sin(t * 10 + i * Math.PI / 2) * 0.55
      : Math.sin(t * 2) * 0.035;
  });

  fox.userData.tail.rotation.x =
    Math.sin(t * 3) * 0.13;

  fox.userData.head.rotation.x =
    t > 11 && t < 15 ? -0.2 : Math.sin(t * 2) * 0.025;

  // FOX JUMPS TOWARDS THE STAR
  const jump = smooth(19.8, 21, t) *
    (1 - smooth(23, 24.5, t));

  fox.position.y = jump * 1.8;

  fox.rotation.z = jump * -0.12;

  // FIREFLY ENTERS
  const fireflyEntry = smooth(14.5, 17, t);

  firefly.visible = t > 14.5;

  firefly.position.x = 3 - fireflyEntry * 0.8;
  firefly.position.y =
    1.8 + Math.sin(t * 5) * 0.22;

  firefly.position.z =
    -0.5 + Math.sin(t * 2) * 0.2;

  firefly.rotation.z = Math.sin(t * 7) * 0.12;

  wing1.rotation.z = Math.sin(t * 18) * 0.5;
  wing2.rotation.z = -Math.sin(t * 18) * 0.5;

  // STAR RETURNS TO THE SKY
  const lift = smooth(21, 29, t);

  star.position.y = 0.85 + lift * 5;
  star.position.x = 2.2 - lift * 2.2;

  star.rotation.z = lift * Math.PI * 2;

  starGlow.intensity = 2.5 + lift * 2.5;

  // STAR BECOMES A SKY OBJECT
  if (t > 25) {
    star.scale.setScalar(1 - lift * 0.2);
  }

  // FLOATING MAGICAL PARTICLES
  particles.forEach((p, i) => {
    p.position.y =
      1.2 + Math.sin(t * 1.8 + i) * 0.65;

    p.position.x +=
      Math.sin(t + i) * 0.0008;
  });
}

// -------------------------------
// CAMERA CUT SYSTEM
// -------------------------------

function updateCamera(t) {

  const shotIndex = Math.min(
    ENV.shots.length - 1,
    Math.floor(t / 5)
  );

  const shot = ENV.shots[shotIndex];

  camera.position.set(...shot.pos);
  camera.lookAt(...shot.look);

  shotLabel.textContent =
    `SHOT 0${shotIndex + 1} · ${shot.name}`;

  return shotIndex;
}

// -------------------------------
// MAIN FRAME RENDER
// -------------------------------

function renderAt(t) {

  updateCamera(t);
  animateCharacters(t);

  const beat =
    ENV.beats.find(b => t >= b[0] && t < b[1])
    || ENV.beats[ENV.beats.length - 1];

  caption.textContent = beat[2];

  title.style.opacity = t < 3 ? "1" : "0";

  progress.style.width =
    `${(t / ENV.duration) * 100}%`;

  const seconds = Math.floor(t);

  timer.textContent =
    `00:${String(seconds).padStart(2, "0")} / 00:30`;

  renderer.render(scene, camera);
}

// -------------------------------
// RESPONSIVE 16:9 VIEW
// -------------------------------


function resize() {

  // Actual video resolution: 720 x 1280
  renderer.setSize(720, 1280, false);

  // Portrait camera
  camera.aspect = 9 / 16;
  camera.updateProjectionMatrix();

  // CSS scales the canvas to fit the preview
  renderAt(elapsed);
}


const observer = new ResizeObserver(resize);
observer.observe(stage);

// -------------------------------
// PLAY / PAUSE / REPLAY
// -------------------------------

function tick(now) {

  if (!playing) return;

  elapsed += (now - lastTime) / 1000;
  lastTime = now;

  elapsed = Math.min(elapsed, ENV.duration);

  renderAt(elapsed);

  if (elapsed >= ENV.duration) {
    pause();
    return;
  }

  animationFrame = requestAnimationFrame(tick);
}

function play() {

  if (elapsed >= ENV.duration) {
    elapsed = 0;
  }

  playing = true;
  lastTime = performance.now();

  $("playBtn").textContent = "Ⅱ Pause";

  animationFrame = requestAnimationFrame(tick);
}

function pause() {

  playing = false;

  cancelAnimationFrame(animationFrame);

  $("playBtn").textContent = "▶ Play";
}

$("playBtn").onclick = () => {
  playing ? pause() : play();
};

$("replayBtn").onclick = () => {

  pause();

  elapsed = 0;
  renderAt(0);

  play();
};

// -------------------------------
// VIDEO DOWNLOAD
// -------------------------------


let recordedVideoURL = null;

$("downloadBtn").onclick = () => {

  const saveLink = $("saveVideo");

  // If recording is already complete, save it.
  if (recordedVideoURL) {
    saveLink.click();
    return;
  }

  if (!renderer.domElement.captureStream ||
      !window.MediaRecorder) {
    alert("Please use the latest Chrome or Edge.");
    return;
  }

  pause();
  elapsed = 0;
  renderAt(0);

  const stream = renderer.domElement.captureStream(30);

  const mime = MediaRecorder.isTypeSupported(
    "video/webm;codecs=vp9"
  )
    ? "video/webm;codecs=vp9"
    : "video/webm";

  const recorder = new MediaRecorder(stream, {
    mimeType: mime,
    videoBitsPerSecond: 3500000
  });

  const chunks = [];

  $("downloadBtn").disabled = true;
  $("downloadBtn").textContent = "● Recording...";

  saveLink.hidden = true;

  recorder.ondataavailable = event => {
    if (event.data.size > 0) {
      chunks.push(event.data);
    }
  };

  recorder.onerror = event => {
    console.error("Recording error:", event.error);
    alert("Recording failed. Check the browser console.");
    stream.getTracks().forEach(track => track.stop());
    $("downloadBtn").disabled = false;
    $("downloadBtn").textContent = "↓ Download video";
  };

  recorder.onstop = () => {

    const blob = new Blob(chunks, {
      type: "video/webm"
    });

    recordedVideoURL = URL.createObjectURL(blob);

    // Prepare a visible download link.
    saveLink.href = recordedVideoURL;
    saveLink.download = "the-little-star-shorts.webm";
    saveLink.hidden = false;

    $("downloadBtn").disabled = false;
    $("downloadBtn").textContent = "✓ Recording complete";

    // Stop camera stream after the recording is finalised.
    stream.getTracks().forEach(track => track.stop());

    console.log("Video ready:", blob.size, "bytes");
  };

  recorder.start();

  const start = performance.now();

  function recordFrame(now) {

    elapsed = Math.min(
      ENV.duration,
      (now - start) / 1000
    );

    renderAt(elapsed);

    if (elapsed < ENV.duration) {
      requestAnimationFrame(recordFrame);
    } else {
      recorder.stop();
    }
  }

  requestAnimationFrame(recordFrame);
};


// -------------------------------
// INITIALISE
// -------------------------------

document.querySelector("#cutMarkers").innerHTML =
  Array.from({ length: 5 }, (_, i) =>
    `<i class="cut" style="left:${((i + 1) / 6) * 100}%"></i>`
  ).join("");

resize();
renderAt(0);

loading.style.display = "none";

document.addEventListener("visibilitychange", () => {
  if (document.hidden) pause();
});
