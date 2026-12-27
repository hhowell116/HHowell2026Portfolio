import { Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useReducedMotion } from "framer-motion";
import * as THREE from "three";

/* A small smart warehouse: robots carry stock from the racks to the packing line, and every pick
   and drop is reported to the ERP core above, which feeds the dashboard. */

const PURPLE = "#915EFF";
const CYAN = "#38bdf8";
const ORANGE = "#f6821f";
const GREEN = "#4ade80";
const CORE = new THREE.Vector3(0, 3.1, -0.6);
const PANEL = new THREE.Vector3(5.2, 3, -3.4);
const FADE = "linear-gradient(to bottom, transparent 0%, #000 26%, #000 88%, transparent 100%)";
const ROBOTS = 7;
const PICK_AT = 0.2;
const DROP_AT = 0.62;

const RACKS = [
  [-6.2, -3.2], [-3.4, -3.2],
  [-6.2, 0], [-3.4, 0],
  [-6.2, 3.2], [-3.4, 3.2],
];

// Two aisles between the racks, both ending at the packing line.
const lane = (z) =>
  new THREE.CatmullRomCurve3(
    [[-7.6, z - 0.38], [-4.8, z - 0.38], [-1, z - 0.38], [3.1, z * 0.7 - 0.38], [3.7, z * 0.7], [3.1, z * 0.7 + 0.38], [-1, z + 0.38], [-4.8, z + 0.38], [-7.6, z + 0.38], [-8.1, z]].map(
      ([x, y]) => new THREE.Vector3(x, 0, y)
    ).reverse(),
    true,
    "centripetal"
  );
const LANES = [lane(-1.6), lane(1.6)];

const Boxes = ({ items, children }) => {
  const ref = useRef();
  useLayoutEffect(() => {
    const m = new THREE.Object3D();
    const c = new THREE.Color();
    items.forEach(({ p, s, color }, i) => {
      m.position.set(...p);
      m.scale.set(...s);
      m.updateMatrix();
      ref.current.setMatrixAt(i, m.matrix);
      ref.current.setColorAt(i, c.set(color));
    });
    ref.current.instanceMatrix.needsUpdate = true;
    ref.current.instanceColor.needsUpdate = true;
  }, [items]);
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, items.length]}>
      <boxGeometry />
      {children}
    </instancedMesh>
  );
};

const Racks = () => {
  const [frames, cartons] = useMemo(() => {
    const f = [];
    const b = [];
    const tones = ["#7c4dff", "#5b3fc4", "#2f8fbf", "#c9752f"];
    RACKS.forEach(([x, z], r) => {
      [-1.2, 1.2].forEach((dx) =>
        [-0.35, 0.35].forEach((dz) => f.push({ p: [x + dx, 0.95, z + dz], s: [0.06, 1.9, 0.06], color: PURPLE }))
      );
      [0.25, 0.95, 1.65].forEach((y, level) => {
        f.push({ p: [x, y, z], s: [2.45, 0.05, 0.76], color: "#4b3a94" });
        for (let i = 0; i < 5; i++) {
          const n = (r * 7 + level * 5 + i * 3) % 11;
          if (n === 4) continue; // a few empty slots
          const h = 0.28 + (n % 3) * 0.07;
          b.push({ p: [x - 0.94 + i * 0.47, y + 0.03 + h / 2, z], s: [0.36, h, 0.5], color: tones[n % 4] });
        }
      });
    });
    return [f, b];
  }, []);
  return (
    <>
      <Boxes items={frames}><meshBasicMaterial toneMapped={false} /></Boxes>
      <Boxes items={cartons}><meshStandardMaterial roughness={0.5} metalness={0.2} /></Boxes>
    </>
  );
};

