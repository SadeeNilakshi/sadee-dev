"use client";

import { useEffect, useRef, useState } from "react";

const MODEL = "/models/sadeesha-mini-me/sadeesha-mini-me.glb";
const POSTER = "/models/sadeesha-mini-me/poster.webp";

type Say = "hi" | "bye" | null;

/* Model landmarks (model units, y up; measured from the mesh's front profile):
   feet −0.95 · neck 0.40–0.47 · chin underside 0.48 · eyes ≈0.70 · cap brim 0.90 */
const FEET = -0.952;
const NECK_LOW = 0.4; // below: body
const NECK_HIGH = 0.47; // above: the whole head, rigid (chin included)
const NECK_PIVOT: [number, number, number] = [0, 0.445, -0.03]; // back of the neck

// Head limits (radians): small enough that the neck never folds
const MAX_PITCH = 0.075;
const MAX_YAW = 0.17;
const MAX_ROLL = 0.07;

/**
 * Sadeesha's Mini-Me: her graduation-day figure (her own Meshy model, recoloured from
 * her reference picture) on a small pedestal above the About facts.
 *
 * Simple, natural motion — no rig, no state machine:
 *  - idle: she shifts her weight slowly from her feet, breathes (chest), and every few
 *    seconds glances somewhere new; with a mouse she looks toward it;
 *  - "Hi!" when About comes into view (or when clicked): a small bow with a head tilt;
 *  - "Bye!" as About scrolls away: a softer bow and tilt the other way.
 * Everything eases toward its target (no sudden moves). The head turns about the back
 * of the neck in the vertex shader: only the neck flexes, the head from the chin up
 * stays rigid, and the angles are capped so the neck never folds.
 *
 * Cost: three.js and the model load only as About approaches; ≈30 fps at most; stops
 * off screen, in a hidden tab, and after 25 s with nothing happening. Reduced motion,
 * no WebGL or a failed load: the still picture of the same figure is shown.
 */
