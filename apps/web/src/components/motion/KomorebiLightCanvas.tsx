import { useEffect, useRef, useState } from 'react';
import { useReducedMotionPref } from '@/lib/motion';

/**
 * Lazy-loaded WebGL (`ogl`) fragment shader simulating Komorebi (木漏れ日):
 * soft dappled warm sunlight filtering through gently swaying tree leaves on washi paper,
 * subtly responding to pointer position. Falls back gracefully to a static dappled CSS gradient.
 */
export default function KomorebiLightCanvas() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [fallback, setFallback] = useState(false);
  const reduced = useReducedMotionPref();

  useEffect(() => {
    if (reduced) {
      setFallback(true);
      return;
    }

    let cancelled = false;
    let raf = 0;
    let cleanup: (() => void) | undefined;

    void (async () => {
      try {
        const container = containerRef.current;
        if (!container) return;

        const { Renderer, Program, Mesh, Triangle } = await import('ogl');
        if (cancelled) return;

        const renderer = new Renderer({
          alpha: true,
          antialias: false,
          dpr: Math.min(window.devicePixelRatio || 1, 1.5),
          powerPreference: 'low-power',
        });

        const gl = renderer.gl;
        if (!gl) {
          setFallback(true);
          return;
        }

        gl.canvas.style.width = '100%';
        gl.canvas.style.height = '100%';
        gl.canvas.style.display = 'block';
        container.appendChild(gl.canvas);

        const vertex = /* glsl */ `
          attribute vec2 position;
          varying vec2 vUv;
          void main() {
            vUv = position * 0.5 + 0.5;
            gl_Position = vec4(position, 0.0, 1.0);
          }
        `;

        const fragment = /* glsl */ `
          precision highp float;
          varying vec2 vUv;
          uniform float uTime;
          uniform vec2 uPointer;
          uniform vec2 uRes;

          float hash(vec2 p) {
            return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
          }

          float noise(vec2 p) {
            vec2 i = floor(p);
            vec2 f = fract(p);
            f = f * f * (3.0 - 2.0 * f);
            float a = hash(i);
            float b = hash(i + vec2(1.0, 0.0));
            float c = hash(i + vec2(0.0, 1.0));
            float d = hash(i + vec2(1.0, 1.0));
            return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
          }

          float fbm(vec2 p) {
            float v = 0.0;
            float a = 0.5;
            mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
            for (int i = 0; i < 4; i++) {
              v += a * noise(p);
              p = rot * p * 1.92;
              a *= 0.5;
            }
            return v;
          }

          void main() {
            vec2 aspect = vec2(uRes.x / max(uRes.y, 1.0), 1.0);
            vec2 uv = vUv * aspect;

            // Diagonal morning light shear + gentle breeze sway + subtle pointer response
            vec2 pointerOffset = (uPointer - 0.5) * 0.16;
            float t = uTime * 0.14;
            vec2 sway = vec2(sin(t * 1.3 + uv.y * 1.6) * 0.09, cos(t * 0.9 + uv.x * 1.2) * 0.06);

            vec2 canopyA = (uv + sway + pointerOffset) * vec2(2.6, 1.9) + vec2(t * 0.35, -t * 0.18);
            vec2 canopyB = (uv - sway * 0.7 + pointerOffset * 0.5) * vec2(4.4, 3.2) + vec2(-t * 0.22, t * 0.15);

            float leafA = fbm(canopyA);
            float leafB = fbm(canopyB);
            float canopy = smoothstep(0.32, 0.76, leafA * 0.68 + leafB * 0.42);

            // Diagonal sunbeam pool from upper-left
            float sunPool = smoothstep(1.35, 0.12, length((vUv - vec2(0.24, 0.78)) * vec2(1.05, 1.15)));

            // Luminous washi paper base with delicate swaying leaf shadows & warm morning sunbeams
            vec3 paper = vec3(0.980, 0.980, 0.969);       // #FAFAF7
            vec3 leafShadow = vec3(0.905, 0.922, 0.902);  // delicate sage leaf shadow
            vec3 warmBeam = vec3(1.000, 0.986, 0.945);    // soft golden sunlight pool

            vec3 col = mix(paper, leafShadow, canopy * 0.32);
            col = mix(col, warmBeam, (1.0 - canopy) * sunPool * 0.72);

            gl_FragColor = vec4(col, 0.78);
          }
        `;

        const pointer = { x: 0.5, y: 0.5, targetX: 0.5, targetY: 0.5 };

        const program = new Program(gl, {
          vertex,
          fragment,
          transparent: true,
          uniforms: {
            uTime: { value: 0 },
            uPointer: { value: [0.5, 0.5] },
            uRes: { value: [container.clientWidth || 1, container.clientHeight || 1] },
          },
        });

        const geometry = new Triangle(gl);
        const mesh = new Mesh(gl, { geometry, program });

        const resize = () => {
          if (!container) return;
          const w = Math.max(1, container.clientWidth);
          const h = Math.max(1, container.clientHeight);
          renderer.setSize(w, h);
          program.uniforms.uRes.value = [w, h];
        };

        const onPointerMove = (e: PointerEvent) => {
          pointer.targetX = e.clientX / Math.max(window.innerWidth, 1);
          pointer.targetY = 1 - e.clientY / Math.max(window.innerHeight, 1);
        };

        resize();
        window.addEventListener('resize', resize);
        window.addEventListener('pointermove', onPointerMove, { passive: true });

        const start = performance.now();
        const loop = (now: number) => {
          if (cancelled) return;
          pointer.x += (pointer.targetX - pointer.x) * 0.04;
          pointer.y += (pointer.targetY - pointer.y) * 0.04;
          program.uniforms.uTime.value = (now - start) / 1000;
          program.uniforms.uPointer.value = [pointer.x, pointer.y];
          renderer.render({ scene: mesh });
          raf = requestAnimationFrame(loop);
        };
        raf = requestAnimationFrame(loop);

        cleanup = () => {
          cancelAnimationFrame(raf);
          window.removeEventListener('resize', resize);
          window.removeEventListener('pointermove', onPointerMove);
          if (gl.canvas.parentElement === container) {
            container.removeChild(gl.canvas);
          }
        };
      } catch {
        setFallback(true);
      }
    })();

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      cleanup?.();
    };
  }, [reduced]);

  if (fallback) {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 60% 50% at 20% 25%, rgba(255, 248, 224, 0.72), transparent 70%), radial-gradient(ellipse 45% 45% at 78% 60%, rgba(63, 91, 74, 0.08), transparent 68%), radial-gradient(ellipse 35% 35% at 55% 22%, rgba(63, 91, 74, 0.06), transparent 65%)',
        }}
      />
    );
  }

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    />
  );
}