/* Robots, plus the light each one sends to the ERP core when it picks or drops. */
const Fleet = () => {
  const bots = useRef([]);
  const loads = useRef([]);
  const packets = useRef([]);
  const links = useRef();
  const buffers = useMemo(
    () => ({ position: new Float32Array(ROBOTS * 6), color: new Float32Array(ROBOTS * 8) }),
    []
  );
  const tmp = useMemo(() => ({ p: new THREE.Vector3(), t: new THREE.Vector3(), c: new THREE.Color() }), []);

  useFrame(({ clock }) => {
    const { position, color } = buffers;
    for (let i = 0; i < ROBOTS; i++) {
      const curve = LANES[i % 2];
      const u = (clock.elapsedTime * 0.042 + i / ROBOTS) % 1;
      curve.getPointAt(u, tmp.p);
      curve.getTangentAt(u, tmp.t);
      const bot = bots.current[i];
      bot.position.copy(tmp.p);
      bot.rotation.y = Math.atan2(tmp.t.x, tmp.t.z);

      const loaded = u > PICK_AT && u < DROP_AT;
      loads.current[i].visible = loaded;

      const sincePick = (u - PICK_AT + 1) % 1;
      const sinceDrop = (u - DROP_AT + 1) % 1;
      const age = Math.min(sincePick, sinceDrop) / 0.075;
      const glow = age < 1 ? Math.sin(age * Math.PI) : 0;
      tmp.c.set(sincePick < sinceDrop ? ORANGE : GREEN);

      const o = i * 6;
      position.set([tmp.p.x, 0.5, tmp.p.z, CORE.x, CORE.y, CORE.z], o);
      for (let k = 0; k < 2; k++) color.set([tmp.c.r, tmp.c.g, tmp.c.b, glow], i * 8 + k * 4);

      const packet = packets.current[i];
      packet.visible = age < 1;
      packet.position.set(tmp.p.x, 0.5, tmp.p.z).lerp(CORE, Math.min(age, 1));
      packet.material.color.copy(tmp.c);
    }
    links.current.geometry.attributes.position.needsUpdate = true;
    links.current.geometry.attributes.color.needsUpdate = true;
  });

  return (
    <>
      {Array.from({ length: ROBOTS }, (_, i) => (
        <group key={i} ref={(el) => (bots.current[i] = el)}>
          <mesh position={[0, 0.17, 0]}>
            <boxGeometry args={[0.52, 0.2, 0.72]} />
            <meshStandardMaterial color='#ddd6fe' roughness={0.35} metalness={0.4} />
          </mesh>
          <mesh position={[0, 0.1, 0]}>
            <boxGeometry args={[0.58, 0.05, 0.78]} />
            <meshBasicMaterial color={CYAN} toneMapped={false} />
          </mesh>
          <mesh ref={(el) => (loads.current[i] = el)} position={[0, 0.47, 0]}>
            <boxGeometry args={[0.42, 0.38, 0.46]} />
            <meshStandardMaterial color={ORANGE} emissive={ORANGE} emissiveIntensity={0.45} />
          </mesh>
        </group>
      ))}
      {Array.from({ length: ROBOTS }, (_, i) => (
        <mesh key={i} ref={(el) => (packets.current[i] = el)}>
          <sphereGeometry args={[0.09, 12, 12]} />
          <meshBasicMaterial toneMapped={false} />
        </mesh>
      ))}
      <lineSegments ref={links} frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute attach='attributes-position' count={ROBOTS * 2} array={buffers.position} itemSize={3} />
          <bufferAttribute attach='attributes-color' count={ROBOTS * 2} array={buffers.color} itemSize={4} />
        </bufferGeometry>
        <lineBasicMaterial vertexColors transparent depthWrite={false} toneMapped={false} />
      </lineSegments>
    </>
  );
};

