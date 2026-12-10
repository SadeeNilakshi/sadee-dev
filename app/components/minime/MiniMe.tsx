"use client";

import { useEffect, useRef, useState } from "react";

const MODEL = "/models/sadeesha-mini-me/sadeesha-mini-me.glb";
const POSTER = "/models/sadeesha-mini-me/poster.webp";

type Say = "hi" | "bye" | null;

/**
 * Sadeesha's Mini-Me: a small 3D figure of her graduation-day self (her own Meshy
 * model, recoloured from her reference picture), standing above the About facts.
 *
 * Kept deliberately simple:
 *  - idle: a gentle sway, slow breathing and a soft head tilt that leans toward the
 *    mouse (the model has no skeleton, so the head moves in the vertex shader, faded
 *    in above the neck — no mesh is cut or re-shaped);
 *  - "Hi!": a nod and a bubble when About comes into view (or when she is clicked);
 *  - "Bye!": a nod and a bubble as About scrolls away.
 *
 * Cost: three.js and the model load only when About is near. It renders at most 30
 * frames a second, stops when off screen, when the tab is hidden, and after 25 s with
 * nothing happening (any scroll or pointer movement wakes her). Under reduced motion,
 * without WebGL, before loading or if anything fails, the still picture of the same
 * model is shown instead.
 */
