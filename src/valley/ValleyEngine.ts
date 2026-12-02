import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import {
  createBotanicalAtlasTexture,
  createCometTexture,
  createDustTexture,
  createLightRayTexture,
} from './proceduralTextures';
import {
  dustFragmentShader,
  dustVertexShader,
  flowerFragmentShader,
  flowerVertexShader,
  terrainFragmentShader,
  terrainVertexShader,
  ValleyPostShader,
} from './valleyShaders';
import {
  meteorFragmentShader,
  meteorVertexShader,
  moonFragmentShader,
  moonVertexShader,
  planetFragmentShader,
  planetVertexShader,
  ringFragmentShader,
  ringVertexShader,
  skyDomeFragmentShader,
  skyDomeVertexShader,
  starFragmentShader,
  starVertexShader,
} from './skyShaders';
import { audioStore } from './ValleyAudio';

// Pre-allocated math helpers outside render loop (zero GC in tick)
const _camPos = new THREE.Vector3();
const _lookAtPos = new THREE.Vector3();
const _tangent = new THREE.Vector3();
const _right = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);
const _camUp = new THREE.Vector3();
const _skyDir = new THREE.Vector3();
const _rotatedSun = new THREE.Vector3();
const _rotatedPlanetPos = new THREE.Vector3();
const _meteorStart = new THREE.Vector3();
const _meteorEnd = new THREE.Vector3();
const _meteorPt = new THREE.Vector3();

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function fbm2D(x: number, z: number): number {
  const s1 = Math.sin(x * 0.045) * Math.cos(z * 0.045) * 1.4;
  const s2 = Math.sin(x * 0.11 + 1.7) * Math.sin(z * 0.095 - 0.8) * 0.65;
  const s3 = Math.cos((x + z) * 0.025) * 2.1;
  return s1 + s2 + s3;
}

interface ShootingStar {
  line: THREE.Line;
  material: THREE.ShaderMaterial;
  active: boolean;
  age: number;
  duration: number;
  cooldown: number;
  origin: THREE.Vector3;
  velocity: THREE.Vector3;
}

export class Valley {
  private mountTarget: HTMLElement;
  private onLoaded: () => void;
  private onIntroDone: () => void;

  private isSoftwareGl: boolean;
  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private postPass: ShaderPass | null = null;

  private curve!: THREE.CatmullRomCurve3;
  private curveSamples: THREE.Vector3[] = [];

  private skyGroup!: THREE.Group;
  private meteorGroup!: THREE.Group;
  private skyDomeMaterial!: THREE.ShaderMaterial;
  private starMaterial!: THREE.ShaderMaterial;
  private moonMesh!: THREE.Mesh;
  private moonMaterial!: THREE.ShaderMaterial;
  private baseMoonDir = new THREE.Vector3();
  private baseSunDir = new THREE.Vector3();
  private baseCamYaw = 0;
  private ringedPlanetMesh!: THREE.Mesh;
  private ringedPlanetMat!: THREE.ShaderMaterial;
  private ringMat!: THREE.ShaderMaterial;
  private ringedPlanetLocalPos = new THREE.Vector3();
  private distantPlanetMesh!: THREE.Mesh;
  private distantPlanetMat!: THREE.ShaderMaterial;
  private cometSprite: THREE.Sprite | null = null;
  private cometBaseDir = new THREE.Vector3();
  private shootingStars: ShootingStar[] = [];

  private terrainMaterial!: THREE.ShaderMaterial;
  private foliageMaterial!: THREE.ShaderMaterial;
  private flowerMaterial!: THREE.ShaderMaterial;
  private dustMaterial!: THREE.ShaderMaterial;
  private lightRays: { sprite: THREE.Sprite; baseOpacity: number; phase: number }[] = [];

  private disposables: { dispose: () => void }[] = [];

  private clock = new THREE.Clock();
  private frameId = 0;
  private disposed = false;

  // Scroller & camera state
  private scrollTarget = 0.02;
  private scrollCurrent = 0.02;
  private prevScroll = 0.02;
  private touchLastY = 0;
  private isTouching = false;

  // Mouse interaction state
  private mouseTarget = new THREE.Vector2(0.26, -0.28);
  private mouseCurrent = new THREE.Vector2(0.26, -0.28);
  private mouseActiveTarget = 0.85;
  private mouseActiveCurrent = 0.85;

  // Intro & hover transitions
  private introProgress = 0;
  private introReported = false;
  private hoverTarget = 0;
  private hoverCurrent = 0;
  private prefersReducedMotion = false;

  // Bound event listeners
  private boundResize: () => void;
  private boundWheel: (e: WheelEvent) => void;
  private boundPointerMove: (e: PointerEvent) => void;
  private boundPointerLeave: () => void;
  private boundTouchStart: (e: TouchEvent) => void;
  private boundTouchMove: (e: TouchEvent) => void;
  private boundTouchEnd: () => void;
  private boundContextLost: (e: Event) => void;

  constructor(
    container: HTMLElement,
    onLoaded: () => void,
    onIntroDone: () => void
  ) {
    this.mountTarget =
      container.querySelector<HTMLElement>('.js-canvas-container') || container;
    this.onLoaded = onLoaded;
    this.onIntroDone = onIntroDone;
    this.isSoftwareGl = detectSoftwareWebGL();
    this.prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    this.boundResize = this.handleResize.bind(this);
    this.boundWheel = this.handleWheel.bind(this);
    this.boundPointerMove = this.handlePointerMove.bind(this);
    this.boundPointerLeave = this.handlePointerLeave.bind(this);
    this.boundTouchStart = this.handleTouchStart.bind(this);
    this.boundTouchMove = this.handleTouchMove.bind(this);
    this.boundTouchEnd = this.handleTouchEnd.bind(this);
    this.boundContextLost = (e: Event) => e.preventDefault();

    this.init();
  }

