import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Gem } from "lucide-react";

type Vec3 = [number, number, number];
type Face = { idx: number[]; mat: "gold" | "diamond" };

const STATUS_STEPS = [
  "Curating pieces…",
  "Scanning 486 pieces…",
  "Matching your style…",
];

const CANVAS_SIZE = 28;

const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const norm = (v: Vec3): Vec3 => {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};

const rot = (p: Vec3, rx: number, ry: number, rz: number): Vec3 => {
  let [x, y, z] = p;
  let c = Math.cos(rx);
  let s = Math.sin(rx);
  [y, z] = [y * c - z * s, y * s + z * c];
  c = Math.cos(ry);
  s = Math.sin(ry);
  [x, z] = [x * c + z * s, -x * s + z * c];
  c = Math.cos(rz);
  s = Math.sin(rz);
  [x, y] = [x * c - y * s, x * s + y * c];
  return [x, y, z];
};

const L1 = norm([0.55, -0.68, 0.85]);
const L2 = norm([-0.7, 0.3, 0.5]);

function buildSolitaireRingMesh(): { verts: Vec3[]; faces: Face[] } {
  const verts: Vec3[] = [];
  const faces: Face[] = [];
  const R = 0.84;
  const r = 0.17;
  const uN = 20;
  const vN = 8;

  for (let i = 0; i < uN; i++) {
    const u = (i / uN) * Math.PI * 2;
    for (let j = 0; j < vN; j++) {
      const v = (j / vN) * Math.PI * 2;
      verts.push([
        (R + r * Math.cos(v)) * Math.cos(u),
        (R + r * Math.cos(v)) * Math.sin(u) + 0.16,
        r * Math.sin(v),
      ]);
    }
  }
  for (let i = 0; i < uN; i++) {
    const ni = (i + 1) % uN;
    for (let j = 0; j < vN; j++) {
      const nj = (j + 1) % vN;
      faces.push({
        idx: [i * vN + j, ni * vN + j, ni * vN + nj, i * vN + nj],
        mat: "gold",
      });
    }
  }

  // Crown-mounted 8-facet solitaire diamond
  const sides = 8;
  const scale = 0.42;
  const yOff = -0.92;
  const o = verts.length;
  const tR = 0.56 * scale;
  const gR = 1.0 * scale;
  const yT = -0.58 * scale + yOff;
  const yG = -0.12 * scale + yOff;
  const yC = 1.0 * scale + yOff;

  verts.push([0, yT, 0]);
  for (let i = 0; i < sides; i++) {
    const a = (i / sides) * Math.PI * 2;
    verts.push([Math.cos(a) * tR, yT, Math.sin(a) * tR]);
  }
  for (let i = 0; i < sides; i++) {
    const a = ((i + 0.5) / sides) * Math.PI * 2;
    verts.push([Math.cos(a) * gR, yG, Math.sin(a) * gR]);
  }
  const culet = verts.length;
  verts.push([0, yC, 0]);

  for (let i = 0; i < sides; i++) {
    const n = (i + 1) % sides;
    faces.push({ idx: [o, o + 1 + n, o + 1 + i], mat: "diamond" });
    faces.push({ idx: [o + 1 + i, o + 1 + n, o + 1 + sides + i], mat: "diamond" });
    faces.push({ idx: [o + 1 + n, o + 1 + sides + n, o + 1 + sides + i], mat: "diamond" });
    faces.push({ idx: [o + 1 + sides + i, o + 1 + sides + n, culet], mat: "diamond" });
  }
  return { verts, faces };
}

const RING_MESH = buildSolitaireRingMesh();

function shadeFacet(mat: Face["mat"], nVec: Vec3) {
  const n = norm(nVec);
  const d1 = Math.max(0, dot(n, L1));
  const d2 = Math.max(0, dot(n, L2));
  const h = norm([L1[0], L1[1], L1[2] + 1]);
  const sp = Math.pow(Math.max(0, dot(n, h)), mat === "gold" ? 20 : 32);

  if (mat === "gold") {
    const r = Math.min(255, (128 + d1 * 105 + d2 * 24 + sp * 95) | 0);
    const g = Math.min(255, (86 + d1 * 76 + d2 * 18 + sp * 80) | 0);
    const b = Math.min(255, (18 + d1 * 32 + d2 * 12 + sp * 55) | 0);
    return {
      fill: `rgb(${r},${g},${b})`,
      stroke: `rgba(255,234,170,${0.26 + sp * 0.45})`,
    };
  }
  const r = Math.min(255, (175 + d1 * 70 + sp * 115) | 0);
  const g = Math.min(255, (208 + d1 * 48 + sp * 100) | 0);
  const b = Math.min(255, (215 + d1 * 40 + sp * 95) | 0);
  return {
    fill: `rgba(${r},${g},${b},0.96)`,
    stroke: `rgba(255,250,235,${0.55 + sp * 0.4})`,
  };
}

