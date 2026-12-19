import { useEffect, useRef, useState } from 'react';
import { useReducedMotionPref } from '@/lib/motion';

/**
 * Komorebi Shader 2.0 (木漏れ日 — Dappled Sunlight Through Leaves):
 * Multi-layer swaying bamboo/maple leaf canopy shadow projection + diagonal golden god-rays
 * + spring-inertia pointer refraction (gently parting the leaves) + scroll-linked light drift.
 * GPU-friendly low-power WebGL fragment shader via `ogl` with rich static CSS fallback.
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
          uniform float uScroll;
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
            float a = 0.52;
            mat2 rot = mat2(0.82, 0.57, -0.57, 0.82);
            for (int i = 0; i < 4; i++) {
              v += a * noise(p);
              p = rot * p * 1.95;
              a *= 0.48;
            }
            return v;
          }

          // Elongated bamboo / maple leaf clusters via sheared domain warping
          float leafLayer(vec2 p, float t, vec2 shear) {
            vec2 q = mat2(shear.x, -shear.y, shear.y, shear.x) * p;
            q.x *= 1.65;
            float gust = sin(t * 0.85 + p.y * 1.4) * 0.14 + cos(t * 0.55 + p.x * 0.9) * 0.08;
            float warp = fbm(q * 0.85 + vec2(gust, -t * 0.12));
            return fbm(q + vec2(warp * 1.25 + gust * 0.6, warp * 0.85));
          }

          void main() {
            vec2 aspect = vec2(uRes.x / max(uRes.y, 1.0), 1.0);
            vec2 uv = vUv * aspect;
            vec2 ptrAspect = uPointer * aspect;

            // Gentle breeze parting around the pointer (organic repulsion)
            vec2 toPtr = uv - ptrAspect;
            float ptrDist = length(toPtr);
            float ptrInfluence = exp(-ptrDist * ptrDist * 5.2);
            vec2 canopyPart = normalize(toPtr + vec2(0.0001)) * ptrInfluence * 0.14;

            float t = uTime * 0.24;
            float scrollShift = uScroll * 0.35;

            // Layer 1: Broad foreground branch shadow (slower, deeper)
            float nearCanopy = leafLayer(
              (uv + canopyPart + vec2(scrollShift * 0.22, -scrollShift * 0.12)) * 2.15,
              t,
              vec2(0.86, 0.51)
            );

            // Layer 2: Finer upper-canopy leaves (faster shimmer)
            float farCanopy = leafLayer(
              (uv + canopyPart * 0.55 - vec2(scrollShift * 0.14, 0.0)) * 3.9 + vec2(1.7, 3.1),
              t * 1.35,
              vec2(0.92, -0.39)
            );

            // Combine into crisp-yet-feathered dappled leaf shadow mask (1 = leaf shadow, 0 = open sun)
            float foliage = nearCanopy * 0.62 + farCanopy * 0.44;
            float shadowMask = smoothstep(0.42, 0.72, foliage);
            float deepShadow = smoothstep(0.58, 0.84, foliage);

            // Diagonal morning god-rays sweeping from upper-left across the paper
            float rayCoord = dot(vUv - vec2(0.18, 0.92), vec2(0.82, 0.57));
            float rayBands = 0.5 + 0.5 * sin(rayCoord * 16.0 + sin(t * 0.7) * 0.9 + farCanopy * 2.8);
            float rayFalloff = smoothstep(1.38, 0.05, length((vUv - vec2(0.26, 0.82)) * vec2(0.95, 1.1)));
            float godRays = pow(rayBands, 1.8) * rayFalloff * (1.0 - shadowMask * 0.78);

            // Soft golden sun aperture around pointer when user sweeps across canopy
            float cursorSun = ptrInfluence * (1.0 - deepShadow * 0.55) * 0.52;

            // Palette calibrated for Komorebi washi paper (#FAFAF7) + matcha sage shadows (#3F5B4A)
            vec3 paper = vec3(0.980, 0.980, 0.969);       // #FAFAF7
            vec3 sageShade = vec3(0.848, 0.878, 0.856);   // airy matcha leaf shadow
            vec3 deepShade = vec3(0.790, 0.825, 0.802);   // deeper overlapping branch
            vec3 warmSun = vec3(1.000, 0.976, 0.908);     // sunlit morning cream glow

            vec3 col = mix(paper, sageShade, shadowMask * 0.62);
            col = mix(col, deepShade, deepShadow * 0.34);
            col = mix(col, warmSun, clamp(godRays * 0.78 + cursorSun, 0.0, 0.85));

            gl_FragColor = vec4(col, 0.92);
          }
        `;

        const pointer = { x: 0.36, y: 0.68, targetX: 0.36, targetY: 0.68 };
        let scrollVal = 0;

        const program = new Program(gl, {
          vertex,
          fragment,
          transparent: true,
          uniforms: {
            uTime: { value: 0 },
            uScroll: { value: 0 },
            uPointer: { value: [0.36, 0.68] },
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

        const onScroll = () => {
          scrollVal = Math.min(1.5, window.scrollY / Math.max(window.innerHeight, 1));
        };

        resize();
        onScroll();
        window.addEventListener('resize', resize);
        window.addEventListener('pointermove', onPointerMove, { passive: true });
        window.addEventListener('scroll', onScroll, { passive: true });

        const start = performance.now();
        let currentScroll = scrollVal;
        const loop = (now: number) => {
          if (cancelled) return;
          pointer.x += (pointer.targetX - pointer.x) * 0.055;
          pointer.y += (pointer.targetY - pointer.y) * 0.055;
          currentScroll += (scrollVal - currentScroll) * 0.08;
          program.uniforms.uTime.value = (now - start) / 1000;
          program.uniforms.uScroll.value = currentScroll;
          program.uniforms.uPointer.value = [pointer.x, pointer.y];
          renderer.render({ scene: mesh });
          raf = requestAnimationFrame(loop);
        };
        raf = requestAnimationFrame(loop);

        cleanup = () => {
          cancelAnimationFrame(raf);
          window.removeEventListener('resize', resize);
          window.removeEventListener('pointermove', onPointerMove);
          window.removeEventListener('scroll', onScroll);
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
            'radial-gradient(ellipse 64% 56% at 22% 20%, rgba(255, 245, 212, 0.85), transparent 70%), radial-gradient(ellipse 46% 42% at 78% 58%, rgba(63, 91, 74, 0.14), transparent 66%), radial-gradient(ellipse 36% 36% at 52% 28%, rgba(63, 91, 74, 0.11), transparent 62%)',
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
