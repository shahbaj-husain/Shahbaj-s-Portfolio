export const skyDomeVertexShader = /* glsl */ `
  varying vec3 vWorldDir;

  void main() {
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldDir = normalize(position);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

export const skyDomeFragmentShader = /* glsl */ `
  uniform vec3 uMoonDir;
  uniform vec3 uSunDir;
  uniform float uTime;

  varying vec3 vWorldDir;

  float hash31(vec3 p) {
    p = fract(p * 0.1031);
    p += dot(p, p.yzx + 33.33);
    return fract((p.x + p.y) * p.z);
  }

  float noise3D(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);

    return mix(
      mix(
        mix(hash31(i + vec3(0, 0, 0)), hash31(i + vec3(1, 0, 0)), f.x),
        mix(hash31(i + vec3(0, 1, 0)), hash31(i + vec3(1, 1, 0)), f.x),
        f.y
      ),
      mix(
        mix(hash31(i + vec3(0, 0, 1)), hash31(i + vec3(1, 0, 1)), f.x),
        mix(hash31(i + vec3(0, 1, 1)), hash31(i + vec3(1, 1, 1)), f.x),
        f.y
      ),
      f.z
    );
  }

  float fbm(vec3 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * noise3D(p);
      p = p * 2.05 + vec3(1.7, 9.2, 4.3);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec3 dir = normalize(vWorldDir);
    float elev = clamp(dir.y, -0.2, 1.0);

    // Natural midnight sky palette: deep obsidian-indigo zenith -> twilight slate -> misty forest horizon
    vec3 zenithCol = vec3(0.012, 0.020, 0.042);
    vec3 midSkyCol = vec3(0.028, 0.048, 0.078);
    vec3 horizonCol = vec3(0.036, 0.056, 0.052);

    vec3 sky = mix(horizonCol, midSkyCol, smoothstep(-0.02, 0.24, elev));
    sky = mix(sky, zenithCol, smoothstep(0.20, 0.78, elev));

    // Faint organic Milky Way band sweeping softly across the night sky
    float bandAxis = dot(dir, normalize(vec3(0.35, 0.42, -0.84)));
    float bandMask = exp(-bandAxis * bandAxis * 12.0) * smoothstep(0.02, 0.35, elev);
    float dust = fbm(dir * 4.5 + vec3(0.0, uTime * 0.002, 0.0));
    float rift = smoothstep(0.38, 0.76, dust);
    vec3 milkyTint = vec3(0.075, 0.105, 0.165);
    sky += milkyTint * bandMask * rift * 0.52;

    // Very subtle high-altitude nocturnal mist wisps
    float mist = fbm(vec3(dir.x * 3.2 + uTime * 0.004, dir.y * 5.0, dir.z * 3.2));
    sky += vec3(0.025, 0.040, 0.050) * smoothstep(0.45, 0.85, mist) * smoothstep(0.35, 0.0, elev) * 0.55;

    // Soft atmospheric moonlight scattering biased toward the lit side of the Half Moon
    vec3 glowCenter = normalize(normalize(uMoonDir) + normalize(uSunDir) * 0.16);
    float moonDot = max(dot(dir, glowCenter), 0.0);
    float haloWide = pow(moonDot, 11.0) * 0.10;
    float haloNear = pow(moonDot, 85.0) * 0.24;
    sky += vec3(0.78, 0.85, 0.95) * haloWide;
    sky += vec3(0.96, 0.94, 0.88) * haloNear;

    gl_FragColor = vec4(sky, 1.0);
  }
`;

export const starVertexShader = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uViewportHeight;

  attribute float aSize;
  attribute float aPhase;
  attribute float aTwinkleSpeed;
  attribute vec3 aColor;

  varying float vAlpha;
  varying vec3 vColor;

  void main() {
    vColor = aColor;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPos;

    // Fade stars gently near the horizon mist
    float elev = normalize(position).y;
    float horizonFade = smoothstep(0.02, 0.18, elev);

    // Subtle atmospheric scintillation (natural gentle shimmer, never strobe)
    float twinkle = 0.74 + 0.26 * sin(uTime * aTwinkleSpeed + aPhase * 6.2831);
    vAlpha = horizonFade * twinkle;

    gl_PointSize = clamp(aSize * (uViewportHeight / 900.0) * uPixelRatio, 1.0, 7.5 * uPixelRatio);
  }
`;

export const starFragmentShader = /* glsl */ `
  varying float vAlpha;
  varying vec3 vColor;

  void main() {
    if (vAlpha <= 0.01) discard;
    vec2 c = gl_PointCoord - 0.5;
    float d = length(c) * 2.0;
    if (d > 1.0) discard;

    // Crisp bright star core + soft atmospheric airy disk
    float core = exp(-d * d * 9.5);
    float halo = exp(-d * d * 2.8) * 0.35;
    float alpha = (core + halo) * vAlpha;

    gl_FragColor = vec4(vColor, alpha);
  }
`;