/* Packing line: a belt that carries boxes through a scan gate. */
const PackingLine = () => {
  const parcels = useRef([]);
  useFrame(({ clock }) => {
    parcels.current.forEach((mesh, i) => {
      const z = 4 - ((clock.elapsedTime * 0.65 + i * 1.35) % 8.1);
      mesh.position.z = z;
      mesh.material.color.set(z < 0 ? GREEN : ORANGE);
      mesh.material.emissive.set(z < 0 ? GREEN : ORANGE);
    });
  });
  return (
    <group position={[5.2, 0, 0]}>
      <mesh position={[0, 0.35, 0]}>
        <boxGeometry args={[0.95, 0.14, 8.4]} />
        <meshStandardMaterial color='#2a2355' roughness={0.6} />
      </mesh>
      {[-0.5, 0.5].map((x) => (
        <mesh key={x} position={[x, 0.42, 0]}>
          <boxGeometry args={[0.05, 0.08, 8.4]} />
          <meshBasicMaterial color={PURPLE} toneMapped={false} />
        </mesh>
      ))}
      {Array.from({ length: 6 }, (_, i) => (
        <mesh key={i} ref={(el) => (parcels.current[i] = el)} position={[0, 0.65, 0]}>
          <boxGeometry args={[0.48, 0.42, 0.48]} />
          <meshStandardMaterial emissiveIntensity={0.35} />
        </mesh>
      ))}
      <group>
        {[-0.68, 0.68].map((x) => (
          <mesh key={x} position={[x, 0.8, 0]}>
            <boxGeometry args={[0.1, 1.6, 0.14]} />
            <meshBasicMaterial color={GREEN} toneMapped={false} />
          </mesh>
        ))}
        <mesh position={[0, 1.6, 0]}>
          <boxGeometry args={[1.46, 0.1, 0.14]} />
          <meshBasicMaterial color={GREEN} toneMapped={false} />
        </mesh>
        <mesh position={[0, 0.95, 0]}>
          <planeGeometry args={[1.26, 1.2]} />
          <meshBasicMaterial color={GREEN} transparent opacity={0.16} side={THREE.DoubleSide} depthWrite={false} />
        </mesh>
      </group>
    </group>
  );
};

/* Text drawn to a texture, so no font has to be downloaded. */
const Label = ({ text, position, size = 0.5, color = "#ffffff" }) => {
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 128;
    const g = canvas.getContext("2d");
    g.font = "700 84px Poppins, 'Segoe UI', sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillStyle = color;
    g.fillText(text, 256, 68);
    return new THREE.CanvasTexture(canvas);
  }, [text, color]);
  useEffect(() => () => texture.dispose(), [texture]);
  return (
    <sprite position={position} scale={[size * 4, size, 1]} renderOrder={5}>
      <spriteMaterial map={texture} transparent depthTest={false} depthWrite={false} toneMapped={false} />
    </sprite>
  );
};

const ErpCore = () => {
  const gem = useRef();
  const rings = useRef([]);
  const dots = useRef([]);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    gem.current.rotation.set(t * 0.25, t * 0.5, 0);
    gem.current.scale.setScalar(1 + Math.sin(t * 2) * 0.04);
    rings.current.forEach((r, i) => r.rotation.set(Math.PI / 2 + Math.sin(t * 0.5 + i) * 0.25, i * 0.5, t * (i ? -0.5 : 0.7)));
    dots.current.forEach((d, i) => d.position.lerpVectors(CORE, PANEL, (t * 0.35 + i / 5) % 1));
  });
  return (
    <>
      <pointLight position={CORE} intensity={1.6} distance={11} color={PURPLE} />
      <group position={CORE}>
        <mesh ref={gem}>
          <icosahedronGeometry args={[0.72, 1]} />
          <meshBasicMaterial color='#c4b5fd' wireframe toneMapped={false} />
        </mesh>
        <mesh>
          <sphereGeometry args={[0.58, 24, 24]} />
          <meshStandardMaterial color='#4c1d95' emissive={PURPLE} emissiveIntensity={0.7} roughness={0.3} />
        </mesh>
        {[1.05, 1.32].map((r, i) => (
          <mesh key={r} ref={(el) => (rings.current[i] = el)}>
            <torusGeometry args={[r, 0.018, 8, 72, i ? Math.PI * 1.5 : Math.PI * 2]} />
            <meshBasicMaterial color={i ? CYAN : PURPLE} toneMapped={false} />
          </mesh>
        ))}
        <Label text='ERP' position={[0, 0, 0]} size={0.6} />
      </group>
      {Array.from({ length: 5 }, (_, i) => (
        <mesh key={i} ref={(el) => (dots.current[i] = el)}>
          <sphereGeometry args={[0.055, 10, 10]} />
          <meshBasicMaterial color={CYAN} toneMapped={false} />
        </mesh>
      ))}
    </>
  );
};

