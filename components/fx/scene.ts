/**
 * The 3D scenes (three.js). Only ever loaded with a dynamic import from `Fx3D`, on phones that
 * get the full effects, so three.js never weighs on the first page load.
 *
 * - "ambient": brand-coloured shapes drifting behind the landing page, leaning towards the
 *   finger/mouse, plus butterflies fluttering around the edges (tap one and it darts off).
 *   With `intro`, the shapes burst out from the centre first (first open only).
 * - "trophy": a gold trophy spins in while stars burst out behind it (end of a game).
 */
import {
  AmbientLight,
  BoxGeometry,
  BufferGeometry,
  CylinderGeometry,
  DirectionalLight,
  DoubleSide,
  ExtrudeGeometry,
  Group,
  IcosahedronGeometry,
  LatheGeometry,
  Material,
  Mesh,
  MeshStandardMaterial,
  OctahedronGeometry,
  PerspectiveCamera,
  Raycaster,
  Scene,
  Shape,
  ShapeGeometry,
  TorusGeometry,
  Vector2,
  WebGLRenderer,
} from "three";
import { play } from "@/lib/sound";

export type SceneKind = "ambient" | "trophy";

const COLORS = [0xff6f9f, 0x58a6f2, 0xffe066, 0xa65cf0, 0x5ee0a0];
const FRAME_MS = 1000 / 40; // ~40 fps is plenty for drifting shapes and saves battery
const TROPHY_MS = 7000; // then the last frame stays

function starGeometry(): BufferGeometry {
  const shape = new Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? 0.6 : 0.26;
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
    if (i === 0) shape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else shape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  const geometry = new ExtrudeGeometry(shape, {
    depth: 0.22,
    bevelEnabled: true,
    bevelSize: 0.05,
    bevelThickness: 0.05,
  });
  geometry.center();
  return geometry;
}

/** One wing (upper and lower lobe), drawn to the right of the body; mirrored for the left. */
function wingGeometry(): BufferGeometry {
  const shape = new Shape();
  shape.moveTo(0, 0);
  shape.bezierCurveTo(0.25, 0.65, 0.95, 0.75, 0.85, 0.2);
  shape.bezierCurveTo(0.8, 0, 0.45, -0.02, 0.05, -0.02);
  shape.bezierCurveTo(0.5, -0.1, 0.62, -0.5, 0.32, -0.58);
  shape.bezierCurveTo(0.12, -0.55, 0.04, -0.25, 0, 0);
  return new ShapeGeometry(shape, 12);
}

/** Text column half-width in world units: shapes and butterflies keep out of it on wide screens. */
const INNER = 2.6;

interface Butterfly {
  root: Group;
  tilt: Group;
  left: Group;
  right: Group;
  pos: Vector2;
  vel: Vector2;
  target: Vector2;
  side: number;
  phase: number;
  /** Seconds left of darting away after a tap. */
  startled: number;
}

const easeOutBack = (x: number) => 1 + 2.7 * Math.pow(x - 1, 3) + 1.7 * Math.pow(x - 1, 2);

interface Piece {
  mesh: Mesh;
  home: { x: number; y: number; z: number };
  spin: { x: number; y: number };
  speed: number;
  /** Burst velocity for the trophy's stars. */
  v?: { x: number; y: number; z: number };
}

