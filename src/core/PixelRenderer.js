// Low-resolution 3D render -> nearest-neighbour upscale with color grading,
// depth outlines, a cheap glow and screen effects. This is what gives the
// game its "3D pixel art" look while staying light on integrated GPUs.

import * as THREE from 'three';
import { damp } from './util.js';

export const QUALITY = {
  low: { height: 270, shadows: 0, lights: 3, particles: 0.35, bloom: 0, outline: 1 },
  medium: { height: 360, shadows: 1024, lights: 5, particles: 0.7, bloom: 0.55, outline: 1 },
  high: { height: 460, shadows: 2048, lights: 8, particles: 1, bloom: 0.8, outline: 1 },
};

const VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`;

const FRAG = /* glsl */ `
#include <common>
uniform sampler2D tColor;
uniform sampler2D tDepth;
uniform vec2 resolution;
uniform float time, cameraNear, cameraFar;
uniform float saturation, contrast, exposure, vignette, outline, bloom, grain;
uniform vec3 tint, lift;
uniform float fade, distortion, staticAmt, danger, desat, flash, letterbox;
uniform vec3 flashColor;
varying vec2 vUv;

float linDepth(vec2 uv) {
  float d = texture2D(tDepth, uv).x;
  return (cameraNear * cameraFar) / (cameraFar - d * (cameraFar - cameraNear));
}
float rnd(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
vec3 aces(vec3 x) { return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }

void main() {
  vec2 px = 1.0 / resolution;
  vec2 uv = (floor(vUv * resolution) + 0.5) * px;
  if (distortion > 0.001) {
    uv.x += sin(uv.y * 38.0 + time * 7.0) * 0.012 * distortion;
    uv.y += sin(uv.x * 23.0 + time * 5.0) * 0.006 * distortion;
  }
  vec3 col = texture2D(tColor, uv).rgb;
  if (danger > 0.001) {
    float off = danger * 2.5 * px.x;
    col.r = texture2D(tColor, uv + vec2(off, 0.0)).r;
    col.b = texture2D(tColor, uv - vec2(off, 0.0)).b;
  }

  // depth silhouette outline
  if (outline > 0.001) {
    float c = linDepth(uv);
    float far = 0.0;
    far = max(far, linDepth(uv + vec2(px.x, 0.0)) - c);
    far = max(far, linDepth(uv - vec2(px.x, 0.0)) - c);
    far = max(far, linDepth(uv + vec2(0.0, px.y)) - c);
    far = max(far, linDepth(uv - vec2(0.0, px.y)) - c);
    float edge = smoothstep(0.35, 0.9, far / max(1.0, c * 0.06));
    col *= 1.0 - edge * 0.55 * outline * (1.0 - smoothstep(40.0, 70.0, c));
  }

  // soft glow around bright pixels
  if (bloom > 0.001) {
    vec3 glow = vec3(0.0);
    for (int i = 0; i < 8; i++) {
      float a = float(i) * 0.785398;
      float r = (i % 2 == 0) ? 3.0 : 6.0;
      vec3 s = texture2D(tColor, uv + vec2(cos(a), sin(a)) * px * r).rgb;
      glow += max(s - vec3(0.75), vec3(0.0));
    }
    col += glow * 0.16 * bloom;
  }

  col *= exposure;
  col = aces(col);
  float lum = dot(col, vec3(0.2126, 0.7152, 0.0722));
  col = mix(vec3(lum), col, saturation * (1.0 - desat));
  col = pow(max(col, 0.0) / 0.18, vec3(contrast)) * 0.18;
  col = col * tint + lift * (1.0 - lum);

  // vignette
  vec2 d = vUv - 0.5;
  col *= 1.0 - smoothstep(0.35, 0.95, length(d * vec2(1.0, 1.15))) * vignette;
  col = mix(col, col * vec3(1.0, 0.35, 0.3), danger * smoothstep(0.2, 0.7, length(d)));

  // film grain / radio static — scaled by luminance so dark scenes stay clean
  float n = rnd(floor(vUv * resolution) + floor(time * 24.0));
  col += (n - 0.5) * grain * 0.05 * (0.12 + lum);
  if (staticAmt > 0.001) {
    float line = step(0.985, rnd(vec2(floor(uv.y * resolution.y), floor(time * 30.0))));
    col = mix(col, vec3(n * 0.5), staticAmt * 0.45) + line * staticAmt * 0.25;
  }

  col = mix(col, flashColor, flash);
  col *= 1.0 - fade;
  if (letterbox > 0.001) {
    float bar = letterbox * 0.105;
    if (vUv.y < bar || vUv.y > 1.0 - bar) col = vec3(0.0);
  }
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}`;

export class PixelRenderer {
  constructor(canvas) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(1);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.info.autoReset = false;

    this.quality = 'medium';
    this.resScale = 1;
    this.width = 640;
    this.height = 360;

    this.target = null;
    this.uniforms = {
      tColor: { value: null },
      tDepth: { value: null },
      resolution: { value: new THREE.Vector2(640, 360) },
      time: { value: 0 },
      cameraNear: { value: 0.5 },
      cameraFar: { value: 400 },
      saturation: { value: 1 },
      contrast: { value: 1 },
      exposure: { value: 1 },
      vignette: { value: 0.55 },
      outline: { value: 1 },
      bloom: { value: 0.5 },
      grain: { value: 1 },
      tint: { value: new THREE.Color(1, 1, 1) },
      lift: { value: new THREE.Color(0, 0, 0) },
      fade: { value: 0 },
      distortion: { value: 0 },
      staticAmt: { value: 0 },
      danger: { value: 0 },
      desat: { value: 0 },
      flash: { value: 0 },
      flashColor: { value: new THREE.Color(1, 1, 1) },
      letterbox: { value: 0 },
    };
    this.material = new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      vertexShader: VERT,
      fragmentShader: FRAG,
      depthTest: false,
      depthWrite: false,
    });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.material);
    this.quad.frustumCulled = false;
    this.postScene = new THREE.Scene();
    this.postScene.add(this.quad);
    this.postCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.grade = { saturation: 1, contrast: 1, exposure: 1, tint: new THREE.Color(1, 1, 1), lift: new THREE.Color(0, 0, 0), vignette: 0.55 };
  }

  detectSoftware() {
    try {
      const gl = this.renderer.getContext();
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const name = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
      return /swiftshader|llvmpipe|software/i.test(name || '');
    } catch {
      return false;
    }
  }

  setQuality(quality, resScale, { outline = true } = {}) {
    this.quality = QUALITY[quality] ? quality : 'medium';
    this.resScale = resScale;
    const q = QUALITY[this.quality];
    this.renderer.shadowMap.enabled = q.shadows > 0;
    this.uniforms.bloom.value = q.bloom;
    this.uniforms.outline.value = outline ? q.outline : 0;
    this.resize();
  }

  resize() {
    const w = Math.max(320, window.innerWidth);
    const h = Math.max(240, window.innerHeight);
    const targetH = Math.round(Math.max(180, Math.min(QUALITY[this.quality].height * this.resScale, h)));
    const targetW = Math.round((targetH * w) / h);
    // The canvas backing store IS the pixel-art resolution; CSS scales it up.
    // This keeps the expensive full-screen pass tiny (software GL friendly).
    this.renderer.setSize(targetW, targetH, false);
    this.renderer.domElement.style.width = `${w}px`;
    this.renderer.domElement.style.height = `${h}px`;
    this.width = targetW;
    this.height = targetH;
    this.target?.dispose();
    this.target = new THREE.WebGLRenderTarget(targetW, targetH, {
      type: THREE.HalfFloatType,
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
      depthBuffer: true,
    });
    this.target.depthTexture = new THREE.DepthTexture(targetW, targetH);
    this.uniforms.tColor.value = this.target.texture;
    this.uniforms.tDepth.value = this.target.depthTexture;
    this.uniforms.resolution.value.set(targetW, targetH);
  }

  /** Smoothly approach the color grade of the current region. */
  updateGrade(goal, dt, speed = 1.6) {
    const g = this.grade;
    g.saturation = damp(g.saturation, goal.saturation, speed, dt);
    g.contrast = damp(g.contrast, goal.contrast, speed, dt);
    g.exposure = damp(g.exposure, goal.exposure, speed, dt);
    g.vignette = damp(g.vignette, goal.vignette ?? 0.55, speed, dt);
    const k = 1 - Math.exp(-speed * dt);
    g.tint.lerp(goal.tint, k);
    g.lift.lerp(goal.lift, k);
    const u = this.uniforms;
    u.saturation.value = g.saturation;
    u.contrast.value = g.contrast;
    u.exposure.value = g.exposure;
    u.vignette.value = g.vignette;
    u.tint.value.copy(g.tint);
    u.lift.value.copy(g.lift);
  }

  snapGrade(goal) {
    this.updateGrade(goal, 100, 1);
  }

  render(scene, camera, time) {
    const u = this.uniforms;
    u.time.value = time;
    u.cameraNear.value = camera.near;
    u.cameraFar.value = camera.far;
    this.renderer.info.reset();
    this.renderer.setRenderTarget(this.target);
    this.renderer.render(scene, camera);
    this.renderer.setRenderTarget(null);
    this.renderer.render(this.postScene, this.postCamera);
  }
}