export default function MiniMe({ className = "" }: { className?: string }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasHost = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false); // first 3D frame drawn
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

    // load only as About approaches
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
      const camera = new THREE.PerspectiveCamera(20, 1, 0.1, 20);
      camera.position.set(0, 0.02, 6.1);
      camera.lookAt(0, 0.02, 0);

      // Soft, even studio light: her colours are painted into the texture like an
      // illustration, and an even light keeps the scan's small facial dents from
      // shading as smudges. Her emerald comes in as a rim from behind.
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

      const gltf = await new GLTFLoader().loadAsync(MODEL);
      if (disposed) {
        renderer.dispose();
        return;
      }
      const figure = gltf.scene;
      const pivot = new THREE.Group(); // sway / breathing / lean
      pivot.add(figure);
      scene.add(pivot);

      // head motion in the vertex shader: rotate about the neck, faded in above it
      const NECK = new THREE.Vector3(0, 0.42, -0.02);
      const head = { value: new THREE.Matrix3() };
      figure.traverse((o) => {
        const mesh = o as import("three").Mesh;
        if (!mesh.isMesh) return;
        const mat = mesh.material as import("three").MeshStandardMaterial;
        mat.onBeforeCompile = (shader) => {
          shader.uniforms.uHead = head;
          shader.uniforms.uNeck = { value: NECK };
          shader.vertexShader = shader.vertexShader
            .replace(
              "#include <common>",
              "#include <common>\nuniform mat3 uHead;\nuniform vec3 uNeck;\nfloat sxHeadW(vec3 p){return smoothstep(uNeck.y-0.03,uNeck.y+0.09,p.y);}"
            )
            .replace(
              "#include <beginnormal_vertex>",
              "#include <beginnormal_vertex>\nobjectNormal=normalize(mix(objectNormal,uHead*objectNormal,sxHeadW(position)));"
            )
            .replace(
              "#include <begin_vertex>",
              "#include <begin_vertex>\ntransformed=mix(transformed,uNeck+uHead*(transformed-uNeck),sxHeadW(position));"
            );
        };
        mat.needsUpdate = true;
      });

      // fit the stage
      const fit = () => {
        const w = host!.clientWidth;
        const h = host!.clientHeight;
        if (!w || !h) return;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        // keep her whole figure in frame whatever the box's shape
        const need = 2.15; // model height + a little room
        const vfov = (camera.fov * Math.PI) / 180;
        const byH = need / 2 / Math.tan(vfov / 2);
        const byW = (need * 0.5) / 2 / Math.tan(vfov / 2) / camera.aspect;
        camera.position.z = Math.max(byH, byW);
        camera.updateProjectionMatrix();
        wake();
      };

      /* ---------- motion ---------- */
      const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
      let nod: { start: number; kind: Say } | null = null;
      let lastActivity = performance.now();
      let onScreen = true;
      let frame = 0;
      let lastDraw = 0;
      let readyOnce = false;
      const rot = new THREE.Euler();
      const quat = new THREE.Quaternion();
      const m4 = new THREE.Matrix4();

      const greet = (kind: Exclude<Say, null>) => {
        nod = { start: performance.now(), kind };
        setSay(kind);
        lastActivity = performance.now();
        wake();
      };

      function tick(now: number) {
        frame = 0;
        if (!onScreen || document.hidden) return;
        if (now - lastActivity > 25000 && !nod) return; // rest until something happens
        frame = requestAnimationFrame(tick);
        if (now - lastDraw < 32) return; // ~30 fps is plenty for gentle motion
        lastDraw = now;
        const t = now / 1000;

        // idle
        pointer.x += (pointer.tx - pointer.x) * 0.06;
        pointer.y += (pointer.ty - pointer.y) * 0.06;
        pivot.rotation.y = Math.sin(t * 0.45) * 0.07 + pointer.x * 0.1;
        pivot.position.y = Math.sin(t * 1.1) * 0.006;
        const breathe = 1 + Math.sin(t * 1.55) * 0.0045;
        pivot.scale.set(1 + (breathe - 1) * 0.6, breathe, 1 + (breathe - 1) * 0.6);

        let pitch = Math.sin(t * 0.33) * 0.02 - pointer.y * 0.06;
        let roll = Math.sin(t * 0.27 + 1) * 0.035;
        const yaw = pointer.x * 0.14;
        let lean = 0;

        // hello / goodbye: a lean and two nods (hello), one slower nod (bye)
        if (nod) {
          const e = (now - nod.start) / 1000;
          const dur = nod.kind === "hi" ? 1.6 : 1.3;
          if (e >= dur) nod = null;
          else {
            const env = Math.sin(Math.min(1, e / dur) * Math.PI);
            const beats = nod.kind === "hi" ? 2 : 1;
            pitch += Math.abs(Math.sin((e / dur) * Math.PI * beats)) * 0.2;
            roll += (nod.kind === "hi" ? 0.07 : -0.05) * env;
            lean = 0.05 * env;
          }
        }
        pivot.rotation.x = lean;
        rot.set(pitch, yaw, roll, "YXZ");
        quat.setFromEuler(rot);
        m4.makeRotationFromQuaternion(quat);
        head.value.setFromMatrix4(m4);

        renderer.render(scene, camera);
        if (!readyOnce) {
          readyOnce = true;
          setReady(true);
        }
      }

      function wake() {
        lastActivity = performance.now();
        if (!frame && onScreen && !document.hidden) frame = requestAnimationFrame(tick);
      }

      /* ---------- when to say hello / goodbye ---------- */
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
        pointer.tx = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / (window.innerWidth / 2)));
        pointer.ty = Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height * 0.25)) / (window.innerHeight / 2)));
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
          const mat = mesh.material as import("three").MeshStandardMaterial;
          mat.map?.dispose();
          mat.dispose();
        });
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

  // the bubble fades after a moment
  useEffect(() => {
    if (!say) return;
    const t = setTimeout(() => setSay(null), 2100);
    return () => clearTimeout(t);
  }, [say]);

  return (
    <div ref={wrapRef} className={`sx-minime ${className}`} aria-hidden data-ready={ready ? "" : undefined}>
      <span className="sx-minime-floor" />
      {/* the same figure as a still picture: first paint, reduced motion, no WebGL */}
      {/* eslint-disable-next-line @next/next/no-img-element -- small local still, swapped for the 3D view */}
      <img className="sx-minime-poster" src={POSTER} alt="" loading="lazy" decoding="async" />
      <div ref={canvasHost} className="sx-minime-canvas" />
      <span className={`sx-minime-say${say ? " is-on" : ""}`}>{say === "bye" ? "Bye!" : "Hi!"}</span>
    </div>
  );
}
