import { useEffect, useRef } from "react";
import * as THREE from "three";

const ROAD_LENGTH = 238;
const HAZE = 0xb8b1aa;
const ASPHALT = 0x1d1a18;
const PAINT = 0xf5efe7;
const MARK = 0xff9a57;

const HOLES = [
  { x: -1.3, z: -28, radius: 0.7 },
  { x: 1.6, z: -43, radius: 0.55 },
  { x: 0.2, z: -59, radius: 0.95 },
  { x: -2.1, z: -76, radius: 0.62 },
  { x: 1.3, z: -89, radius: 0.75 },
  { x: -0.3, z: -108, radius: 1.1 },
  { x: 2, z: -121, radius: 0.6 },
  { x: -1.6, z: -137, radius: 0.85 },
  { x: 0.5, z: -151, radius: 0.72 },
  { x: -0.8, z: -169, radius: 0.6 },
  { x: 1.7, z: -181, radius: 0.9 },
];

function makeTicketTexture(code: string, status: string, repaired = false): THREE.CanvasTexture | null {
  const canvas = document.createElement("canvas");
  canvas.width = 320;
  canvas.height = 112;
  const context = canvas.getContext("2d");
  if (!context) return null;

  context.fillStyle = repaired ? "#f5efe7" : "#ff9a57";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = "#1d1a18";
  context.font = "700 39px Arial";
  context.fillText(code, 16, 48);
  context.font = "600 24px Arial";
  context.fillText(status, 16, 86);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function RoadScene() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const hudRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let renderer: THREE.WebGLRenderer;
    try {
      const context = canvas.getContext("webgl2", {
        alpha: false,
        antialias: true,
        powerPreference: "low-power",
      });
      if (!context) {
        canvas.dataset.scene = "fallback";
        console.warn("FIXTRACK 3D scene is unavailable; using the static road fallback.");
        return;
      }
      renderer = new THREE.WebGLRenderer({
        canvas,
        context,
        antialias: true,
        powerPreference: "low-power",
      });
    } catch (error) {
      canvas.dataset.scene = "fallback";
      console.warn("FIXTRACK 3D scene is unavailable; using the static road fallback.", error);
      return;
    }

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(HAZE);
    scene.fog = new THREE.Fog(HAZE, 32, 172);

    const camera = new THREE.PerspectiveCamera(58, 1, 0.1, 280);
    const hemi = new THREE.HemisphereLight(0xe6ecef, 0x51483e, 1.35);
    scene.add(hemi);
    const sun = new THREE.DirectionalLight(0xfff0dc, 1.25);
    sun.position.set(-14, 22, 18);
    scene.add(sun);

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, window.innerWidth < 720 ? 1.25 : 1.6));
    renderer.setClearColor(HAZE, 1);
    canvas.dataset.scene = "ready";

    const road = new THREE.Mesh(
      new THREE.PlaneGeometry(8, ROAD_LENGTH, 24, 360).rotateX(-Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: ASPHALT, roughness: 0.96, metalness: 0 }),
    );
    road.position.set(0, -0.04, -ROAD_LENGTH / 2 + 8);
    scene.add(road);

    const lineMaterial = new THREE.MeshStandardMaterial({ color: PAINT, roughness: 0.9 });
    const centerLine = new THREE.BoxGeometry(0.13, 0.025, 2.4);
    for (let z = 5; z > -ROAD_LENGTH + 6; z -= 7) {
      const marker = new THREE.Mesh(centerLine, lineMaterial);
      marker.position.set(0, -0.005, z);
      scene.add(marker);
    }
    const edgeLine = new THREE.BoxGeometry(0.09, 0.025, ROAD_LENGTH);
    for (const x of [-3.45, 3.45]) {
      const marker = new THREE.Mesh(edgeLine, lineMaterial);
      marker.position.set(x, -0.005, -ROAD_LENGTH / 2 + 8);
      scene.add(marker);
    }

    const holeGeometry = new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2);
    const holeMaterial = new THREE.MeshStandardMaterial({ color: 0x080706, roughness: 1, side: THREE.DoubleSide });
    const holeInstances = new THREE.InstancedMesh(holeGeometry, holeMaterial, HOLES.length);
    const ringGeometry = new THREE.RingGeometry(1, 1.08, 32).rotateX(-Math.PI / 2);
    const ringMaterial = new THREE.MeshBasicMaterial({ color: MARK, side: THREE.DoubleSide });
    const ringInstances = new THREE.InstancedMesh(ringGeometry, ringMaterial, HOLES.length);
    const transform = new THREE.Object3D();

    HOLES.forEach((hole, index) => {
      transform.position.set(hole.x, -0.012, hole.z);
      transform.scale.set(hole.radius, 1, hole.radius * 1.35);
      transform.updateMatrix();
      holeInstances.setMatrixAt(index, transform.matrix);

      transform.position.y = 0.001;
      transform.scale.set(hole.radius * 1.2, 1, hole.radius * 1.62);
      transform.updateMatrix();
      ringInstances.setMatrixAt(index, transform.matrix);
    });
    scene.add(holeInstances, ringInstances);

    const coneGeometry = new THREE.ConeGeometry(0.16, 0.48, 9);
    const coneMaterial = new THREE.MeshStandardMaterial({
      color: MARK,
      roughness: 0.6,
      emissive: 0x2a1207,
    });
    for (const hole of HOLES.filter((item) => item.radius > 0.8)) {
      for (const side of [-1, 1]) {
        const cone = new THREE.Mesh(coneGeometry, coneMaterial);
        cone.position.set(hole.x + side * (hole.radius + 0.38), 0.22, hole.z + 1.2);
        scene.add(cone);
      }
    }

    const repair = new THREE.Mesh(
      new THREE.PlaneGeometry(7.7, 28).rotateX(-Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: 0x514d47, roughness: 0.86 }),
    );
    repair.position.set(0, -0.012, -211);
    scene.add(repair);
    const repairStripe = new THREE.Mesh(
      new THREE.BoxGeometry(7.5, 0.035, 0.32),
      new THREE.MeshStandardMaterial({ color: MARK, roughness: 0.75 }),
    );
    for (const z of [-224, -216, -208, -200]) {
      const stripe = repairStripe.clone();
      stripe.position.set(0, 0.012, z);
      scene.add(stripe);
    }

    const buildings = new THREE.InstancedMesh(
      new THREE.BoxGeometry(1, 1, 1),
      new THREE.MeshStandardMaterial({ roughness: 1 }),
      52,
    );
    const block = new THREE.Object3D();
    let seed = 23;
    const random = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let index = 0; index < 52; index += 1) {
      const height = 3 + random() * 10;
      const side = index % 2 === 0 ? -1 : 1;
      block.position.set(side * (14 + random() * 30), height / 2 - 0.05, 2 - random() * ROAD_LENGTH);
      block.scale.set(4 + random() * 9, height, 5 + random() * 8);
      block.updateMatrix();
      buildings.setMatrixAt(index, block.matrix);
      const shade = 0.28 + random() * 0.12;
      buildings.setColorAt(index, new THREE.Color(shade, shade * 0.98, shade * 0.94));
    }
    scene.add(buildings);

    for (let index = 0; index < 5; index += 1) {
      const z = -18 - index * 42;
      const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.045, 0.075, 5.4, 7),
        new THREE.MeshStandardMaterial({ color: 0x66625c, roughness: 0.8 }),
      );
      pole.position.set(-4.3, 2.7, z);
      scene.add(pole);
      const arm = new THREE.Mesh(
        new THREE.BoxGeometry(0.85, 0.07, 0.08),
        new THREE.MeshStandardMaterial({ color: 0x66625c, roughness: 0.8 }),
      );
      arm.position.set(-3.9, 5.3, z);
      scene.add(arm);
      const lamp = new THREE.Mesh(
        new THREE.BoxGeometry(0.45, 0.12, 0.28),
        new THREE.MeshStandardMaterial({ color: index === 2 ? 0x504b45 : 0xe9dfc9, roughness: 0.5 }),
      );
      lamp.position.set(-3.5, 5.2, z);
      scene.add(lamp);
    }

    const ticketTextures: THREE.Texture[] = [];
    HOLES.filter((_, index) => index % 2 === 0).forEach((hole, index) => {
      const repaired = index === 4;
      const texture = makeTicketTexture(
        `FT-${412 + index * 37}`,
        repaired ? "Selesai" : index === 0 ? "Dilaporkan" : "Ditinjau",
        repaired,
      );
      if (!texture) return;
      ticketTextures.push(texture);
      const label = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: texture, depthTest: true, sizeAttenuation: true }),
      );
      label.position.set(hole.x + 0.9, 1.65, hole.z);
      label.scale.set(1.65, 0.58, 1);
      scene.add(label);
    });

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frameId = 0;

    const render = () => {
      frameId = 0;
      if (document.visibilityState === "hidden") return;
      const scrollable = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const progress = reducedMotion.matches ? 0 : Math.min(1, Math.max(0, window.scrollY / scrollable));
      const cameraZ = 9 - progress * 204;
      const damaged = progress > 0.18 && progress < 0.84 ? 1 : 0;
      camera.position.set(Math.sin(progress * Math.PI * 2) * 0.75, 1.55 - damaged * 0.24, cameraZ);
      camera.lookAt(Math.sin(progress * Math.PI * 2 - 0.25) * 0.8, 0.9, cameraZ - 15);
      renderer.render(scene, camera);

      if (hudRef.current) {
        const meters = Math.round(progress * 1280);
        const station = hudRef.current.querySelector<HTMLElement>("[data-station]");
        const count = hudRef.current.querySelector<HTMLElement>("[data-hole-count]");
        const condition = hudRef.current.querySelector<HTMLElement>("[data-road-condition]");
        if (station) station.textContent = `${Math.floor(meters / 1000)}+${String(meters % 1000).padStart(3, "0")}`;
        if (count) count.textContent = String(HOLES.filter((hole) => hole.z > cameraZ).length).padStart(2, "0");
        if (condition) {
          condition.textContent =
            progress < 0.18 ? "Baik" : progress < 0.76 ? "Rusak berat" : progress < 0.92 ? "Diperbaiki" : "Selesai";
        }
      }
      if (progressRef.current) progressRef.current.style.transform = `scaleY(${progress})`;
    };

    const scheduleRender = () => {
      if (frameId === 0 && document.visibilityState === "visible") {
        frameId = window.requestAnimationFrame(render);
      }
    };
    const resize = () => {
      const width = window.innerWidth;
      const height = window.innerHeight;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, width < 720 ? 1.25 : 1.6));
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.fov = width < height ? 72 : 58;
      camera.updateProjectionMatrix();
      scheduleRender();
    };
    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") scheduleRender();
      else if (frameId !== 0) {
        window.cancelAnimationFrame(frameId);
        frameId = 0;
      }
    };

    window.addEventListener("resize", resize);
    window.addEventListener("scroll", scheduleRender, { passive: true });
    document.addEventListener("visibilitychange", onVisibilityChange);
    reducedMotion.addEventListener("change", scheduleRender);
    resize();

    return () => {
      window.removeEventListener("resize", resize);
      window.removeEventListener("scroll", scheduleRender);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      reducedMotion.removeEventListener("change", scheduleRender);
      if (frameId !== 0) window.cancelAnimationFrame(frameId);
      scene.traverse((object) => {
        if (object instanceof THREE.Mesh) {
          object.geometry.dispose();
          const materials = Array.isArray(object.material) ? object.material : [object.material];
          materials.forEach((material) => material.dispose());
        } else if (object instanceof THREE.Sprite) {
          object.material.dispose();
        }
      });
      ticketTextures.forEach((texture) => texture.dispose());
      renderer.dispose();
      canvas.dataset.scene = "disposed";
    };
  }, []);

  return (
    <>
      <div className="road-scene" aria-hidden="true">
        <div className="road-scene__fallback">
          <div className="road-scene__fallback-road" />
        </div>
        <canvas ref={canvasRef} className="road-scene__canvas" aria-hidden="true" />
      </div>
      <div className="road-hud" aria-hidden="true" ref={hudRef}>
        <span className="road-hud__tag">Visualisasi ilustratif</span>
        <div className="road-hud__metrics">
          <div><span>Posisi</span><b data-station>0+000</b></div>
          <div><span>Titik ilustrasi</span><b data-hole-count>00</b></div>
          <div><span>Kondisi jalan</span><b data-road-condition>Baik</b></div>
        </div>
      </div>
      <div className="road-progress" aria-hidden="true">
        <span ref={progressRef} />
      </div>
    </>
  );
}