const TypingIndicator = () => {
  const prefersReduced = useReducedMotion();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const velRef = useRef(0.028);
  const [stepIdx, setStepIdx] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => {
      setStepIdx((prev) => (prev + 1) % STATUS_STEPS.length);
    }, 1850);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = CANVAS_SIZE * dpr;
    cv.height = CANVAS_SIZE * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    let yaw = 0.55;
    let rafId = 0;
    const t0 = performance.now();

    const draw = (now: number) => {
      const dt = (now - t0) / 1000;
      if (!prefersReduced) {
        velRef.current += (0.026 - velRef.current) * 0.05;
        yaw += velRef.current;
      }

      ctx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
      const rz = prefersReduced ? 0 : Math.sin(dt * 1.3) * 0.08;
      const tv = RING_MESH.verts.map((v) => rot(v, 0.34, yaw, rz));
      const pr = tv.map(([x, y, z]) => {
        const k = 3.6 / (3.6 - z);
        return [CANVAS_SIZE / 2 + x * 9.0 * k, CANVAS_SIZE / 2 + y * 9.0 * k] as const;
      });

      const list: Array<{ f: Face; nv: Vec3; z: number; front: boolean }> = [];
      for (const f of RING_MESH.faces) {
        const p3 = f.idx.map((i) => tv[i]);
        const nv = cross(sub(p3[1], p3[0]), sub(p3[2], p3[0]));
        const z = p3.reduce((acc, pt) => acc + pt[2], 0) / p3.length;
        if (nv[2] < 0 && f.mat === "gold") continue;
        list.push({
          f,
          nv: nv[2] < 0 ? [-nv[0], -nv[1], -nv[2]] : nv,
          z,
          front: nv[2] >= 0,
        });
      }
      list.sort((a, b) => a.z - b.z);

      for (const item of list) {
        const { fill, stroke } = shadeFacet(item.f.mat, item.nv);
        ctx.beginPath();
        item.f.idx.forEach((vi, i) => {
          const [px, py] = pr[vi];
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.closePath();
        ctx.globalAlpha = item.front ? 1 : 0.36;
        ctx.fillStyle = fill;
        ctx.fill();
        ctx.strokeStyle = stroke;
        ctx.lineWidth = item.f.mat === "gold" ? 0.3 : 0.5;
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      if (!prefersReduced) {
        rafId = window.requestAnimationFrame(draw);
      }
    };

    rafId = window.requestAnimationFrame(draw);
    return () => window.cancelAnimationFrame(rafId);
  }, [prefersReduced]);

  return (
    <motion.div
      className="flex justify-start"
      initial={{ opacity: 0, y: 8, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -5, scale: 0.97 }}
      transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
      role="status"
      aria-live="polite"
    >
      <div className="max-w-[90%]">
        <div className="flex items-center gap-2 mb-1.5">
          <div className="w-6 h-6 rounded-full bg-gradient-to-br from-[#103224] via-[#0C261B] to-[#081A12] border border-[#E5C169]/55 flex items-center justify-center shadow-[0_4px_12px_rgba(12,38,27,0.24)]">
            <Gem className="w-3 h-3 text-[#E5C169]" />
          </div>
          <span className="text-[11px] font-body font-semibold text-[#0C261B] tracking-[0.18em] uppercase">
            Aurum AI
          </span>
        </div>

        {/* Sleek compact Deep Malachite Velvet pill + true 3D gold solitaire ring */}
        <div
          onMouseEnter={() => {
            if (!prefersReduced) velRef.current = 0.095;
          }}
          className="relative inline-flex items-center gap-2.5 pl-2.5 pr-4 py-2 rounded-full overflow-hidden select-none bg-gradient-to-br from-[#123828] via-[#0C261B] to-[#081A12] border border-[#E8C872]/40 shadow-[0_10px_24px_-8px_rgba(8,26,18,0.44),inset_0_1px_0_rgba(232,200,114,0.22)] cursor-default"
        >
          <canvas
            ref={canvasRef}
            aria-hidden="true"
            className="w-7 h-7 shrink-0"
          />
          <div className="relative h-4 overflow-hidden min-w-[120px]">
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={STATUS_STEPS[stepIdx]}
                initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -5 }}
                transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
                className="block font-body text-xs font-medium text-[#FAF5EC] tracking-[0.02em] leading-4 whitespace-nowrap"
              >
                {STATUS_STEPS[stepIdx]}
              </motion.span>
            </AnimatePresence>
          </div>
          <span
            aria-hidden="true"
            className="aurum-beam-sweep pointer-events-none absolute bottom-0 left-0 h-[1.5px] w-1/3 rounded-full bg-gradient-to-r from-transparent via-[#E8C872] to-transparent"
          />
        </div>
      </div>
    </motion.div>
  );
};

export default TypingIndicator;
