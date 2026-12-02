export const flowerVertexShader = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uAspect;
  uniform vec2 uMouse;
  uniform float uMouseActive;
  uniform float uHoverMix;
  uniform float uViewportHeight;

  attribute float aScale;
  attribute float aSpriteIndex;
  attribute float aPhase;
  attribute float aIsLeaf;
  attribute vec3 aColor;
  attribute vec3 aDisperseDir;

  varying float vSpriteIndex;
  varying float vAlpha;
  varying float vCursorGlow;
  varying float vHoverMix;
  varying float vFogDepth;
  varying float vRotation;
  varying float vIsLeaf;
  varying vec3 vColor;

  void main() {
    vSpriteIndex = aSpriteIndex;
    vColor = aColor;
    vHoverMix = uHoverMix;
    vIsLeaf = aIsLeaf;

    vec3 pos = position;

    // Smooth organic meadow breeze
    float wind = sin(uTime * 0.92 + aPhase * 6.2831 + pos.x * 0.13 + pos.z * 0.11);
    float wind2 = cos(uTime * 0.65 + aPhase * 4.71 + pos.z * 0.15);
    pos.x += wind * 0.14;
    pos.y += wind2 * 0.05;
    pos.z += wind2 * 0.09;

    // Hover transition: flowers disperse outward into floating glowing particles
    float disperseAmt = uHoverMix * uHoverMix * (3.0 - 2.0 * uHoverMix);
    vec3 floatOffset = aDisperseDir * (disperseAmt * (8.0 + sin(aPhase * 3.0) * 3.2));
    floatOffset.y += disperseAmt * (2.8 + sin(uTime * 0.9 + aPhase * 5.0) * 0.95);
    floatOffset.x += disperseAmt * cos(uTime * 0.7 + aPhase * 4.0) * 0.85;
    pos += floatOffset;

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    float viewDist = -mvPos.z;
    vFogDepth = viewDist;

    // Flowers bloom from natural buds on distant hills to full lush blossoms up close;
    // leaves/ferns fill in across the valley slopes.
    float flowerBloom = mix(0.54, 1.36, smoothstep(80.0, 6.5, viewDist));
    float leafGrowth = smoothstep(115.0, 18.0, viewDist) * mix(0.82, 1.15, smoothstep(5.0, 22.0, viewDist));
    float bloomScale = mix(flowerBloom, leafGrowth, aIsLeaf);

    float pulse = 1.0 + 0.045 * sin(uTime * 1.25 + aPhase * 6.2831);
    vRotation = aPhase * 6.2831 + wind * 0.08 + disperseAmt * 1.2;

    vec4 clipPos = projectionMatrix * mvPos;

    // Gentle screen-space cursor parting (never leaves an empty bald spot) & rich bioluminescent glow
    float cursorGlow = 0.0;
    if (clipPos.w > 0.05) {
      vec2 ndc = clipPos.xy / clipPos.w;
      vec2 delta = vec2((ndc.x - uMouse.x) * uAspect, ndc.y - uMouse.y);
      float dist = length(delta);

      float pushFalloff = exp(-dist * 5.2) * (0.28 + 0.72 * smoothstep(0.0, 0.14, dist));
      float push = pushFalloff * uMouseActive * mix(0.056, 0.026, aIsLeaf);
      vec2 dir = dist > 0.0001 ? delta / dist : vec2(0.0, 1.0);
      clipPos.xy += vec2(dir.x / max(uAspect, 0.2), dir.y) * push * clipPos.w;

      cursorGlow = exp(-dist * 3.6) * uMouseActive;
    }

    vCursorGlow = cursorGlow;

    float nearFade = smoothstep(0.85, 3.0, viewDist);
    float farFade = 1.0 - smoothstep(95.0, 150.0, viewDist);
    vAlpha = nearFade * farFade * mix(0.98, 0.95, aIsLeaf);

    float basePx = aScale * bloomScale * pulse * (uViewportHeight / 900.0);
    basePx *= mix(1.0, 0.55, disperseAmt * (1.0 - aIsLeaf * 0.2));
    basePx *= (1.0 + cursorGlow * 0.36);

    gl_PointSize = clamp((basePx * 165.0 / max(viewDist, 1.4)) * uPixelRatio, 2.5, 275.0 * uPixelRatio);
    gl_Position = clipPos;
  }