export function startScene(canvas: HTMLCanvasElement, opts: { kind: SceneKind; intro?: boolean }): () => void {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: window.devicePixelRatio < 2 });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  const scene = new Scene();
  const camera = new PerspectiveCamera(50, 1, 0.1, 100);
  camera.position.z = opts.kind === "trophy" ? 7 : 12;
  scene.add(new AmbientLight(0xffffff, 1.1));
  const sun = new DirectionalLight(0xffffff, 2.2);
  sun.position.set(3, 5, 6);
  scene.add(sun);

  const geometries: BufferGeometry[] = [
    starGeometry(),
    new IcosahedronGeometry(0.5),
    new OctahedronGeometry(0.55),
    new TorusGeometry(0.45, 0.16, 12, 28),
  ];
  const materials: Material[] = COLORS.map(
    (color) => new MeshStandardMaterial({ color, roughness: 0.45, flatShading: true }),
  );
  const pieces: Piece[] = [];
  const root = new Group();
  scene.add(root);

  const add = (i: number, home: Piece["home"]) => {
    const mesh = new Mesh(geometries[i % geometries.length], materials[i % materials.length]);
    mesh.position.set(home.x, home.y, home.z);
    mesh.rotation.set(Math.random() * 6, Math.random() * 6, 0);
    root.add(mesh);
    const piece: Piece = {
      mesh,
      home,
      spin: { x: (Math.random() - 0.5) * 0.8, y: (Math.random() - 0.5) * 0.8 },
      speed: 0.15 + Math.random() * 0.25,
    };
    pieces.push(piece);
    return piece;
  };

  let trophy: Group | null = null;
  if (opts.kind === "ambient") {
    // Kept to the sides so they never sit behind the text people are reading. x is a share of
    // the space beside the text (-1..1), so wide screens get shapes right out to the corners.
    for (let i = 0; i < 18; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      add(i, { x: side * Math.random(), y: -10 + Math.random() * 20, z: -6 + Math.random() * 6 });
    }
  } else {
    const gold = new MeshStandardMaterial({
      color: 0xf5c542,
      metalness: 0.6,
      roughness: 0.3,
      emissive: 0x4a3300,
      side: DoubleSide,
    });
    materials.push(gold);
    const cupProfile = [
      [0.05, 0],
      [0.55, 0.05],
      [0.75, 0.45],
      [0.82, 0.95],
      [0.85, 1.25],
      [0.78, 1.25],
      [0.7, 0.95],
      [0.6, 0.5],
      [0.05, 0.1],
    ].map(([x, y]) => new Vector2(x, y));
    const parts: Array<[BufferGeometry, [number, number, number], [number, number, number]?]> = [
      [new LatheGeometry(cupProfile, 32), [0, 0.2, 0]],
      [new TorusGeometry(0.32, 0.07, 10, 24, Math.PI), [-0.85, 0.95, 0], [0, 0, Math.PI / 2]],
      [new TorusGeometry(0.32, 0.07, 10, 24, Math.PI), [0.85, 0.95, 0], [0, 0, -Math.PI / 2]],
      [new CylinderGeometry(0.12, 0.18, 0.55, 16), [0, -0.1, 0]],
      [new BoxGeometry(1.1, 0.28, 0.7), [0, -0.45, 0]],
    ];
    trophy = new Group();
    for (const [geometry, position, rotation] of parts) {
      geometries.push(geometry);
      const mesh = new Mesh(geometry, gold);
      mesh.position.set(...position);
      if (rotation) mesh.rotation.set(...rotation);
      trophy.add(mesh);
    }
    trophy.position.y = -0.3;
    trophy.scale.setScalar(0);
    scene.add(trophy);
    for (let i = 0; i < 26; i++) {
      const a = Math.random() * Math.PI * 2;
      const power = 1.5 + Math.random() * 2.5;
      const piece = add(i, { x: 0, y: 0.4, z: -1 });
      piece.mesh.scale.setScalar(0.45);
      piece.v = { x: Math.cos(a) * power, y: Math.sin(a) * power + 2, z: (Math.random() - 0.5) * 2 };
    }
  }

  const butterflies: Butterfly[] = [];
  if (opts.kind === "ambient") {
    const wing = wingGeometry();
    const body = new CylinderGeometry(0.035, 0.025, 0.55, 6);
    const bodyMaterial = new MeshStandardMaterial({ color: 0x2a1f3d, roughness: 0.8 });
    geometries.push(wing, body);
    materials.push(bodyMaterial);
    for (let i = 0; i < 6; i++) {
      const color = COLORS[(i * 2) % COLORS.length];
      const wingMaterial = new MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: 0.3,
        roughness: 0.5,
        side: DoubleSide,
      });
      materials.push(wingMaterial);
      const makeWing = (mirror: number) => {
        const pivot = new Group();
        const mesh = new Mesh(wing, wingMaterial);
        mesh.scale.x = mirror;
        mesh.userData.butterfly = i;
        pivot.add(mesh);
        return pivot;
      };
      const tilt = new Group();
      tilt.rotation.x = -0.55; // seen a little from above, like one landing on the screen
      const left = makeWing(-1);
      const right = makeWing(1);
      tilt.add(left, right, new Mesh(body, bodyMaterial));
      const root = new Group();
      root.add(tilt);
      root.scale.setScalar(0.75);
      scene.add(root);
      const side = i % 2 === 0 ? -1 : 1;
      butterflies.push({
        root,
        tilt,
        left,
        right,
        pos: new Vector2(side * (INNER + 1 + Math.random() * 3), -4 + Math.random() * 8),
        vel: new Vector2(),
        target: new Vector2(),
        side,
        phase: Math.random() * 10,
        startled: 0,
      });
    }
  }

  // Visible half-size of the scene at depth 0; updated on resize.
  const view = { w: 6, h: 5.6 };
  const spanAt = (z: number) => Math.max(3, view.w * ((camera.position.z - z) / camera.position.z) - INNER - 0.4);
  const pickTarget = (b: Butterfly) => {
    // Wide screens: the open space beside the text. Phones: the edges, crossing over now and then.
    if (view.w < INNER + 2 && Math.random() < 0.3) b.side = -b.side;
    const inner = Math.min(INNER + 0.6, view.w * 0.5);
    const outer = Math.max(inner + 0.4, view.w - 0.5);
    b.target.set(b.side * (inner + Math.random() * (outer - inner)), (Math.random() * 2 - 1) * (view.h - 0.8));
  };
  butterflies.forEach(pickTarget);

  const raycaster = new Raycaster();
  const pointer = { x: 0, y: 0 };
  const onPointer = (e: PointerEvent) => {
    pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
    pointer.y = (e.clientY / window.innerHeight) * 2 - 1;
    if (e.type !== "pointerdown" || !butterflies.length) return;
    // Taps meant for the page (buttons, links, fields) never catch a butterfly.
    if ((e.target as Element | null)?.closest?.("a,button,input,select,textarea,summary,label,[role=button]")) return;
    raycaster.setFromCamera(new Vector2(pointer.x, -pointer.y), camera);
    const hit = raycaster.intersectObjects(
      butterflies.map((b) => b.root),
      true,
    )[0];
    const index = hit?.object.userData.butterfly;
    if (typeof index !== "number") return;
    const b = butterflies[index];
    b.startled = 1.2;
    b.side = -b.side; // off to the other side of the screen
    pickTarget(b);
    b.vel.set(b.target.x - b.pos.x, b.target.y - b.pos.y).setLength(6);
    play("flutter");
  };
  window.addEventListener("pointermove", onPointer, { passive: true });
  window.addEventListener("pointerdown", onPointer, { passive: true });

  const resize = () => {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    view.h = camera.position.z * Math.tan((camera.fov * Math.PI) / 360);
    view.w = view.h * camera.aspect;
    // Phones have little room beside the text: just a few butterflies there.
    butterflies.forEach((b, i) => (b.root.visible = view.w > INNER + 2 || i < 3));
  };
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();

  const started = performance.now();
  let last = 0;
  let frame = 0;
  const tick = (now: number) => {
    frame = requestAnimationFrame(tick);
    if (document.hidden || now - last < FRAME_MS) return;
    const dt = Math.min((now - (last || now)) / 1000, 0.1);
    last = now;
    const age = now - started;

    if (opts.kind === "ambient") {
      const grow = opts.intro ? easeOutBack(Math.min(age / 1400, 1)) : 1;
      for (const p of pieces) {
        p.home.y += p.speed * dt;
        if (p.home.y > 11) p.home.y = -11;
        const x = Math.sign(p.home.x) * (INNER + Math.abs(p.home.x) * spanAt(p.home.z));
        p.mesh.position.set(x * grow, (p.home.y + window.scrollY * 0.004) * grow, p.home.z);
        p.mesh.rotation.x += p.spin.x * dt;
        p.mesh.rotation.y += p.spin.y * dt;
      }
      for (const b of butterflies) {
        if (!b.root.visible) continue;
        b.startled = Math.max(0, b.startled - dt);
        const toTarget = new Vector2(b.target.x - b.pos.x, b.target.y - b.pos.y);
        if (toTarget.length() < 0.4) pickTarget(b);
        // Steer gently towards the target, with a little wobble, and keep a lazy pace.
        b.vel.add(toTarget.setLength(2.2 * dt));
        b.vel.x += Math.sin(age / 400 + b.phase) * 0.6 * dt;
        const max = b.startled > 0 ? 6 : 1.1;
        if (b.vel.length() > max) b.vel.setLength(Math.max(max, b.vel.length() - 8 * dt));
        b.pos.addScaledVector(b.vel, dt);
        const flapSpeed = b.startled > 0 ? 0.045 : 0.018;
        const flap = 0.25 + (Math.sin(age * flapSpeed + b.phase) + 1) * 0.55;
        b.right.rotation.y = -flap;
        b.left.rotation.y = flap;
        b.root.position.set(b.pos.x, b.pos.y + Math.sin(age / 300 + b.phase) * 0.15, 1);
        // Face where it's going (the body points up along y).
        const heading = Math.atan2(b.vel.y, b.vel.x) - Math.PI / 2;
        let turn = heading - b.root.rotation.z;
        turn = Math.atan2(Math.sin(turn), Math.cos(turn));
        b.root.rotation.z += turn * Math.min(1, 4 * dt);
      }
      camera.position.x += (pointer.x * 1.4 - camera.position.x) * 0.05;
      camera.position.y += (-pointer.y * 1.0 - camera.position.y) * 0.05;
      camera.lookAt(0, 0, 0);
    } else if (trophy) {
      trophy.scale.setScalar(easeOutBack(Math.min(age / 900, 1)));
      trophy.rotation.y += dt * (age < 900 ? 6 : 1.2);
      for (const p of pieces) {
        p.v!.y -= 2.2 * dt;
        p.mesh.position.x += p.v!.x * dt;
        p.mesh.position.y += p.v!.y * dt;
        p.mesh.position.z += p.v!.z * dt;
        p.mesh.rotation.x += p.spin.x * dt * 6;
        p.mesh.rotation.y += p.spin.y * dt * 6;
      }
      if (age > TROPHY_MS) cancelAnimationFrame(frame);
    }
    renderer.render(scene, camera);
  };
  frame = requestAnimationFrame(tick);

  return () => {
    cancelAnimationFrame(frame);
    observer.disconnect();
    window.removeEventListener("pointermove", onPointer);
    window.removeEventListener("pointerdown", onPointer);
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    renderer.dispose();
  };
}