  private init(): void {
    const width = Math.max(this.mountTarget.clientWidth, window.innerWidth, 1);
    const height = Math.max(this.mountTarget.clientHeight, window.innerHeight, 1);

    this.scene = new THREE.Scene();
    const fogColor = new THREE.Color(0x09120c);
    this.scene.background = fogColor;
    const fogDensity = 0.0112;
    this.scene.fog = new THREE.FogExp2(fogColor.getHex(), fogDensity);

    this.camera = new THREE.PerspectiveCamera(60, width / height, 0.25, 260);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
      alpha: false,
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.26;
    this.renderer.setClearColor(0x09120c, 1);
    const pixelRatio = this.isSoftwareGl
      ? 1
      : Math.min(window.devicePixelRatio || 1, 2);
    this.renderer.setPixelRatio(pixelRatio);
    this.renderer.setSize(width, height);

    this.renderer.domElement.addEventListener(
      'webglcontextlost',
      this.boundContextLost,
      false
    );
    this.mountTarget.innerHTML = '';
    this.mountTarget.appendChild(this.renderer.domElement);

    this.buildCameraSpline();
    this.buildNightSky(pixelRatio, height);
    this.buildValleyTerrain(fogColor, fogDensity);
    this.buildFoliageAndFlowers(pixelRatio, width / height, height, fogColor, fogDensity);
    this.buildDustParticles(pixelRatio, width / height, height, fogColor, fogDensity);
    this.buildLightRays();

    if (!this.isSoftwareGl) {
      this.composer = new EffectComposer(this.renderer);
      const renderPass = new RenderPass(this.scene, this.camera);
      this.composer.addPass(renderPass);

      this.bloomPass = new UnrealBloomPass(
        new THREE.Vector2(width, height),
        0.44,
        0.65,
        0.56 // keep crisp petal details & moon craters while softly blooming glowing flowers
      );
      this.composer.addPass(this.bloomPass);

      this.postPass = new ShaderPass(ValleyPostShader);
      this.composer.addPass(this.postPass);

      this.renderer.compile(this.scene, this.camera);
    }

    window.addEventListener('resize', this.boundResize);
    window.addEventListener('wheel', this.boundWheel, { passive: true });
    window.addEventListener('pointermove', this.boundPointerMove, { passive: true });
    window.addEventListener('pointerleave', this.boundPointerLeave);
    window.addEventListener('touchstart', this.boundTouchStart, { passive: true });
    window.addEventListener('touchmove', this.boundTouchMove, { passive: true });
    window.addEventListener('touchend', this.boundTouchEnd, { passive: true });

    this.updateCameraPose(0);
    window.requestAnimationFrame(() => {
      if (!this.disposed) {
        this.onLoaded();
      }
    });

    this.tick();
  }

  private buildCameraSpline(): void {
    const waypoints: THREE.Vector3[] = [];
    const numPts = 16;
    for (let i = 0; i < numPts; i++) {
      const theta = (i / numPts) * Math.PI * 2;
      const r = 72 + Math.sin(theta * 2.0) * 14 + Math.cos(theta * 3.0) * 9;
      const x = Math.cos(theta) * r;
      const z = Math.sin(theta) * r;
      const y = 3.0 + Math.sin(theta * 3.0 + 0.5) * 1.4 + Math.cos(theta * 2.0) * 0.8;
      waypoints.push(new THREE.Vector3(x, y, z));
    }
    this.curve = new THREE.CatmullRomCurve3(waypoints, true, 'catmullrom', 0.5);

    const sampleCount = 160;
    for (let i = 0; i < sampleCount; i++) {
      this.curveSamples.push(this.curve.getPointAt(i / sampleCount));
    }
  }