export default function MiniMe({ className = "" }: { className?: string }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasHost = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [say, setSay] = useState<Say>(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    const host = canvasHost.current;
    if (!wrap || !host) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    try {
      const c = document.createElement("canvas");
      if (!(c.getContext("webgl2") || c.getContext("webgl"))) return;
    } catch {
      return;
    }

    let disposed = false;
    let cleanup = () => {};
    const near = new IntersectionObserver(
      (entries) => {
        if (!entries[entries.length - 1].isIntersecting) return;
        near.disconnect();
        start().catch(() => {
          /* keep the still picture */
        });
      },
      { rootMargin: "500px 0px" }
    );
    near.observe(wrap);

    async function start() {
      const THREE = await import("three");
      const { GLTFLoader } = await import("three/examples/jsm/loaders/GLTFLoader.js");
      if (disposed) return;

      const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.setClearColor(0x000000, 0);
      host!.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(19, 1, 0.1, 30);
      const LOOK = new THREE.Vector3(0, -0.06, 0);

      // soft, even light (her colours live in the texture); her emerald as a rim
      scene.add(new THREE.AmbientLight(0xffffff, 1.15));
      scene.add(new THREE.HemisphereLight(0xffffff, 0xb3a69c, 0.75));
      const key = new THREE.DirectionalLight(0xfff4ea, 0.95);
      key.position.set(-1.2, 1.6, 3.4);
      scene.add(key);
      const fill = new THREE.DirectionalLight(0xffffff, 0.45);
      fill.position.set(1.8, 0.2, 2.6);
      scene.add(fill);
      const rim = new THREE.DirectionalLight(0x00e586, 1.25);
      rim.position.set(0.4, 1.4, -3);
      scene.add(rim);

      /* ---------- pedestal: two dark tiers, an emerald light round the top edge ---------- */
      const disposables: { dispose: () => void }[] = [];
      const keep = <T extends { dispose: () => void }>(x: T) => (disposables.push(x), x);
      const stand = new THREE.Group();
      // fixed (unlit) shading, so the rim light can't flood it: [side, top, bottom]
      const flat = (side: number, cap: number) => [
        keep(new THREE.MeshBasicMaterial({ color: side })),
        keep(new THREE.MeshBasicMaterial({ color: cap })),
        keep(new THREE.MeshBasicMaterial({ color: side })),
      ];
      const top = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.4, 0.43, 0.055, 72)), flat(0x15141c, 0x1f1e29));
      top.position.y = FEET - 0.0275;
      const base = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.48, 0.52, 0.06, 72)), flat(0x0d0c13, 0x17161f));
      base.position.y = FEET - 0.085;
      const ringMat = keep(new THREE.MeshBasicMaterial({ color: 0x00e586 }));
      const ring = new THREE.Mesh(keep(new THREE.TorusGeometry(0.401, 0.0065, 8, 120)), ringMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = FEET - 0.001;
      const inlay = new THREE.Mesh(
        keep(new THREE.RingGeometry(0.3, 0.304, 96)),
        keep(new THREE.MeshBasicMaterial({ color: 0x00e586, transparent: true, opacity: 0.35 }))
      );
      inlay.rotation.x = -Math.PI / 2;
      inlay.position.y = FEET + 0.0012;
      const ring2 = new THREE.Mesh(
        keep(new THREE.TorusGeometry(0.481, 0.004, 8, 120)),
        keep(new THREE.MeshBasicMaterial({ color: 0x569a7e }))
      );
      ring2.rotation.x = Math.PI / 2;
      ring2.position.y = FEET - 0.055;
      // a soft emerald glow on the floor, and a contact shadow under her feet
      const radial = (inner: string, outer: string) => {
        const cv = document.createElement("canvas");
        cv.width = cv.height = 128;
        const g = cv.getContext("2d")!;
        const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
        gr.addColorStop(0, inner);
        gr.addColorStop(1, outer);
        g.fillStyle = gr;
        g.fillRect(0, 0, 128, 128);
        const tex = keep(new THREE.CanvasTexture(cv));
        tex.colorSpace = THREE.SRGBColorSpace;
        return tex;
      };
      const glow = new THREE.Mesh(
        keep(new THREE.PlaneGeometry(1.7, 1.7)),
        keep(new THREE.MeshBasicMaterial({ map: radial("rgba(0,229,134,0.42)", "rgba(0,229,134,0)"), transparent: true, depthWrite: false }))
      );
      glow.rotation.x = -Math.PI / 2;
      glow.position.y = FEET - 0.118;
      const shadow = new THREE.Mesh(
        keep(new THREE.PlaneGeometry(0.62, 0.42)),
        keep(new THREE.MeshBasicMaterial({ map: radial("rgba(0,0,0,0.55)", "rgba(0,0,0,0)"), transparent: true, depthWrite: false }))
      );
      shadow.rotation.x = -Math.PI / 2;
      shadow.position.y = FEET + 0.002;
      stand.add(glow, base, ring2, top, ring, inlay, shadow);
      scene.add(stand);

      /* ---------- her ---------- */
      const gltf = await new GLTFLoader().loadAsync(MODEL);
      if (disposed) {
        renderer.dispose();
        return;
      }
      const figure = gltf.scene;
      // body motion turns about her feet (weight shift, bow), not her middle
      const body = new THREE.Group();
      body.position.y = FEET;
      figure.position.y = -FEET;
      body.add(figure);
      scene.add(body);

      const uHead = { value: new THREE.Matrix3() };
      const uBreath = { value: 0 };
      figure.traverse((o) => {
        const mesh = o as import("three").Mesh;
        if (!mesh.isMesh) return;
        const m = mesh.material as import("three").MeshStandardMaterial;
        m.onBeforeCompile = (shader) => {
          shader.uniforms.uHead = uHead;
          shader.uniforms.uBreath = uBreath;
          shader.uniforms.uPivot = { value: new THREE.Vector3(...NECK_PIVOT) };
          shader.vertexShader = shader.vertexShader
            .replace(
              "#include <common>",
              `#include <common>
uniform mat3 uHead; uniform vec3 uPivot; uniform float uBreath;
float sxHead(vec3 p){ return smoothstep(${NECK_LOW.toFixed(3)}, ${NECK_HIGH.toFixed(3)}, p.y); }
// the face: Meshy's surface is dented there, so it is shaded as a smooth rounded head
float sxFace(vec3 p){ return smoothstep(0.46, 0.52, p.y) * (1.0 - smoothstep(0.84, 0.9, p.y))
  * (1.0 - smoothstep(0.12, 0.19, abs(p.x))) * smoothstep(0.0, 0.08, p.z); }
float sxChest(vec3 p){ return smoothstep(-0.05, 0.18, p.y) * (1.0 - smoothstep(0.30, 0.42, p.y)); }`
            )
            .replace(
              "#include <beginnormal_vertex>",
              `#include <beginnormal_vertex>
vec3 sxRound = normalize((position - vec3(0.0, 0.66, -0.02)) / vec3(0.17, 0.24, 0.2));
objectNormal = normalize(mix(objectNormal, sxRound, 0.85 * sxFace(position)));
objectNormal = normalize(mix(objectNormal, uHead * objectNormal, sxHead(position)));`
            )
            .replace(
              "#include <begin_vertex>",
              `#include <begin_vertex>
float sxCh = sxChest(transformed);
transformed.xz *= 1.0 + uBreath * 0.012 * sxCh;
transformed.y += uBreath * 0.004 * smoothstep(0.05, 0.42, transformed.y);
transformed = mix(transformed, uPivot + uHead * (transformed - uPivot), sxHead(position));`
            );
        };
        m.needsUpdate = true;
      });

      const fit = () => {
        const w = host!.clientWidth;
        const h = host!.clientHeight;
        if (!w || !h) return;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        // whole figure + pedestal in frame, seen from a little above
        const needH = 2.2;
        const needW = 1.22;
        const vfov = (camera.fov * Math.PI) / 180;
        const dist = Math.max(needH / 2 / Math.tan(vfov / 2), needW / 2 / Math.tan(vfov / 2) / camera.aspect);
        camera.position.set(0, LOOK.y + dist * 0.09, dist);
        camera.lookAt(LOOK);
        camera.updateProjectionMatrix();
        wake();
      };

      /* ---------- motion: every value eases toward a target ---------- */
      const cur = { yaw: 0, pitch: 0, roll: 0, lean: 0, twist: 0, sway: 0 };
      const glance = { yaw: 0, pitch: 0, roll: 0, next: 0 };
      const pointer = { x: 0, y: 0, at: -1e9 };
      let gesture: { start: number; kind: Exclude<Say, null> } | null = null;
      let lastActivity = performance.now();
      let onScreen = true;
      let frame = 0;
      let last = 0;
      let lastDraw = 0;
      let readyOnce = false;
      const e3 = new THREE.Euler();
      const q = new THREE.Quaternion();
      const m4 = new THREE.Matrix4();
      const ease = (x: number) => 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(0, x)));
      const clamp = (v: number, m: number) => Math.max(-m, Math.min(m, v));

      const greet = (kind: Exclude<Say, null>) => {
        gesture = { start: performance.now(), kind };
        setSay(kind);
        wake();
      };

      function tick(now: number) {
        frame = 0;
        if (!onScreen || document.hidden) return;
        if (now - lastActivity > 25000 && !gesture) return; // rest until something happens
        frame = requestAnimationFrame(tick);
        if (now - lastDraw < 32) return; // ~30 fps
        const dt = Math.min(0.1, (now - (last || now)) / 1000);
        last = now;
        lastDraw = now;
        const t = now / 1000;

        // a new glance every few seconds (small, natural)
        if (now > glance.next) {
          glance.yaw = (Math.random() * 2 - 1) * 0.11;
          glance.pitch = Math.random() * 0.045 - 0.015;
          glance.roll = (Math.random() * 2 - 1) * 0.035;
          glance.next = now + 2600 + Math.random() * 2400;
        }
        const mouse = now - pointer.at < 3500;
        let yaw = mouse ? pointer.x * 0.16 : glance.yaw;
        let pitch = mouse ? -pointer.y * 0.06 : glance.pitch;
        let roll = glance.roll;

        // weight shift from the feet, a slow turn, breathing
        let lean = 0;
        let twist = Math.sin(t * 0.37) * 0.045 + yaw * 0.25;
        const sway = Math.sin(t * 0.52) * 0.012;
        uBreath.value = Math.sin(t * 1.45);

        // hello: a small bow with a tilt; goodbye: softer, tilt the other way
        if (gesture) {
          const p = (now - gesture.start) / 1000 / (gesture.kind === "hi" ? 2.1 : 1.7);
          if (p >= 1) gesture = null;
          else {
            const hi = gesture.kind === "hi";
            const bow = ease(p < 0.5 ? p / 0.5 : (1 - p) / 0.5);
            lean += (hi ? 0.075 : 0.05) * bow;
            pitch += (hi ? 0.06 : 0.045) * bow;
            roll += (hi ? 0.06 : -0.05) * bow;
            yaw *= 1 - bow * 0.7; // looks at the visitor
            twist *= 1 - bow * 0.6;
          }
        }

        const k = (rate: number) => 1 - Math.exp(-rate * dt);
        cur.yaw += (clamp(yaw, MAX_YAW) - cur.yaw) * k(5);
        cur.pitch += (clamp(pitch, MAX_PITCH) - cur.pitch) * k(5);
        cur.roll += (clamp(roll, MAX_ROLL) - cur.roll) * k(4);
        cur.lean += (lean - cur.lean) * k(6);
        cur.twist += (twist - cur.twist) * k(3);
        cur.sway += (sway - cur.sway) * k(3);

        body.rotation.set(cur.lean, cur.twist, cur.sway);
        e3.set(cur.pitch, cur.yaw, cur.roll, "YXZ");
        q.setFromEuler(e3);
        m4.makeRotationFromQuaternion(q);
        uHead.value.setFromMatrix4(m4);
        ringMat.color.setHSL(0.43, 1, 0.42 + Math.sin(t * 1.2) * 0.04); // the edge light breathes too

        renderer.render(scene, camera);
        if (!readyOnce) {
          readyOnce = true;
          setReady(true);
        }
      }

      function wake() {
        lastActivity = performance.now();
        if (!frame && onScreen && !document.hidden) {
          last = 0;
          frame = requestAnimationFrame(tick);
        }
      }

      /* ---------- hello / goodbye ---------- */
      let greetedAt = -Infinity;
      let present = false;
      const seen = new IntersectionObserver(
        (entries) => {
          const r = entries[entries.length - 1].intersectionRatio;
          onScreen = r > 0;
          if (onScreen) wake();
          const now = performance.now();
          if (!present && r >= 0.75) {
            present = true;
            if (now - greetedAt > 6000) {
              greetedAt = now;
              greet("hi");
            }
          } else if (present && r < 0.45 && r > 0) {
            present = false;
            greet("bye");
          } else if (r === 0) present = false;
        },
        { threshold: [0, 0.2, 0.45, 0.75, 1] }
      );
      seen.observe(wrap!);

      const onMove = (e: PointerEvent) => {
        if (e.pointerType !== "mouse") return;
        const r = wrap!.getBoundingClientRect();
        pointer.x = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / (window.innerWidth / 2)));
        pointer.y = Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height * 0.25)) / (window.innerHeight / 2)));
        pointer.at = performance.now();
        if (onScreen) wake();
      };
      const onScroll = () => onScreen && wake();
      const onClick = () => greet("hi");
      const onVis = () => !document.hidden && wake();
      window.addEventListener("pointermove", onMove, { passive: true });
      window.addEventListener("scroll", onScroll, { passive: true });
      wrap!.addEventListener("click", onClick);
      document.addEventListener("visibilitychange", onVis);
      const ro = new ResizeObserver(fit);
      ro.observe(host!);
      fit();

      cleanup = () => {
        cancelAnimationFrame(frame);
        seen.disconnect();
        ro.disconnect();
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("scroll", onScroll);
        wrap!.removeEventListener("click", onClick);
        document.removeEventListener("visibilitychange", onVis);
        figure.traverse((o) => {
          const mesh = o as import("three").Mesh;
          if (!mesh.isMesh) return;
          mesh.geometry.dispose();
          const m = mesh.material as import("three").MeshStandardMaterial;
          m.map?.dispose();
          m.dispose();
        });
        disposables.forEach((d) => d.dispose());
        renderer.dispose();
        renderer.domElement.remove();
      };
    }

    return () => {
      disposed = true;
      near.disconnect();
      cleanup();
    };
  }, []);

  useEffect(() => {
    if (!say) return;
    const t = setTimeout(() => setSay(null), 2300);
    return () => clearTimeout(t);
  }, [say]);

  return (
    <div ref={wrapRef} className={`sx-minime ${className}`} aria-hidden data-ready={ready ? "" : undefined}>
      {/* still picture of the same figure on a simple plate: first paint, reduced motion, no WebGL */}
      <span className="sx-minime-plate" />
      {/* eslint-disable-next-line @next/next/no-img-element -- small local still, swapped for the 3D view */}
      <img className="sx-minime-poster" src={POSTER} alt="" loading="lazy" decoding="async" />
      <div ref={canvasHost} className="sx-minime-canvas" />
      <span className={`sx-minime-say${say ? " is-on" : ""}`}>{say === "bye" ? "Bye!" : "Hi!"}</span>
    </div>
  );
}
