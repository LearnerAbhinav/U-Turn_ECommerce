"use client";

import { useEffect, useRef, useState } from "react";
import { PantryPack } from "@/components/visual/PantryPack";

/**
 * Homepage hero still life: chakki stone with an atta pouch, a mustard-oil
 * bottle and a ghee jar, lit by one warm key light from the top-left.
 *
 * - The SVG still life renders first (works with no JS / no WebGL).
 * - Three.js is loaded lazily after the page is interactive, then the
 *   WebGL canvas fades in over the SVG.
 * - Renders only while visible, caps pixel ratio at 2, and shows a single
 *   still frame for prefers-reduced-motion.
 */
export function HeroScene() {
  const mountRef = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    let disposed = false;
    let cleanup: (() => void) | undefined;

    const start = async () => {
      const THREE = await import("three");
      if (disposed || !mount) return;

      const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      let renderer: InstanceType<typeof THREE.WebGLRenderer>;
      try {
        renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
      } catch {
        return; // No WebGL: keep the SVG still life.
      }
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.05;
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.domElement.setAttribute("aria-hidden", "true");
      renderer.domElement.className = "h-full w-full";
      mount.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
      const camBase = new THREE.Vector3(0, 3.1, 10.5);
      camera.position.copy(camBase);
      const lookAt = new THREE.Vector3(0, 1.25, 0);

      // Lighting: warm key from top-left, cool rim from behind, soft sky/ground fill.
      scene.add(new THREE.HemisphereLight(0xfff4dc, 0x1f3d2b, 0.9));
      const key = new THREE.DirectionalLight(0xffe3b0, 2.6);
      key.position.set(-5, 8, 6);
      key.castShadow = true;
      key.shadow.mapSize.set(1024, 1024);
      key.shadow.camera.left = -5;
      key.shadow.camera.right = 5;
      key.shadow.camera.top = 5;
      key.shadow.camera.bottom = -5;
      key.shadow.radius = 6;
      key.shadow.bias = -0.0008;
      scene.add(key);
      const rim = new THREE.DirectionalLight(0xbfd8c8, 1.2);
      rim.position.set(5, 4, -5);
      scene.add(rim);

      const fontHeading =
        getComputedStyle(document.documentElement).getPropertyValue("--font-fraunces").trim() || "Georgia";
      const fontSans =
        getComputedStyle(document.documentElement).getPropertyValue("--font-inter").trim() || "sans-serif";

      const labelTexture = (name: string, w = 512, h = 300) => {
        const c = document.createElement("canvas");
        c.width = w;
        c.height = h;
        const ctx = c.getContext("2d")!;
        ctx.fillStyle = "#FFFDF8";
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = "#665748";
        ctx.textAlign = "center";
        ctx.font = `500 30px ${fontSans}`;
        ctx.fillText("U-Turn4Nature", w / 2, h * 0.28);
        ctx.fillStyle = "#1F3D2B";
        ctx.font = `600 64px ${fontHeading}`;
        ctx.fillText(name, w / 2, h * 0.68);
        const t = new THREE.CanvasTexture(c);
        t.colorSpace = THREE.SRGBColorSpace;
        t.anisotropy = 4;
        return t;
      };

      const stoneTexture = () => {
        const c = document.createElement("canvas");
        c.width = c.height = 512;
        const ctx = c.getContext("2d")!;
        ctx.fillStyle = "#8C8377";
        ctx.fillRect(0, 0, 512, 512);
        for (let i = 0; i < 2600; i++) {
          const v = 110 + Math.random() * 60;
          ctx.fillStyle = `rgba(${v},${v - 8},${v - 18},0.35)`;
          ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
        }
        ctx.strokeStyle = "rgba(60,54,46,0.35)";
        for (let r = 60; r < 250; r += 26) {
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(256, 256, r, 0, Math.PI * 2);
          ctx.stroke();
        }
        const t = new THREE.CanvasTexture(c);
        t.colorSpace = THREE.SRGBColorSpace;
        return t;
      };

      const disposables: { dispose: () => void }[] = [];
      const track = <T extends { dispose: () => void }>(o: T) => {
        disposables.push(o);
        return o;
      };

      const world = new THREE.Group();
      scene.add(world);

      // Chakki stone (two stacked millstones).
      const stoneMat = track(new THREE.MeshStandardMaterial({ map: track(stoneTexture()), roughness: 0.95 }));
      const baseMat = track(new THREE.MeshStandardMaterial({ color: 0x6e665c, roughness: 1 }));
      const base = new THREE.Mesh(track(new THREE.CylinderGeometry(3.35, 3.45, 0.35, 64)), baseMat);
      base.position.y = -0.2;
      base.receiveShadow = true;
      const top = new THREE.Mesh(track(new THREE.CylinderGeometry(3.2, 3.3, 0.32, 64)), [baseMat, stoneMat, baseMat]);
      top.position.y = 0.13;
      top.receiveShadow = true;
      const eye = new THREE.Mesh(track(new THREE.CylinderGeometry(0.3, 0.3, 0.34, 24)), track(new THREE.MeshStandardMaterial({ color: 0x4a443c, roughness: 1 })));
      eye.position.set(0, 0.14, 0);
      world.add(base, top, eye);
      const surface = 0.3;

      // Atta pouch: tapered kraft box with a folded top band and label.
      const pouchGeo = track(new THREE.BoxGeometry(1.5, 2.1, 0.6, 6, 12, 2));
      const pos = pouchGeo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const y = pos.getY(i);
        const t = (y + 1.05) / 2.1;
        pos.setX(i, pos.getX(i) * (1.06 - 0.12 * t));
        pos.setZ(i, pos.getZ(i) * (1.15 - 0.55 * t));
      }
      pouchGeo.computeVertexNormals();
      const kraft = track(new THREE.MeshStandardMaterial({ color: 0xc9a06a, roughness: 0.85 }));
      const pouch = new THREE.Group();
      const pouchBody = new THREE.Mesh(pouchGeo, kraft);
      pouchBody.castShadow = true;
      const band = new THREE.Mesh(track(new THREE.BoxGeometry(1.36, 0.22, 0.32)), track(new THREE.MeshStandardMaterial({ color: 0x9c7442, roughness: 0.8 })));
      band.position.y = 0.98;
      const pouchLabel = new THREE.Mesh(track(new THREE.PlaneGeometry(1.05, 0.62)), track(new THREE.MeshStandardMaterial({ map: track(labelTexture("Chakki Atta")), roughness: 0.6 })));
      pouchLabel.position.set(0, 0.05, 0.37);
      pouch.add(pouchBody, band, pouchLabel);
      pouch.position.set(-1.65, surface + 1.05, 0.3);
      pouch.rotation.y = 0.32;

      // Mustard-oil bottle: lathe-turned glass with amber oil, forest cap.
      const profile = [
        [0, 0], [0.55, 0], [0.62, 0.08], [0.62, 1.7], [0.5, 2.05], [0.2, 2.35], [0.19, 2.6], [0, 2.6],
      ].map(([x, y]) => new THREE.Vector2(x, y));
      const glass = track(new THREE.MeshPhysicalMaterial({
        color: 0xc98a1e, roughness: 0.12, metalness: 0, transmission: 0.55, thickness: 0.9, ior: 1.47, clearcoat: 1, clearcoatRoughness: 0.08, transparent: true,
      }));
      const bottle = new THREE.Group();
      const bottleBody = new THREE.Mesh(track(new THREE.LatheGeometry(profile, 48)), glass);
      bottleBody.castShadow = true;
      const cap = new THREE.Mesh(track(new THREE.CylinderGeometry(0.22, 0.22, 0.32, 32)), track(new THREE.MeshStandardMaterial({ color: 0x1f3d2b, roughness: 0.5 })));
      cap.position.y = 2.72;
      cap.castShadow = true;
      const bLabel = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.625, 0.625, 0.72, 48, 1, true, -Math.PI * 0.42, Math.PI * 0.84)),
        track(new THREE.MeshStandardMaterial({ map: track(labelTexture("Mustard Oil")), roughness: 0.6 })),
      );
      bLabel.position.y = 0.85;
      bottle.add(bottleBody, cap, bLabel);
      bottle.position.set(0.15, surface, -0.35);
      bottle.rotation.y = -0.15;

      // Ghee jar: wide golden jar with forest lid.
      const jar = new THREE.Group();
      const jarBody = new THREE.Mesh(track(new THREE.CylinderGeometry(0.78, 0.74, 1.25, 48)), track(new THREE.MeshPhysicalMaterial({ color: 0xe7b84a, roughness: 0.35, clearcoat: 0.6 })));
      jarBody.castShadow = true;
      jarBody.position.y = 0.625;
      const lid = new THREE.Mesh(track(new THREE.CylinderGeometry(0.74, 0.74, 0.3, 48)), track(new THREE.MeshStandardMaterial({ color: 0x1f3d2b, roughness: 0.45 })));
      lid.position.y = 1.4;
      lid.castShadow = true;
      const jLabel = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.785, 0.765, 0.62, 48, 1, true, -Math.PI * 0.38, Math.PI * 0.76)),
        track(new THREE.MeshStandardMaterial({ map: track(labelTexture("A2 Ghee")), roughness: 0.6 })),
      );
      jLabel.position.y = 0.62;
      jar.add(jarBody, lid, jLabel);
      jar.position.set(1.85, surface, 0.55);
      jar.rotation.y = -0.4;

      // A few loose dal grains on the stone.
      const grainGeo = track(new THREE.SphereGeometry(0.06, 10, 8));
      const grainMat = track(new THREE.MeshStandardMaterial({ color: 0xd9a21b, roughness: 0.7 }));
      const grains = new THREE.InstancedMesh(grainGeo, grainMat, 28);
      const m = new THREE.Matrix4();
      for (let i = 0; i < 28; i++) {
        const a = Math.random() * Math.PI * 2;
        const r = 2.1 + Math.random() * 0.9;
        m.makeScale(1, 0.55, 0.8);
        m.setPosition(Math.cos(a) * r, surface + 0.03, Math.sin(a) * r * 0.8 + 0.4);
        grains.setMatrixAt(i, m);
      }
      grains.castShadow = true;

      world.add(pouch, bottle, jar, grains);
      world.position.y = -0.2;

      const pointer = { x: 0, y: 0 };
      const onPointer = (e: PointerEvent) => {
        const r = mount.getBoundingClientRect();
        pointer.x = ((e.clientX - r.left) / r.width - 0.5) * 2;
        pointer.y = ((e.clientY - r.top) / r.height - 0.5) * 2;
      };
      if (!reduceMotion) window.addEventListener("pointermove", onPointer, { passive: true });

      const resize = () => {
        const w = mount.clientWidth;
        const h = mount.clientHeight;
        if (!w || !h) return;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
      };
      const ro = new ResizeObserver(resize);
      ro.observe(mount);
      resize();

      const clock = new THREE.Clock();
      const render = () => {
        const t = clock.getElapsedTime();
        if (!reduceMotion) {
          camera.position.x += (camBase.x + pointer.x * 0.7 - camera.position.x) * 0.05;
          camera.position.y += (camBase.y - pointer.y * 0.35 - camera.position.y) * 0.05;
          world.rotation.y = Math.sin(t * 0.25) * 0.1;
          pouch.position.y = surface + 1.05 + Math.sin(t * 1.1) * 0.025;
          bottle.position.y = surface + Math.sin(t * 1.1 + 1.2) * 0.02;
          jar.position.y = surface + Math.sin(t * 1.1 + 2.4) * 0.02;
        }
        camera.lookAt(lookAt);
        renderer.render(scene, camera);
      };

      let raf = 0;
      let visible = true;
      const loop = () => {
        render();
        if (visible && !document.hidden) raf = requestAnimationFrame(loop);
      };
      const io = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        cancelAnimationFrame(raf);
        if (visible && !reduceMotion) raf = requestAnimationFrame(loop);
      });
      io.observe(mount);
      const onVis = () => {
        cancelAnimationFrame(raf);
        if (!document.hidden && visible && !reduceMotion) raf = requestAnimationFrame(loop);
      };
      document.addEventListener("visibilitychange", onVis);

      render();
      if (!reduceMotion) raf = requestAnimationFrame(loop);
      setReady(true);

      cleanup = () => {
        cancelAnimationFrame(raf);
        io.disconnect();
        ro.disconnect();
        window.removeEventListener("pointermove", onPointer);
        document.removeEventListener("visibilitychange", onVis);
        grains.dispose();
        disposables.forEach((d) => d.dispose());
        renderer.dispose();
        renderer.domElement.remove();
      };
    };

    // Load after first paint so the hero text and buttons are interactive first.
    const hasIdle = typeof window.requestIdleCallback === "function";
    const idle = hasIdle
      ? window.requestIdleCallback(() => void start(), { timeout: 1500 })
      : globalThis.setTimeout(() => void start(), 300);

    return () => {
      disposed = true;
      if (hasIdle) window.cancelIdleCallback(idle as number);
      else globalThis.clearTimeout(idle);
      cleanup?.();
    };
  }, []);

  return (
    <div
      className="relative aspect-[5/4] w-full"
      role="img"
      aria-label="U-Turn4Nature chakki atta, mustard oil and A2 ghee on a chakki stone"
    >
      {/* SVG still life: shown until WebGL is ready, and kept if it never loads. */}
      <div
        className={`absolute inset-0 transition-opacity duration-700 ${ready ? "opacity-0" : "opacity-100"}`}
        aria-hidden="true"
      >
        <div className="absolute inset-x-[6%] bottom-[8%] h-[22%] rounded-[50%] bg-[#6E665C]" />
        <div className="absolute inset-x-[6%] bottom-[13%] h-[22%] rounded-[50%] bg-[#8C8377]" />
        <PantryPack kind="pouch" label="Chakki Atta" className="absolute bottom-[22%] left-[12%] w-[28%]" shadow={false} />
        <PantryPack kind="bottle" label="Mustard Oil" className="absolute bottom-[25%] left-[37%] w-[30%]" shadow={false} />
        <PantryPack kind="jar" label="A2 Ghee" className="absolute bottom-[19%] right-[10%] w-[26%]" shadow={false} />
      </div>
      <div
        ref={mountRef}
        className={`absolute inset-0 transition-opacity duration-700 ${ready ? "opacity-100" : "opacity-0"}`}
      />
    </div>
  );
}