export const meteorVertexShader = /* glsl */ `
  attribute float aProgress;
  varying float vProgress;

  void main() {
    vProgress = aProgress;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const meteorFragmentShader = /* glsl */ `
  uniform float uOpacity;
  uniform vec3 uColor;
  varying float vProgress;

  void main() {
    // vProgress: 0 = fading tail, 1 = bright leading meteor head
    float tail = pow(clamp(vProgress, 0.0, 1.0), 2.4);
    float head = smoothstep(0.88, 1.0, vProgress) * 0.65;
    float alpha = (tail + head) * uOpacity;
    if (alpha <= 0.005) discard;

    vec3 col = mix(uColor * 0.7, vec3(1.0, 0.98, 0.92), smoothstep(0.75, 1.0, vProgress));
    gl_FragColor = vec4(col, alpha);
  }
`;

export const moonVertexShader = /* glsl */ `
  varying vec3 vNormalWorld;
  varying vec3 vLocalPos;
  varying vec3 vViewDir;

  void main() {
    vLocalPos = normalize(position);
    vNormalWorld = normalize(mat3(modelMatrix) * normal);
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vViewDir = normalize(cameraPosition - worldPos.xyz);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

export const moonFragmentShader = /* glsl */ `
  uniform vec3 uSunDir;
  uniform float uTime;

  varying vec3 vNormalWorld;
  varying vec3 vLocalPos;
  varying vec3 vViewDir;

  float hash31(vec3 p) {
    p = fract(p * 0.1031);
    p += dot(p, p.yzx + 33.33);
    return fract((p.x + p.y) * p.z);
  }

  float noise3D(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(
        mix(hash31(i + vec3(0, 0, 0)), hash31(i + vec3(1, 0, 0)), f.x),
        mix(hash31(i + vec3(0, 1, 0)), hash31(i + vec3(1, 1, 0)), f.x),
        f.y
      ),
      mix(
        mix(hash31(i + vec3(0, 0, 1)), hash31(i + vec3(1, 0, 1)), f.x),
        mix(hash31(i + vec3(0, 1, 1)), hash31(i + vec3(1, 1, 1)), f.x),
        f.y
      ),
      f.z
    );
  }

  float fbm(vec3 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 5; i++) {
      v += a * noise3D(p);
      p = p * 2.12 + vec3(2.3, 7.1, 4.9);
      a *= 0.5;
    }
    return v;
  }

  // Procedural crater field using cellular ridges
  float craterLayer(vec3 p, float scale) {
    vec3 sp = p * scale;
    vec3 i = floor(sp);
    vec3 f = fract(sp);
    float minDist = 1.0;
    for (int z = -1; z <= 1; z++) {
      for (int y = -1; y <= 1; y++) {
        for (int x = -1; x <= 1; x++) {
          vec3 nb = vec3(float(x), float(y), float(z));
          vec3 cell = i + nb;
          vec3 rnd = vec3(
            hash31(cell + vec3(1.1, 2.3, 3.7)),
            hash31(cell + vec3(4.5, 5.9, 6.1)),
            hash31(cell + vec3(7.3, 8.7, 9.2))
          );
          vec3 diff = nb + rnd - f;
          minDist = min(minDist, length(diff));
        }
      }
    }
    // Raised crater rim and sunken basin
    float basin = smoothstep(0.08, 0.34, minDist);
    float rim = exp(-pow((minDist - 0.34) * 9.0, 2.0)) * 0.35;
    return basin + rim;
  }

  void main() {
    vec3 N = normalize(vNormalWorld);
    vec3 L = normalize(uSunDir);
    vec3 V = normalize(vViewDir);

    // Subtle slow libration / surface coordinate
    vec3 p = normalize(vLocalPos);
    float maria = fbm(p * 2.8 + vec3(0.4, -0.2, 0.7));
    float highlands = fbm(p * 8.5);
    float cratersLarge = craterLayer(p, 4.5);
    float cratersFine = craterLayer(p, 11.5);

    // Lunar regolith albedo: warm silver-cream highlands & slate-taupe maria
    vec3 regolithLight = vec3(0.76, 0.73, 0.67);
    vec3 regolithMaria = vec3(0.38, 0.37, 0.36);
    float mariaMask = smoothstep(0.42, 0.66, maria);
    vec3 albedo = mix(regolithMaria, regolithLight, mariaMask);
    albedo *= 0.84 + highlands * 0.24;
    albedo *= 0.85 + cratersLarge * 0.18 + cratersFine * 0.10;

    // Grazing micro-bump normal perturbation along craters for crisp terminator relief
    float microRelief = (cratersLarge * 0.65 + cratersFine * 0.35) - 0.85;
    float ndotl = dot(N, L) + microRelief * 0.14;

    // Realistic Lommel-Seeliger / Oren-Nayar style lunar scattering (sharp half-moon terminator)
    float diffuse = smoothstep(-0.04, 0.18, ndotl) * pow(max(ndotl, 0.0), 0.72);

    // Subtle cool blue-silver earthshine + nocturnal sky foreground veil on the unlit half
    float earthshine = 0.052 * (0.7 + 0.3 * mariaMask);
    vec3 litColor = albedo * vec3(1.0, 0.96, 0.90) * diffuse * 0.90;
    vec3 darkColor = albedo * vec3(0.46, 0.58, 0.82) * earthshine + vec3(0.024, 0.040, 0.064);

    // Subtle atmospheric limb glow on the lit edge
    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.0);
    vec3 rimGlow = vec3(0.86, 0.90, 0.98) * fresnel * smoothstep(-0.04, 0.35, ndotl) * 0.14;

    vec3 finalColor = litColor + darkColor + rimGlow;
    gl_FragColor = vec4(finalColor, 1.0);
  }
`;

export const planetVertexShader = /* glsl */ `
  varying vec3 vNormalWorld;
  varying vec3 vLocalPos;
  varying vec3 vViewDir;

  void main() {
    vLocalPos = normalize(position);
    vNormalWorld = normalize(mat3(modelMatrix) * normal);
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vViewDir = normalize(cameraPosition - worldPos.xyz);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

export const planetFragmentShader = /* glsl */ `
  uniform vec3 uSunDir;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform vec3 uAtmoColor;
  uniform float uTime;

  varying vec3 vNormalWorld;
  varying vec3 vLocalPos;
  varying vec3 vViewDir;

  float hash31(vec3 p) {
    p = fract(p * 0.1031);
    p += dot(p, p.yzx + 33.33);
    return fract((p.x + p.y) * p.z);
  }

  float noise3D(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(
        mix(hash31(i + vec3(0, 0, 0)), hash31(i + vec3(1, 0, 0)), f.x),
        mix(hash31(i + vec3(0, 1, 0)), hash31(i + vec3(1, 1, 0)), f.x),
        f.y
      ),
      mix(
        mix(hash31(i + vec3(0, 0, 1)), hash31(i + vec3(1, 0, 1)), f.x),
        mix(hash31(i + vec3(0, 1, 1)), hash31(i + vec3(1, 1, 1)), f.x),
        f.y
      ),
      f.z
    );
  }

  void main() {
    vec3 N = normalize(vNormalWorld);
    vec3 L = normalize(uSunDir);
    vec3 V = normalize(vViewDir);

    // Subtle atmospheric latitude bands + gentle drift
    float turb = noise3D(vLocalPos * 5.0 + vec3(uTime * 0.015, 0.0, 0.0));
    float band = sin(vLocalPos.y * 16.0 + turb * 2.4) * 0.5 + 0.5;
    vec3 surface = mix(uColorA, uColorB, band);

    float ndotl = max(dot(N, L), 0.0);
    float lit = pow(ndotl, 0.85);
    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.2);

    vec3 color = surface * (lit * 0.92 + 0.03) + uAtmoColor * fresnel * (0.12 + lit * 0.35);
    gl_FragColor = vec4(color, 1.0);
  }