  /**
   * Builds the night sky: midnight-indigo dome with subtle Milky Way mist,
   * a larger 3D cratered Half Moon, two naturally lit distant planets (one ringed),
   * twinkling starfield, drifting comet, and sporadic shooting stars.
   */
  private buildNightSky(pixelRatio: number, viewportHeight: number): void {
    this.skyGroup = new THREE.Group();
    this.scene.add(this.skyGroup);

    this.meteorGroup = new THREE.Group();
    this.scene.add(this.meteorGroup);

    const initCam = this.curve.getPointAt(0.02);
    const initLook = this.curve.getPointAt(0.042);
    const initFwd = new THREE.Vector3().subVectors(initLook, initCam).normalize();
    const initRight = new THREE.Vector3().crossVectors(initFwd, _up).normalize();
    this.curve.getTangentAt(0.02, _tangent);
    this.baseCamYaw = Math.atan2(_tangent.x, _tangent.z);

    const moonDir = new THREE.Vector3()
      .copy(initFwd)
      .addScaledVector(initRight, -0.22)
      .addScaledVector(_up, 0.36)
      .normalize();
    this.baseMoonDir.copy(moonDir);

    // Shared natural sunlight vector perpendicular to view direction -> creates a true Half Moon
    const sunDir = new THREE.Vector3()
      .copy(initRight)
      .multiplyScalar(0.95)
      .addScaledVector(_up, 0.24)
      .addScaledVector(initFwd, 0.14)
      .normalize();
    this.baseSunDir.copy(sunDir);

    // 1. Atmospheric Sky Dome
    const skyGeo = new THREE.SphereGeometry(225, 48, 32);
    this.skyDomeMaterial = new THREE.ShaderMaterial({
      uniforms: {
        uMoonDir: { value: moonDir.clone() },
        uSunDir: { value: sunDir.clone() },
        uTime: { value: 0 },
      },
      vertexShader: skyDomeVertexShader,
      fragmentShader: skyDomeFragmentShader,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    });
    const skyDome = new THREE.Mesh(skyGeo, this.skyDomeMaterial);
    skyDome.renderOrder = -20;
    skyDome.frustumCulled = false;
    this.skyGroup.add(skyDome);
    this.disposables.push(skyGeo, this.skyDomeMaterial);

    // 2. Twinkling Starfield (~2,800 stars, rendered before moon & planets so bodies occlude stars behind them)
    const starCount = 2800;
    const starPos = new Float32Array(starCount * 3);
    const starSizes = new Float32Array(starCount);
    const starPhases = new Float32Array(starCount);
    const starSpeeds = new Float32Array(starCount);
    const starColors = new Float32Array(starCount * 3);

    const starPalette = [
      new THREE.Color('#f7f4ec'),
      new THREE.Color('#dce8ff'),
      new THREE.Color('#ffe7c4'),
      new THREE.Color('#b8d0ff'),
    ];

    for (let i = 0; i < starCount; i++) {
      const u = Math.random();
      const v = Math.random();
      const theta = u * Math.PI * 2;
      const cosPhi = -0.04 + Math.pow(v, 0.72) * 1.04;
      const sinPhi = Math.sqrt(Math.max(0, 1 - cosPhi * cosPhi));
      const r = 205;

      starPos[i * 3] = Math.cos(theta) * sinPhi * r;
      starPos[i * 3 + 1] = cosPhi * r;
      starPos[i * 3 + 2] = Math.sin(theta) * sinPhi * r;

      const mag = Math.pow(Math.random(), 3.2);
      starSizes[i] = 1.4 + mag * 3.8;
      starPhases[i] = Math.random();
      starSpeeds[i] = 0.35 + Math.random() * 0.95;

      const col = starPalette[Math.floor(Math.random() * starPalette.length)];
      const dim = 0.52 + mag * 0.48;
      starColors[i * 3] = col.r * dim;
      starColors[i * 3 + 1] = col.g * dim;
      starColors[i * 3 + 2] = col.b * dim;
    }

    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    starGeo.setAttribute('aSize', new THREE.BufferAttribute(starSizes, 1));
    starGeo.setAttribute('aPhase', new THREE.BufferAttribute(starPhases, 1));
    starGeo.setAttribute('aTwinkleSpeed', new THREE.BufferAttribute(starSpeeds, 1));
    starGeo.setAttribute('aColor', new THREE.BufferAttribute(starColors, 3));

    this.starMaterial = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: pixelRatio },
        uViewportHeight: { value: viewportHeight },
      },
      vertexShader: starVertexShader,
      fragmentShader: starFragmentShader,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: false,
    });

    const stars = new THREE.Points(starGeo, this.starMaterial);
    stars.renderOrder = -18;
    stars.frustumCulled = false;
    this.skyGroup.add(stars);
    this.disposables.push(starGeo, this.starMaterial);

    // 3. Larger 3D Cratered Half Moon + Soft Subtle Halo Behind It
    const moonRadius = 15.2;
    const moonGeo = new THREE.SphereGeometry(moonRadius, 64, 48);
    this.moonMaterial = new THREE.ShaderMaterial({
      uniforms: {
        uSunDir: { value: sunDir.clone() },
        uTime: { value: 0 },
      },
      vertexShader: moonVertexShader,
      fragmentShader: moonFragmentShader,
      depthWrite: true,
      fog: false,
    });
    this.moonMesh = new THREE.Mesh(moonGeo, this.moonMaterial);
    this.moonMesh.position.copy(moonDir).multiplyScalar(182);
    this.moonMesh.renderOrder = -15;
    this.moonMesh.frustumCulled = false;
    this.skyGroup.add(this.moonMesh);
    this.disposables.push(moonGeo, this.moonMaterial);

    // Subtle soft atmospheric halo sprite behind the lit half of the moon
    const haloTex = createDustTexture();
    this.disposables.push(haloTex);
    const haloMat = new THREE.SpriteMaterial({
      map: haloTex,
      color: 0xdce4f4,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: false,
    });
    const moonHalo = new THREE.Sprite(haloMat);
    moonHalo.position.copy(moonDir).multiplyScalar(186).addScaledVector(sunDir, 3.2);
    moonHalo.scale.set(52, 52, 1);
    moonHalo.renderOrder = -16;
    this.skyGroup.add(moonHalo);
    this.disposables.push(haloMat);

    // 4. Distant Ringed Gas Giant Planet (Saturn-inspired, clearly framed above right valley hills)
    const ringedDir = new THREE.Vector3()
      .copy(initFwd)
      .addScaledVector(initRight, 0.34)
      .addScaledVector(_up, 0.40)
      .normalize();
    this.ringedPlanetLocalPos.copy(ringedDir).multiplyScalar(176);

    const ringedRadius = 5.4;
    const ringedGeo = new THREE.SphereGeometry(ringedRadius, 48, 32);
    this.ringedPlanetMat = new THREE.ShaderMaterial({
      uniforms: {
        uSunDir: { value: sunDir.clone() },
        uColorA: { value: new THREE.Color('#d2ba92') },
        uColorB: { value: new THREE.Color('#968066') },
        uAtmoColor: { value: new THREE.Color('#f5e4c8') },
        uTime: { value: 0 },
      },
      vertexShader: planetVertexShader,
      fragmentShader: planetFragmentShader,
      depthWrite: true,
      fog: false,
    });
    this.ringedPlanetMesh = new THREE.Mesh(ringedGeo, this.ringedPlanetMat);
    this.ringedPlanetMesh.position.copy(this.ringedPlanetLocalPos);
    this.ringedPlanetMesh.rotation.z = 0.36;
    this.ringedPlanetMesh.renderOrder = -15;
    this.ringedPlanetMesh.frustumCulled = false;
    this.skyGroup.add(this.ringedPlanetMesh);
    this.disposables.push(ringedGeo, this.ringedPlanetMat);

    // Tilted planetary ring with realistic planetary shadow
    const ringGeo = new THREE.PlaneGeometry(ringedRadius * 4.5, ringedRadius * 4.5);
    this.ringMat = new THREE.ShaderMaterial({
      uniforms: {
        uPlanetCenter: { value: this.ringedPlanetLocalPos.clone() },
        uSunDir: { value: sunDir.clone() },
        uPlanetRadius: { value: ringedRadius },
      },
      vertexShader: ringVertexShader,
      fragmentShader: ringFragmentShader,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      fog: false,
    });
    const ringMesh = new THREE.Mesh(ringGeo, this.ringMat);
    ringMesh.position.copy(this.ringedPlanetLocalPos);
    ringMesh.rotation.set(Math.PI * 0.38, 0.25, 0.36);
    ringMesh.renderOrder = -14;
    ringMesh.frustumCulled = false;
    this.skyGroup.add(ringMesh);
    this.disposables.push(ringGeo, this.ringMat);

    // 5. Second Distant Cool Sapphire Twilight Planet (upper-left sky above ridge)
    const distantDir = new THREE.Vector3()
      .copy(initFwd)
      .addScaledVector(initRight, -0.70)
      .addScaledVector(_up, 0.38)
      .normalize();

    const distantGeo = new THREE.SphereGeometry(3.4, 36, 24);
    this.distantPlanetMat = new THREE.ShaderMaterial({
      uniforms: {
        uSunDir: { value: sunDir.clone() },
        uColorA: { value: new THREE.Color('#a4c2e8') },
        uColorB: { value: new THREE.Color('#5f7ea8') },
        uAtmoColor: { value: new THREE.Color('#d4e6ff') },
        uTime: { value: 0 },
      },
      vertexShader: planetVertexShader,
      fragmentShader: planetFragmentShader,
      depthWrite: true,
      fog: false,
    });
    this.distantPlanetMesh = new THREE.Mesh(distantGeo, this.distantPlanetMat);
    this.distantPlanetMesh.position.copy(distantDir).multiplyScalar(180);
    this.distantPlanetMesh.renderOrder = -15;
    this.distantPlanetMesh.frustumCulled = false;
    this.skyGroup.add(this.distantPlanetMesh);
    this.disposables.push(distantGeo, this.distantPlanetMat);

    // 6. Subtle Distant Comet drifting gently in upper-right sky
    const cometTex = createCometTexture();
    this.disposables.push(cometTex);
    const cometMat = new THREE.SpriteMaterial({
      map: cometTex,
      color: 0xffffff,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: false,
    });
    this.cometBaseDir
      .copy(initFwd)
      .addScaledVector(initRight, 0.64)
      .addScaledVector(_up, 0.46)
      .normalize();
    this.cometSprite = new THREE.Sprite(cometMat);
    this.cometSprite.position.copy(this.cometBaseDir).multiplyScalar(172);
    this.cometSprite.scale.set(15, 7.5, 1);
    cometMat.rotation = -0.38;
    this.cometSprite.renderOrder = -13;
    this.skyGroup.add(this.cometSprite);
    this.disposables.push(cometMat);

    // 7. Occasional Natural Shooting Stars (mounted to non-rotated meteorGroup)
    const segments = 14;
    for (let m = 0; m < 2; m++) {
      const pts = new Float32Array((segments + 1) * 3);
      const progress = new Float32Array(segments + 1);
      for (let s = 0; s <= segments; s++) {
        progress[s] = s / segments;
      }
      const mGeo = new THREE.BufferGeometry();
      mGeo.setAttribute('position', new THREE.BufferAttribute(pts, 3));
      mGeo.setAttribute('aProgress', new THREE.BufferAttribute(progress, 1));

      const mMat = new THREE.ShaderMaterial({
        uniforms: {
          uOpacity: { value: 0 },
          uColor: { value: new THREE.Color('#dbe8ff') },
        },
        vertexShader: meteorVertexShader,
        fragmentShader: meteorFragmentShader,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        fog: false,
      });

      const line = new THREE.Line(mGeo, mMat);
      line.renderOrder = -12;
      line.frustumCulled = false;
      line.visible = false;
      this.meteorGroup.add(line);
      this.disposables.push(mGeo, mMat);

      this.shootingStars.push({
        line,
        material: mMat,
        active: false,
        age: 0,
        duration: 1.0,
        cooldown: 3.5 + m * 6.5,
        origin: new THREE.Vector3(),
        velocity: new THREE.Vector3(),
      });
    }
  }

  private updateNightSky(delta: number, elapsed: number): void {
    this.skyGroup.position.copy(this.camera.position);
    this.meteorGroup.position.copy(this.camera.position);

    // Track spline tangent azimuth so the Half Moon & planets stay smoothly framed above the valley
    const t = ((this.scrollCurrent % 1) + 1) % 1;
    this.curve.getTangentAt(t, _tangent);
    const curYaw = Math.atan2(_tangent.x, _tangent.z);
    const rawDiff = curYaw - this.baseCamYaw;
    const skyYaw = Math.atan2(Math.sin(rawDiff), Math.cos(rawDiff)) * 0.88;
    this.skyGroup.rotation.y = skyYaw;

    _rotatedSun.copy(this.baseSunDir).applyAxisAngle(_up, skyYaw);
    this.skyDomeMaterial.uniforms.uTime.value = elapsed;
    this.starMaterial.uniforms.uTime.value = elapsed;
    this.moonMaterial.uniforms.uTime.value = elapsed;
    this.moonMaterial.uniforms.uSunDir.value.copy(_rotatedSun);
    this.ringedPlanetMat.uniforms.uTime.value = elapsed;
    this.ringedPlanetMat.uniforms.uSunDir.value.copy(_rotatedSun);
    this.distantPlanetMat.uniforms.uTime.value = elapsed;
    this.distantPlanetMat.uniforms.uSunDir.value.copy(_rotatedSun);
    this.ringMat.uniforms.uSunDir.value.copy(_rotatedSun);

    // Keep ring shadow center synchronized in world space
    _rotatedPlanetPos
      .copy(this.ringedPlanetLocalPos)
      .applyAxisAngle(_up, skyYaw)
      .add(this.skyGroup.position);
    this.ringMat.uniforms.uPlanetCenter.value.copy(_rotatedPlanetPos);

    if (this.terrainMaterial) {
      this.terrainMaterial.uniforms.uMoonDir.value
        .copy(this.baseMoonDir)
        .applyAxisAngle(_up, skyYaw);
    }

    if (!this.prefersReducedMotion) {
      // Smooth subtle celestial rotation
      this.moonMesh.rotation.y = elapsed * 0.004;
      this.ringedPlanetMesh.rotation.y = elapsed * 0.018;
      this.distantPlanetMesh.rotation.y = elapsed * 0.014;

      // Gentle slow comet drift
      if (this.cometSprite) {
        const drift = Math.sin(elapsed * 0.015) * 0.04;
        _skyDir
          .copy(this.cometBaseDir)
          .set(
            this.cometBaseDir.x + drift,
            this.cometBaseDir.y + drift * 0.35,
            this.cometBaseDir.z - drift * 0.5
          )
          .normalize();
        this.cometSprite.position.copy(_skyDir).multiplyScalar(172);
      }
    }

    if (this.prefersReducedMotion) return;

    this.camera.getWorldDirection(_skyDir);
    const camRight = _right.crossVectors(_skyDir, _up).normalize();

    for (let i = 0; i < this.shootingStars.length; i++) {
      const m = this.shootingStars[i];
      if (!m.active) {
        m.cooldown -= delta;
        if (m.cooldown <= 0) {
          m.active = true;
          m.age = 0;
          m.duration = 0.85 + Math.random() * 0.4;

          const sideOff = (Math.random() - 0.5) * 1.1;
          const upOff = 0.28 + Math.random() * 0.38;
          m.origin
            .copy(_skyDir)
            .addScaledVector(camRight, sideOff)
            .addScaledVector(_up, upOff)
            .normalize()
            .multiplyScalar(168);

          const dirSign = Math.random() < 0.5 ? -1 : 1;
          m.velocity
            .copy(camRight)
            .multiplyScalar(dirSign * (24 + Math.random() * 14))
            .addScaledVector(_up, -(12 + Math.random() * 8));
          m.line.visible = true;
        }
        continue;
      }

      m.age += delta;
      const life = m.age / m.duration;
      if (life >= 1) {
        m.active = false;
        m.line.visible = false;
        m.material.uniforms.uOpacity.value = 0;
        m.cooldown = 7.0 + Math.random() * 8.0;
        continue;
      }

      const fade = Math.sin(life * Math.PI);
      m.material.uniforms.uOpacity.value = fade * 0.78;

      _meteorEnd.copy(m.origin).addScaledVector(m.velocity, m.age);
      const trailAge = Math.max(0, m.age - 0.28);
      _meteorStart.copy(m.origin).addScaledVector(m.velocity, trailAge);

      const posAttr = m.line.geometry.attributes.position as THREE.BufferAttribute;
      const count = posAttr.count;
      for (let s = 0; s < count; s++) {
        const f = s / (count - 1);
        _meteorPt.lerpVectors(_meteorStart, _meteorEnd, f);
        posAttr.setXYZ(s, _meteorPt.x, _meteorPt.y, _meteorPt.z);
      }
      posAttr.needsUpdate = true;
    }
  }

  private getValleyDistanceAndFloor(x: number, z: number): { dist: number; floorY: number } {
    let minDistSq = Infinity;
    let nearestY = 0;
    for (let i = 0; i < this.curveSamples.length; i++) {
      const p = this.curveSamples[i];
      const dx = x - p.x;
      const dz = z - p.z;
      const dSq = dx * dx + dz * dz;
      if (dSq < minDistSq) {
        minDistSq = dSq;
        nearestY = p.y;
      }
    }
    return { dist: Math.sqrt(minDistSq), floorY: nearestY - 3.4 };
  }

  private getTerrainHeight(x: number, z: number): number {
    const { dist, floorY } = this.getValleyDistanceAndFloor(x, z);
    const slope = Math.pow(Math.max(dist - 2.8, 0), 1.25) * 0.23;
    const cappedSlope = Math.min(slope, 22.0);
    return floorY + cappedSlope + fbm2D(x, z) * 0.8;
  }

  private buildValleyTerrain(fogColor: THREE.Color, fogDensity: number): void {
    const geo = new THREE.PlaneGeometry(300, 300, 128, 128);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position as THREE.BufferAttribute;

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const y = this.getTerrainHeight(x, z) - 0.35;
      pos.setY(i, y);
    }
    geo.computeVertexNormals();

    this.terrainMaterial = new THREE.ShaderMaterial({
      uniforms: {
        uMoonDir: { value: this.baseMoonDir.clone() },
        uFogColor: { value: fogColor },
        uFogDensity: { value: fogDensity },
      },
      vertexShader: terrainVertexShader,
      fragmentShader: terrainFragmentShader,
    });
    const terrain = new THREE.Mesh(geo, this.terrainMaterial);
    this.scene.add(terrain);
    this.disposables.push(geo, this.terrainMaterial);
  }

  private buildFoliageAndFlowers(
    pixelRatio: number,
    aspect: number,
    viewportHeight: number,
    fogColor: THREE.Color,
    fogDensity: number
  ): void {
    const maxAnisotropy = this.renderer.capabilities.getMaxAnisotropy();
    const atlas = createBotanicalAtlasTexture(maxAnisotropy);
    this.disposables.push(atlas);

    // PASS 1 (renderOrder = 1): Dense Lush Ferns, Grasses & Botanical Leaves covering valley floor to hill ridges
    const leafCount = this.isSoftwareGl ? 28000 : 62000;
    const fPos = new Float32Array(leafCount * 3);
    const fScale = new Float32Array(leafCount);
    const fSprite = new Float32Array(leafCount);
    const fPhase = new Float32Array(leafCount);
    const fIsLeaf = new Float32Array(leafCount);
    const fColor = new Float32Array(leafCount * 3);
    const fDisperse = new Float32Array(leafCount * 3);

    const richLeafPalette = [
      new THREE.Color('#3b7228'),
      new THREE.Color('#4f8a34'),
      new THREE.Color('#2d5a20'),
      new THREE.Color('#649f40'),
      new THREE.Color('#41752f'),
      new THREE.Color('#7cb34a'),
    ];

    for (let i = 0; i < leafCount; i++) {
      const curveT = Math.random();
      const spinePt = this.curve.getPointAt(curveT);
      const spineTan = this.curve.getTangentAt(curveT);
      const perpX = -spineTan.z;
      const perpZ = spineTan.x;

      const side = Math.random() < 0.5 ? -1 : 1;
      let lat = side * (2.15 + Math.pow(Math.random(), 0.88) * 43.0);
      const along = (Math.random() - 0.5) * 5.0;

      let x = spinePt.x + perpX * lat + spineTan.x * along;
      let z = spinePt.z + perpZ * lat + spineTan.z * along;
      if (this.getValleyDistanceAndFloor(x, z).dist < 2.05) {
        lat = side * (2.35 + Math.random() * 14.0);
        x = spinePt.x + perpX * lat + spineTan.x * along;
        z = spinePt.z + perpZ * lat + spineTan.z * along;
      }
      const groundY = this.getTerrainHeight(x, z);

      fPos[i * 3] = x;
      fPos[i * 3 + 1] = groundY + 0.25 + Math.random() * 2.1;
      fPos[i * 3 + 2] = z;

      fScale[i] = 2.2 + Math.random() * 2.8;
      fSprite[i] = 8 + Math.floor(Math.random() * 8);
      fPhase[i] = Math.random();
      fIsLeaf[i] = 1.0;

      const col = richLeafPalette[Math.floor(Math.random() * richLeafPalette.length)];
      const bright = 0.72 + Math.random() * 0.48;
      fColor[i * 3] = col.r * bright;
      fColor[i * 3 + 1] = col.g * bright;
      fColor[i * 3 + 2] = col.b * bright;

      const dAng = Math.random() * Math.PI * 2;
      fDisperse[i * 3] = Math.cos(dAng);
      fDisperse[i * 3 + 1] = 0.55 + Math.random() * 0.6;
      fDisperse[i * 3 + 2] = Math.sin(dAng);
    }

    const foliageGeo = new THREE.BufferGeometry();
    foliageGeo.setAttribute('position', new THREE.BufferAttribute(fPos, 3));
    foliageGeo.setAttribute('aScale', new THREE.BufferAttribute(fScale, 1));
    foliageGeo.setAttribute('aSpriteIndex', new THREE.BufferAttribute(fSprite, 1));
    foliageGeo.setAttribute('aPhase', new THREE.BufferAttribute(fPhase, 1));
    foliageGeo.setAttribute('aIsLeaf', new THREE.BufferAttribute(fIsLeaf, 1));
    foliageGeo.setAttribute('aColor', new THREE.BufferAttribute(fColor, 3));
    foliageGeo.setAttribute('aDisperseDir', new THREE.BufferAttribute(fDisperse, 3));

    this.foliageMaterial = new THREE.ShaderMaterial({
      uniforms: {
        uAtlas: { value: atlas },
        uTime: { value: 0 },
        uPixelRatio: { value: pixelRatio },
        uAspect: { value: aspect },
        uMouse: { value: new THREE.Vector2(0.26, -0.28) },
        uMouseActive: { value: 0.85 },
        uHoverMix: { value: 0 },
        uViewportHeight: { value: viewportHeight },
        uFogColor: { value: fogColor },
        uFogDensity: { value: fogDensity },
      },
      vertexShader: flowerVertexShader,
      fragmentShader: flowerFragmentShader,
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
    });

    const foliagePoints = new THREE.Points(foliageGeo, this.foliageMaterial);
    foliagePoints.frustumCulled = false;
    foliagePoints.renderOrder = 1;
    this.scene.add(foliagePoints);
    this.disposables.push(foliageGeo, this.foliageMaterial);

    // PASS 2 (renderOrder = 2): Lush 115,000 Glowing Realistic Wildflowers filling center to outer hill edges
    const flowerCount = this.isSoftwareGl ? 46000 : 115000;
    const flPos = new Float32Array(flowerCount * 3);
    const flScale = new Float32Array(flowerCount);
    const flSprite = new Float32Array(flowerCount);
    const flPhase = new Float32Array(flowerCount);
    const flIsLeaf = new Float32Array(flowerCount);
    const flColor = new Float32Array(flowerCount * 3);
    const flDisperse = new Float32Array(flowerCount * 3);

    const flowerPalette = [
      new THREE.Color('#ffe448'),
      new THREE.Color('#ffc426'),
      new THREE.Color('#ff7232'),
      new THREE.Color('#ff9d47'),
      new THREE.Color('#ef5490'),
      new THREE.Color('#bc7eff'),
      new THREE.Color('#956df2'),
      new THREE.Color('#fff2d4'),
    ];

    for (let i = 0; i < flowerCount; i++) {
      const curveT = Math.random();
      const spinePt = this.curve.getPointAt(curveT);
      const spineTan = this.curve.getTangentAt(curveT);
      const perpX = -spineTan.z;
      const perpZ = spineTan.x;

      const side = Math.random() < 0.5 ? -1 : 1;
      let lat = side * (2.55 + Math.pow(Math.random(), 0.90) * 41.5);
      const along = (Math.random() - 0.5) * 5.0;

      let x = spinePt.x + perpX * lat + spineTan.x * along;
      let z = spinePt.z + perpZ * lat + spineTan.z * along;
      if (this.getValleyDistanceAndFloor(x, z).dist < 2.45) {
        lat = side * (2.75 + Math.random() * 14.0);
        x = spinePt.x + perpX * lat + spineTan.x * along;
        z = spinePt.z + perpZ * lat + spineTan.z * along;
      }
      const groundY = this.getTerrainHeight(x, z);

      flPos[i * 3] = x;
      flPos[i * 3 + 1] = groundY + 0.35 + Math.random() * 1.65;
      flPos[i * 3 + 2] = z;

      flScale[i] = 1.35 + Math.pow(Math.random(), 1.1) * 2.45;
      flSprite[i] = Math.floor(Math.random() * 8);
      flPhase[i] = Math.random();
      flIsLeaf[i] = 0.0;

      const patchNoise =
        Math.sin(x * 0.14 + z * 0.11) * 0.5 +
        Math.cos(x * 0.07 - z * 0.13) * 0.5;

      let paletteIdx: number;
      if (patchNoise > 0.25) {
        paletteIdx = Math.floor(Math.random() * 4);
      } else if (patchNoise < -0.25) {
        paletteIdx = 4 + Math.floor(Math.random() * 4);
      } else {
        paletteIdx = Math.floor(Math.random() * flowerPalette.length);
      }
      const col = flowerPalette[paletteIdx];
      const bright = 0.86 + Math.random() * 0.36;
      flColor[i * 3] = col.r * bright;
      flColor[i * 3 + 1] = col.g * bright;
      flColor[i * 3 + 2] = col.b * bright;

      const theta = Math.random() * Math.PI * 2;
      const phi = (Math.random() - 0.15) * Math.PI * 0.5;
      flDisperse[i * 3] = Math.cos(theta) * Math.cos(phi);
      flDisperse[i * 3 + 1] = Math.abs(Math.sin(phi)) * 0.85 + 0.35;
      flDisperse[i * 3 + 2] = Math.sin(theta) * Math.cos(phi);
    }

    const flowerGeo = new THREE.BufferGeometry();
    flowerGeo.setAttribute('position', new THREE.BufferAttribute(flPos, 3));
    flowerGeo.setAttribute('aScale', new THREE.BufferAttribute(flScale, 1));
    flowerGeo.setAttribute('aSpriteIndex', new THREE.BufferAttribute(flSprite, 1));
    flowerGeo.setAttribute('aPhase', new THREE.BufferAttribute(flPhase, 1));
    flowerGeo.setAttribute('aIsLeaf', new THREE.BufferAttribute(flIsLeaf, 1));
    flowerGeo.setAttribute('aColor', new THREE.BufferAttribute(flColor, 3));
    flowerGeo.setAttribute('aDisperseDir', new THREE.BufferAttribute(flDisperse, 3));

    this.flowerMaterial = new THREE.ShaderMaterial({
      uniforms: {
        uAtlas: { value: atlas },
        uTime: { value: 0 },
        uPixelRatio: { value: pixelRatio },
        uAspect: { value: aspect },
        uMouse: { value: new THREE.Vector2(0.26, -0.28) },
        uMouseActive: { value: 0.85 },
        uHoverMix: { value: 0 },
        uViewportHeight: { value: viewportHeight },
        uFogColor: { value: fogColor },
        uFogDensity: { value: fogDensity },
      },
      vertexShader: flowerVertexShader,
      fragmentShader: flowerFragmentShader,
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
    });

    const flowerPoints = new THREE.Points(flowerGeo, this.flowerMaterial);
    flowerPoints.frustumCulled = false;
    flowerPoints.renderOrder = 2;
    this.scene.add(flowerPoints);
    this.disposables.push(flowerGeo, this.flowerMaterial);
  }

  private buildDustParticles(
    pixelRatio: number,
    aspect: number,
    viewportHeight: number,
    fogColor: THREE.Color,
    fogDensity: number
  ): void {
    const dustTex = createDustTexture();
    this.disposables.push(dustTex);

    const count = 2200;
    const positions = new Float32Array(count * 3);
    const scales = new Float32Array(count);
    const phases = new Float32Array(count);
    const colors = new Float32Array(count * 3);

    const dustColors = [
      new THREE.Color('#fff2d2'),
      new THREE.Color('#ffc978'),
      new THREE.Color('#ff9d66'),
    ];

    for (let i = 0; i < count; i++) {
      const spinePt = this.curve.getPointAt(Math.random());
      const angle = Math.random() * Math.PI * 2;
      const rad = 1.2 + Math.random() * 26;
      const x = spinePt.x + Math.cos(angle) * rad;
      const z = spinePt.z + Math.sin(angle) * rad;
      const y = this.getTerrainHeight(x, z) + 0.8 + Math.random() * 14.0;

      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;

      scales[i] = 0.85 + Math.random() * 2.0;
      phases[i] = Math.random();

      const col = dustColors[i % dustColors.length];
      colors[i * 3] = col.r;
      colors[i * 3 + 1] = col.g;
      colors[i * 3 + 2] = col.b;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aScale', new THREE.BufferAttribute(scales, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));

    this.dustMaterial = new THREE.ShaderMaterial({
      uniforms: {
        uDustTex: { value: dustTex },
        uTime: { value: 0 },
        uPixelRatio: { value: pixelRatio },
        uAspect: { value: aspect },
        uMouse: { value: new THREE.Vector2(0.26, -0.28) },
        uMouseActive: { value: 0.85 },
        uHoverMix: { value: 0 },
        uViewportHeight: { value: viewportHeight },
        uFogColor: { value: fogColor },
        uFogDensity: { value: fogDensity },
      },
      vertexShader: dustVertexShader,
      fragmentShader: dustFragmentShader,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const dust = new THREE.Points(geo, this.dustMaterial);
    dust.frustumCulled = false;
    dust.renderOrder = 3;
    this.scene.add(dust);
    this.disposables.push(geo, this.dustMaterial);
  }

  private buildLightRays(): void {
    const rayTex = createLightRayTexture();
    this.disposables.push(rayTex);

    const rayCount = 20;
    for (let i = 0; i < rayCount; i++) {
      const t = i / rayCount;
      const pt = this.curve.getPointAt(t);
      const tan = this.curve.getTangentAt(t);
      const side = i % 2 === 0 ? 1 : -1;
      const offset = 5.5 + (i % 3) * 4.0;

      const mat = new THREE.SpriteMaterial({
        map: rayTex,
        color: i % 2 === 0 ? 0xffdfb0 : 0xf5efe2,
        transparent: true,
        opacity: 0.13,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        fog: true,
      });

      const sprite = new THREE.Sprite(mat);
      sprite.position.set(
        pt.x - tan.z * side * offset,
        pt.y + 12.0,
        pt.z + tan.x * side * offset
      );
      sprite.scale.set(15 + (i % 4) * 4, 38, 1);
      mat.rotation = side * 0.25;

      this.scene.add(sprite);
      this.lightRays.push({
        sprite,
        baseOpacity: 0.08 + (i % 3) * 0.03,
        phase: i * 0.9,
      });
      this.disposables.push(mat);
    }
  }

  private isEventInsideModal(e: Event): boolean {
    const target = e.target as HTMLElement | null;
    return Boolean(target?.closest('.studio-backdrop'));
  }

  private handleWheel(e: WheelEvent): void {
    if (this.isEventInsideModal(e)) return;
    const delta = THREE.MathUtils.clamp(e.deltaY, -240, 240);
    this.scrollTarget += delta * 0.000065;
  }

  private handleTouchStart(e: TouchEvent): void {
    if (this.isEventInsideModal(e)) return;
    if (e.touches.length > 0) {
      this.isTouching = true;
      this.touchLastY = e.touches[0].clientY;
    }
  }

  private handleTouchMove(e: TouchEvent): void {
    if (!this.isTouching || e.touches.length === 0 || this.isEventInsideModal(e)) return;
    const currentY = e.touches[0].clientY;
    const dy = this.touchLastY - currentY;
    this.touchLastY = currentY;
    const vh = Math.max(window.innerHeight, 1);
    this.scrollTarget += (dy / vh) * 0.085;
  }

  private handleTouchEnd(): void {
    this.isTouching = false;
  }

  private handlePointerMove(e: PointerEvent): void {
    const w = Math.max(window.innerWidth, 1);
    const h = Math.max(window.innerHeight, 1);
    this.mouseTarget.set((e.clientX / w) * 2 - 1, -(e.clientY / h) * 2 + 1);
    this.mouseActiveTarget = 1;
  }

  private handlePointerLeave(): void {
    this.mouseTarget.set(0.26, -0.28);
    this.mouseActiveTarget = 0.78;
  }

  private handleResize(): void {
    if (this.disposed) return;
    const width = Math.max(this.mountTarget.clientWidth, window.innerWidth, 1);
    const height = Math.max(this.mountTarget.clientHeight, window.innerHeight, 1);
    const pixelRatio = this.isSoftwareGl
      ? 1
      : Math.min(window.devicePixelRatio || 1, 2);

    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();

    this.renderer.setPixelRatio(pixelRatio);
    this.renderer.setSize(width, height);

    if (this.composer) {
      this.composer.setSize(width, height);
    }
    if (this.bloomPass) {
      this.bloomPass.resolution.set(width, height);
    }

    this.starMaterial.uniforms.uPixelRatio.value = pixelRatio;
    this.starMaterial.uniforms.uViewportHeight.value = height;

    for (const mat of [this.foliageMaterial, this.flowerMaterial, this.dustMaterial]) {
      mat.uniforms.uPixelRatio.value = pixelRatio;
      mat.uniforms.uAspect.value = width / height;
      mat.uniforms.uViewportHeight.value = height;
    }
  }

  public startHoverTransition(): void {
    this.hoverTarget = 1;
    audioStore().setMuffled(true);
  }

  public stopHoverTransition(): void {
    this.hoverTarget = 0;
    audioStore().setMuffled(false);
  }

  private updateCameraPose(elapsed: number): void {
    const t = ((this.scrollCurrent % 1) + 1) % 1;
    const lookT = (((this.scrollCurrent + 0.022) % 1) + 1) % 1;

    this.curve.getPointAt(t, _camPos);
    this.curve.getPointAt(lookT, _lookAtPos);
    this.curve.getTangentAt(t, _tangent);

    _right.crossVectors(_tangent, _up).normalize();

    const introEase = 1 - Math.pow(1 - this.introProgress, 3);
    const introLift = (1 - introEase) * 8.0;
    _camPos.y += introLift;

    const swayX = Math.sin(elapsed * 0.35) * 0.22;
    const swayY = Math.cos(elapsed * 0.28) * 0.12;
    _camPos.addScaledVector(_right, swayX + this.mouseCurrent.x * 0.65);
    _camPos.y += swayY + this.mouseCurrent.y * 0.4;

    _lookAtPos.addScaledVector(_right, this.mouseCurrent.x * 3.1);
    _lookAtPos.y += this.mouseCurrent.y * 1.9 - (1 - introEase) * 1.8;

    const bank = -this.mouseCurrent.x * 0.04;
    _camUp.copy(_up).addScaledVector(_right, bank).normalize();

    this.camera.position.copy(_camPos);
    this.camera.up.copy(_camUp);
    this.camera.lookAt(_lookAtPos);
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(cb, 80);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    } else {
      this.frameId = window.setTimeout(cb, 80);
    }
  }

  private tick = (): void => {
    if (this.disposed) return;

    const delta = Math.min(this.clock.getDelta(), 0.05);
    const elapsed = this.clock.getElapsedTime();

    if (this.introProgress < 1) {
      this.introProgress = this.prefersReducedMotion
        ? 1
        : Math.min(1, this.introProgress + delta * 1.1);
    } else if (!this.introReported) {
      this.introReported = true;
      this.onIntroDone();
    }

    this.hoverCurrent = THREE.MathUtils.damp(
      this.hoverCurrent,
      this.hoverTarget,
      3.4,
      delta
    );

    const driftScale = this.prefersReducedMotion ? 0 : 1 - this.hoverCurrent;
    this.scrollTarget += delta * 0.009 * driftScale;

    this.prevScroll = this.scrollCurrent;
    this.scrollCurrent = THREE.MathUtils.damp(
      this.scrollCurrent,
      this.scrollTarget,
      4.2,
      delta
    );

    const scrollVelocity =
      Math.abs(this.scrollCurrent - this.prevScroll) / Math.max(delta, 0.001);

    this.mouseCurrent.x = THREE.MathUtils.damp(
      this.mouseCurrent.x,
      this.mouseTarget.x,
      5.5,
      delta
    );
    this.mouseCurrent.y = THREE.MathUtils.damp(
      this.mouseCurrent.y,
      this.mouseTarget.y,
      5.5,
      delta
    );
    this.mouseActiveCurrent = THREE.MathUtils.damp(
      this.mouseActiveCurrent,
      this.mouseActiveTarget,
      4.5,
      delta
    );

    this.updateCameraPose(elapsed);
    this.updateNightSky(delta, elapsed);

    for (const mat of [this.foliageMaterial, this.flowerMaterial, this.dustMaterial]) {
      mat.uniforms.uTime.value = elapsed;
      mat.uniforms.uMouse.value.copy(this.mouseCurrent);
      mat.uniforms.uMouseActive.value = this.mouseActiveCurrent;
      mat.uniforms.uHoverMix.value = this.hoverCurrent;
    }

    for (let i = 0; i < this.lightRays.length; i++) {
      const ray = this.lightRays[i];
      const mat = ray.sprite.material as THREE.SpriteMaterial;
      mat.opacity =
        ray.baseOpacity *
        (0.78 + 0.22 * Math.sin(elapsed * 0.45 + ray.phase)) *
        (1 - this.hoverCurrent * 0.35);
    }

    if (this.postPass) {
      const speedNorm = THREE.MathUtils.clamp((scrollVelocity - 0.009) * 16, 0, 1);
      this.postPass.uniforms.uTime.value = elapsed;
      this.postPass.uniforms.uVignette.value = THREE.MathUtils.lerp(
        0.34,
        0.86,
        speedNorm
      );
      this.postPass.uniforms.uSplitAmount.value = THREE.MathUtils.lerp(
        0.0012,
        0.0048,
        speedNorm
      );
    }

    if (this.isSoftwareGl || !this.composer) {
      this.renderer.render(this.scene, this.camera);
    } else {
      this.composer.render();
    }

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = window.requestAnimationFrame(this.tick);
    }
  };

  public dispose(): void {
    this.disposed = true;
    window.cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);

    window.removeEventListener('resize', this.boundResize);
    window.removeEventListener('wheel', this.boundWheel);
    window.removeEventListener('pointermove', this.boundPointerMove);
    window.removeEventListener('pointerleave', this.boundPointerLeave);
    window.removeEventListener('touchstart', this.boundTouchStart);
    window.removeEventListener('touchmove', this.boundTouchMove);
    window.removeEventListener('touchend', this.boundTouchEnd);

    this.renderer.domElement.removeEventListener(
      'webglcontextlost',
      this.boundContextLost
    );

    this.disposables.forEach((d) => d.dispose());
    this.disposables = [];

    if (this.composer) {
      this.composer.dispose();
      this.composer = null;
    }

    this.renderer.dispose();
    if (this.renderer.domElement.parentNode) {
      this.renderer.domElement.parentNode.removeChild(this.renderer.domElement);
    }
  }
}