`;

export const flowerFragmentShader = /* glsl */ `
  uniform sampler2D uAtlas;
  uniform vec3 uFogColor;
  uniform float uFogDensity;

  varying float vSpriteIndex;
  varying float vAlpha;
  varying float vCursorGlow;
  varying float vHoverMix;
  varying float vFogDepth;
  varying float vRotation;
  varying float vIsLeaf;
  varying vec3 vColor;

  void main() {
    if (vAlpha <= 0.01) discard;

    vec2 centered = gl_PointCoord - 0.5;
    float c = cos(vRotation);
    float s = sin(vRotation);
    vec2 rotCoord = vec2(
      centered.x * c - centered.y * s,
      centered.x * s + centered.y * c
    ) + 0.5;

    vec2 cellUv = clamp(rotCoord, 0.02, 0.98);
    float idx = floor(vSpriteIndex + 0.5);
    float col = mod(idx, 4.0);
    float row = floor(idx / 4.0);
    vec2 atlasUv = vec2(
      (col + cellUv.x) * 0.25,
      1.0 - (row + cellUv.y) * 0.25
    );

    vec4 tex = texture2D(uAtlas, atlasUv);

    float r = length(centered) * 2.0;
    float orb = exp(-r * r * 3.4) * smoothstep(1.0, 0.15, r);

    float alpha = mix(tex.a, orb, vHoverMix * 0.85) * vAlpha;
    if (alpha <= 0.02) discard;

    vec3 petalColor = tex.rgb * vColor;
    vec3 particleColor = mix(vColor * 1.35, vec3(1.0, 0.93, 0.78), 0.55);
    vec3 color = mix(petalColor, particleColor, vHoverMix * 0.82);

    // Rich luminous golden glow near cursor and subtle petal shading
    vec3 glowTint = mix(vec3(1.0, 0.88, 0.58), vec3(0.68, 0.92, 0.38), vIsLeaf * 0.72);
    color += glowTint * (vCursorGlow * mix(0.92, 0.30, vIsLeaf));

    float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * vFogDepth * vFogDepth);
    color = mix(color, uFogColor, clamp(fogFactor, 0.0, 0.90));

    gl_FragColor = vec4(color, alpha);
  }
`;

export const dustVertexShader = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uAspect;
  uniform vec2 uMouse;
  uniform float uMouseActive;
  uniform float uHoverMix;
  uniform float uViewportHeight;

  attribute float aScale;
  attribute float aPhase;
  attribute vec3 aColor;

  varying float vAlpha;
  varying float vFogDepth;
  varying vec3 vColor;

  void main() {
    vColor = aColor;
    vec3 pos = position;

    pos.x += sin(uTime * 0.45 + aPhase * 6.28) * 0.7;
    pos.y += cos(uTime * 0.38 + aPhase * 4.13) * 0.55 + uHoverMix * 1.6;
    pos.z += sin(uTime * 0.31 + aPhase * 5.71) * 0.7;

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    float viewDist = -mvPos.z;
    vFogDepth = viewDist;

    vec4 clipPos = projectionMatrix * mvPos;
    float glowBoost = 0.0;
    if (clipPos.w > 0.05) {
      vec2 ndc = clipPos.xy / clipPos.w;
      vec2 delta = vec2((ndc.x - uMouse.x) * uAspect, ndc.y - uMouse.y);
      float dist = length(delta);
      float push = exp(-dist * 4.6) * uMouseActive * 0.09;
      vec2 dir = dist > 0.0001 ? delta / dist : vec2(0.0, 1.0);
      clipPos.xy += vec2(dir.x / max(uAspect, 0.2), dir.y) * push * clipPos.w;
      glowBoost = exp(-dist * 3.8) * uMouseActive;
    }

    float twinkle = 0.45 + 0.55 * sin(uTime * 1.7 + aPhase * 12.0);
    float nearFade = smoothstep(0.8, 3.2, viewDist);
    float farFade = 1.0 - smoothstep(48.0, 90.0, viewDist);
    vAlpha = twinkle * nearFade * farFade * (0.62 + uHoverMix * 0.35 + glowBoost * 0.42);

    float px = aScale * (uViewportHeight / 900.0) * (1.0 + glowBoost * 0.5);
    gl_PointSize = clamp((px * 24.0 / max(viewDist, 1.0)) * uPixelRatio, 1.0, 30.0 * uPixelRatio);
    gl_Position = clipPos;
  }
`;