const Dashboard = () => {
  const bars = useRef([]);
  useFrame(({ clock }) => {
    bars.current.forEach((b, i) => {
      const h = 0.35 + (Math.sin(clock.elapsedTime * 0.9 + i * 1.3) + 1) * 0.28 + i * 0.05;
      b.scale.y = h;
      b.position.y = -0.62 + h / 2;
    });
  });
  return (
    <group position={PANEL} rotation={[0, -0.35, 0]}>
      <mesh>
        <planeGeometry args={[2.6, 1.7]} />
        <meshBasicMaterial color='#1e1b4b' transparent opacity={0.72} side={THREE.DoubleSide} />
      </mesh>
      {[-0.85, 0.85].map((y) => (
        <mesh key={y} position={[0, y, 0.01]}>
          <boxGeometry args={[2.6, 0.03, 0.02]} />
          <meshBasicMaterial color={CYAN} toneMapped={false} />
        </mesh>
      ))}
      {Array.from({ length: 6 }, (_, i) => (
        <mesh key={i} ref={(el) => (bars.current[i] = el)} position={[-0.95 + i * 0.38, 0, 0.03]}>
          <boxGeometry args={[0.22, 1, 0.03]} />
          <meshBasicMaterial color={i % 2 ? PURPLE : CYAN} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
};

/* Fits the whole floor in view at any shape and leans slightly toward the mouse. */
const CameraRig = ({ still }) => {
  const { camera, size } = useThree();
  const mouse = useRef({ x: 0, y: 0 });
  useEffect(() => {
    if (still) return undefined;
    const move = (e) => {
      mouse.current.x = e.clientX / window.innerWidth - 0.5;
      mouse.current.y = e.clientY / window.innerHeight - 0.5;
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, [still]);
  const place = (x, y) => {
    const back = Math.max(1, 2 / (size.width / size.height));
    camera.position.set(x, 8.2 * back + y, 13.5 * back);
    // On short windows, look higher so the scene sits below the headline.
    const lift = size.width > 640 ? THREE.MathUtils.clamp((720 - size.height) / 130, 0, 1.6) : 0;
    camera.lookAt(0, 1 + lift, 0);
  };
  useLayoutEffect(() => {
    place(0, 0);
    camera.updateProjectionMatrix();
  });
  const eased = useRef({ x: 0, y: 0 });
  useFrame((_, delta) => {
    const k = 1 - Math.exp(-3 * delta);
    eased.current.x += (mouse.current.x * 3 - eased.current.x) * k;
    eased.current.y += (mouse.current.y * -1.2 - eased.current.y) * k;
    place(eased.current.x, eased.current.y);
  });
  return null;
};

const SmartWarehouse = () => {
  const still = useReducedMotion();
  const box = useRef(null);
  const [visible, setVisible] = useState(true);

  // Stop drawing once the hero is scrolled away.
  useEffect(() => {
    const watcher = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    watcher.observe(box.current);
    return () => watcher.disconnect();
  }, []);

  return (
    <div
      ref={box}
      role='img'
      aria-label='Animation: robots move stock through a warehouse and report each step to an ERP system, which updates a dashboard'
      className='pointer-events-none h-full w-full'
      style={{ maskImage: FADE, WebkitMaskImage: FADE }}
    >
      <Canvas frameloop={still ? "demand" : visible ? "always" : "never"} dpr={[1, 1.5]} camera={{ position: [0, 8.2, 13.5], fov: 36 }}>
        <Suspense fallback={null}>
          <fog attach='fog' args={["#050816", 17, 42]} />
          <ambientLight intensity={0.55} />
          <directionalLight position={[4, 9, 6]} intensity={0.8} />
          <gridHelper args={[60, 60, "#5b3fc4", "#241c52"]} />
          <Racks />
          <Fleet />
          <PackingLine />
          <ErpCore />
          <Dashboard />
          <CameraRig still={still} />
        </Suspense>
      </Canvas>
    </div>
  );
};

export default SmartWarehouse;