`;

export const ringVertexShader = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vWorldPos;

  void main() {
    vUv = uv;
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldPos = worldPos.xyz;
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

export const ringFragmentShader = /* glsl */ `
  uniform vec3 uPlanetCenter;
  uniform vec3 uSunDir;
  uniform float uPlanetRadius;

  varying vec2 vUv;
  varying vec3 vWorldPos;

  void main() {
    vec2 centered = (vUv - 0.5) * 2.0;
    float r = length(centered);
    if (r < 0.44 || r > 0.98) discard;

    // Concentric Cassini-style ring bands
    float band1 = smoothstep(0.44, 0.50, r) * (1.0 - smoothstep(0.68, 0.72, r));
    float band2 = smoothstep(0.75, 0.78, r) * (1.0 - smoothstep(0.92, 0.98, r));
    float fineRipples = 0.75 + 0.25 * sin(r * 95.0);
    float alpha = (band1 * 0.52 + band2 * 0.36) * fineRipples;
    if (alpha <= 0.02) discard;

    // Natural planetary shadow cast across the back of the ring
    vec3 rel = vWorldPos - uPlanetCenter;
    vec3 L = normalize(uSunDir);
    float proj = dot(rel, L);
    float perpDist = length(rel - L * proj);
    float inShadow = (proj < 0.0) ? (1.0 - smoothstep(uPlanetRadius * 0.85, uPlanetRadius * 1.08, perpDist)) : 0.0;

    vec3 ringCol = mix(vec3(0.86, 0.80, 0.68), vec3(0.68, 0.72, 0.82), smoothstep(0.5, 0.95, r));
    ringCol *= mix(1.0, 0.14, inShadow);

    gl_FragColor = vec4(ringCol, alpha * 0.85);
  }
`;