export const dustFragmentShader = /* glsl */ `
  uniform sampler2D uDustTex;
  uniform vec3 uFogColor;
  uniform float uFogDensity;

  varying float vAlpha;
  varying float vFogDepth;
  varying vec3 vColor;

  void main() {
    if (vAlpha <= 0.01) discard;
    vec4 tex = texture2D(uDustTex, gl_PointCoord);
    float alpha = tex.a * vAlpha;
    if (alpha <= 0.01) discard;

    float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * vFogDepth * vFogDepth);
    vec3 color = mix(tex.rgb * vColor, uFogColor, clamp(fogFactor, 0.0, 0.9));
    gl_FragColor = vec4(color, alpha);
  }
`;

export const ValleyPostShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uSplitAmount: { value: 0.0014 },
    uVignette: { value: 0.42 },
    uNoiseStrength: { value: 0.024 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform float uSplitAmount;
    uniform float uVignette;
    uniform float uNoiseStrength;
    varying vec2 vUv;

    float hash12(vec2 p) {
      vec3 p3 = fract(vec3(p.xyx) * 0.1031);
      p3 += dot(p3, p3.yzx + 33.33);
      return fract((p3.x + p3.y) * p3.z);
    }

    void main() {
      vec2 dir = vUv - 0.5;
      float dist = length(dir);

      vec2 offset = dir * (uSplitAmount * (0.55 + dist * 1.45));
      float r = texture2D(tDiffuse, clamp(vUv + offset, 0.0, 1.0)).r;
      float g = texture2D(tDiffuse, vUv).g;
      float b = texture2D(tDiffuse, clamp(vUv - offset, 0.0, 1.0)).b;
      vec3 color = vec3(r, g, b);

      float grain = hash12(vUv * 950.0 + fract(uTime * 13.7) * 100.0) - 0.5;
      color += grain * uNoiseStrength;

      float vig = smoothstep(1.04 - uVignette * 0.42, 0.24, dist);
      color *= mix(0.28, 1.0, vig);

      gl_FragColor = vec4(color, 1.0);
    }
  `,
};

export const terrainVertexShader = /* glsl */ `
  varying vec3 vWorldPos;
  varying vec3 vNormalWorld;
  varying float vFogDepth;

  void main() {
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldPos = worldPos.xyz;
    vNormalWorld = normalize(mat3(modelMatrix) * normal);
    vec4 mvPos = viewMatrix * worldPos;
    vFogDepth = -mvPos.z;
    gl_Position = projectionMatrix * mvPos;
  }
`;

export const terrainFragmentShader = /* glsl */ `
  uniform vec3 uMoonDir;
  uniform vec3 uFogColor;
  uniform float uFogDensity;

  varying vec3 vWorldPos;
  varying vec3 vNormalWorld;
  varying float vFogDepth;

  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float noise2(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
      mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x),
      f.y
    );
  }

  void main() {
    vec2 uv = vWorldPos.xz;
    float n1 = noise2(uv * 0.28);
    float n2 = noise2(uv * 1.15);
    float moss = n1 * 0.65 + n2 * 0.35;

    // Velvety midnight moss & forest loam palette
    vec3 mossDark = vec3(0.018, 0.038, 0.022);
    vec3 mossMid = vec3(0.036, 0.072, 0.036);
    vec3 meadowDapple = vec3(0.055, 0.095, 0.044);

    vec3 baseCol = mix(mossDark, mossMid, smoothstep(0.25, 0.72, moss));
    baseCol = mix(baseCol, meadowDapple, smoothstep(0.65, 0.95, n2) * 0.5);

    // Soft cool silver moonlight rim across terrain hills
    vec3 N = normalize(vNormalWorld);
    vec3 L = normalize(uMoonDir);
    float moonLit = max(dot(N, L), 0.0);
    baseCol += vec3(0.024, 0.034, 0.042) * pow(moonLit, 1.5);

    float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * vFogDepth * vFogDepth);
    vec3 finalCol = mix(baseCol, uFogColor, clamp(fogFactor, 0.0, 0.96));

    gl_FragColor = vec4(finalCol, 1.0);
  }
`;

