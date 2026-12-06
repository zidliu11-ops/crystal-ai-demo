import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

/**
 * Real Physically-Based 3D Optical K9 Crystal Renderer (Three.js + RoomEnvironment PMREM + Transmission Refraction)
 */
export class Crystal3DStage {
  constructor(container) {
    this.container = container;
    this.autoRotate = true;
    this.uploadedLogoImg = null;
    this.state = {
      shape: 'tower',
      craft: 'gold',
      led: 'ice',
      scene: 'dark',
      line1: 'EXCELLENCE AWARD',
      line2: '2026 ANNUAL HONORS',
      line3: 'ACME GLOBAL INC.',
      fontFamily: 'serif',
      logoScale: 1.0,
      logoOffsetY: 0,
    };

    this._initScene();
    this._buildStudioStage();
    this._buildCrystalObject();
    this._bindResize();
    this._animate();
  }

  _initScene() {
    const width = this.container.clientWidth || 680;
    const height = this.container.clientHeight || 520;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xf3f2ee);

    this.camera = new THREE.PerspectiveCamera(32, width / height, 0.1, 100);
    this.camera.position.set(0.45, 1.15, 5.5);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      preserveDrawingBuffer: true, // Required for real PNG / PDF snapshot capture!
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(width, height);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.18;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.container.innerHTML = '';
    this.container.appendChild(this.renderer.domElement);

    // Physical studio HDR environment reflections (gives realistic luxury glass highlights!)
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envRT = pmrem.fromScene(new RoomEnvironment(), 0.035);
    this.scene.environment = this.envRT.texture;
    pmrem.dispose();

    // Smooth OrbitControls (360° user drag rotation + zoom)
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.06;
    this.controls.target.set(0, 0.45, 0);
    this.controls.minDistance = 3.2;
    this.controls.maxDistance = 10.5;
    this.controls.maxPolarAngle = Math.PI * 0.56;
    this.controls.autoRotate = true;
    this.controls.autoRotateSpeed = 1.1;

    // Studio 3-point lighting + subtle rim speculars
    this.keyLight = new THREE.DirectionalLight(0xffffff, 2.4);
    this.keyLight.position.set(4.5, 7.5, 5.5);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.set(1024, 1024);
    this.keyLight.shadow.bias = -0.0004;
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight(0xdbeafe, 1.7);
    this.rimLight.position.set(-5.0, 4.0, -4.5);
    this.scene.add(this.rimLight);

    this.fillLight = new THREE.HemisphereLight(0xffffff, 0xd6d3d1, 0.85);
    this.scene.add(this.fillLight);

    // Subtle LED Uplight inside pedestal
    this.ledPointLight = new THREE.PointLight(0x38bdf8, 2.2, 4.5, 1.8);
    this.ledPointLight.position.set(0, -0.78, 0.05);
    this.scene.add(this.ledPointLight);
  }

  _buildStudioStage() {
    // Subtle studio ground plane catching soft shadow
    const floorGeo = new THREE.CircleGeometry(14, 64);
    this.floorMat = new THREE.MeshStandardMaterial({
      color: 0xf0efe9,
      roughness: 0.72,
      metalness: 0.04,
    });
    this.floor = new THREE.Mesh(floorGeo, this.floorMat);
    this.floor.rotation.x = -Math.PI / 2;
    this.floor.position.y = -1.28;
    this.floor.receiveShadow = true;
    this.scene.add(this.floor);

    // Sculpted Display Plinth under pedestal
    const plinthGeo = new THREE.CylinderGeometry(1.9, 2.05, 0.14, 64);
    this.plinthMat = new THREE.MeshStandardMaterial({
      color: 0xe7e5e4,
      roughness: 0.35,
      metalness: 0.08,
    });
    this.plinth = new THREE.Mesh(plinthGeo, this.plinthMat);
    this.plinth.position.y = -1.21;
    this.plinth.receiveShadow = true;
    this.scene.add(this.plinth);
  }

  _createCrystalGeometry(shape) {
    if (shape === 'cube') {
      const s = new THREE.Shape();
      const r = 0.08, w = 1.68, h = 2.05;
      s.moveTo(-w/2 + r, -h/2);
      s.lineTo(w/2 - r, -h/2);
      s.quadraticCurveTo(w/2, -h/2, w/2, -h/2 + r);
      s.lineTo(w/2, h/2 - r);
      s.quadraticCurveTo(w/2, h/2, w/2 - r, h/2);
      s.lineTo(-w/2 + r, h/2);
      s.quadraticCurveTo(-w/2, h/2, -w/2, h/2 - r);
      s.lineTo(-w/2, -h/2 + r);
      s.quadraticCurveTo(-w/2, -h/2, -w/2 + r, -h/2);
      const geo = new THREE.ExtrudeGeometry(s, {
        depth: 0.88,
        bevelEnabled: true,
        bevelThickness: 0.09,
        bevelSize: 0.09,
        bevelSegments: 4,
      });
      geo.center();
      return { geo, centerY: 0.25, engravingW: 1.48, engravingH: 1.75, engravingZ: 0.02 };
    }

    if (shape === 'octagon') {
      const s = new THREE.Shape();
      const rad = 1.24;
      for (let i = 0; i < 8; i++) {
        const a = Math.PI / 8 + (i * Math.PI) / 4;
        const x = Math.cos(a) * rad;
        const y = Math.sin(a) * rad;
        if (i === 0) s.moveTo(x, y); else s.lineTo(x, y);
      }
      s.closePath();
      const geo = new THREE.ExtrudeGeometry(s, {
        depth: 0.36,
        bevelEnabled: true,
        bevelThickness: 0.11,
        bevelSize: 0.11,
        bevelSegments: 3,
      });
      geo.center();
      return { geo, centerY: 0.42, engravingW: 1.65, engravingH: 1.65, engravingZ: 0.01 };
    }

    if (shape === 'iceberg') {
      const s = new THREE.Shape();
      s.moveTo(-0.88, -1.18);
      s.lineTo(0.88, -1.18);
      s.lineTo(1.06, 0.15);
      s.lineTo(0.46, 1.32);
      s.lineTo(-0.18, 0.94);
      s.lineTo(-0.72, 1.12);
      s.lineTo(-1.04, 0.06);
      s.closePath();
      const geo = new THREE.ExtrudeGeometry(s, {
        depth: 0.48,
        bevelEnabled: true,
        bevelThickness: 0.12,
        bevelSize: 0.10,
        bevelSegments: 2,
      });
      geo.center();
      return { geo, centerY: 0.38, engravingW: 1.45, engravingH: 1.72, engravingZ: 0.02 };
    }

    // Default: Diamond Faceted Tower Trophy
    const s = new THREE.Shape();
    s.moveTo(-0.78, -1.25);
    s.lineTo(0.78, -1.25);
    s.lineTo(0.96, 0.62);
    s.lineTo(0.0, 1.38);
    s.lineTo(-0.96, 0.62);
    s.closePath();
    const geo = new THREE.ExtrudeGeometry(s, {
      depth: 0.54,
      bevelEnabled: true,
      bevelThickness: 0.13,
      bevelSize: 0.11,
      bevelSegments: 3,
    });
    geo.center();
    return { geo, centerY: 0.46, engravingW: 1.42, engravingH: 1.75, engravingZ: 0.02 };
  }

  _buildCrystalObject() {
    if (this.crystalGroup) {
      this.scene.remove(this.crystalGroup);
    }
    this.crystalGroup = new THREE.Group();

    // 1. Sculpted Crystal Body (TRUE K9 Optical Glass IOR = 1.54)
    const { geo, centerY, engravingW, engravingH, engravingZ } = this._createCrystalGeometry(this.state.shape);
    this.crystalMat = new THREE.MeshPhysicalMaterial({
      color: 0xf8fcff,
      metalness: 0.04,
      roughness: 0.03,
      transmission: 0.9,
      ior: 1.54,
      thickness: 1.6,
      attenuationColor: new THREE.Color(0x93c5fd),
      attenuationDistance: 2.8,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
      envMapIntensity: 2.0,
      specularIntensity: 1.0,
    });

    this.crystalMesh = new THREE.Mesh(geo, this.crystalMat);
    this.crystalMesh.position.y = centerY;
    this.crystalMesh.castShadow = true;
    this.crystalMesh.renderOrder = 2;
    this.crystalGroup.add(this.crystalMesh);

    // Subtle diamond facet edge highlight lines (enhances optical bevel readability on light backgrounds)
    const edges = new THREE.EdgesGeometry(geo, 18);
    this.edgeMat = new THREE.LineBasicMaterial({
      color: 0x64748b,
      transparent: true,
      opacity: 0.36,
    });
    this.edgeLines = new THREE.LineSegments(edges, this.edgeMat);
    this.edgeLines.position.copy(this.crystalMesh.position);
    this.edgeLines.renderOrder = 3;
    this.crystalGroup.add(this.edgeLines);

    // 2. Stepped Luxury Pedestal Base (Obsidian glass + brushed champagne trim)
    const baseLower = new THREE.Mesh(
      new THREE.BoxGeometry(2.25, 0.24, 1.38),
      new THREE.MeshPhysicalMaterial({
        color: 0x111827,
        roughness: 0.16,
        metalness: 0.35,
        clearcoat: 0.9,
        clearcoatRoughness: 0.1,
      })
    );
    baseLower.position.y = -1.02;
    baseLower.castShadow = true;
    baseLower.receiveShadow = true;
    this.crystalGroup.add(baseLower);

    // Brushed gold / silver trim strip
    const trim = new THREE.Mesh(
      new THREE.BoxGeometry(2.12, 0.045, 1.26),
      new THREE.MeshStandardMaterial({
        color: 0xd4af37,
        metalness: 0.85,
        roughness: 0.22,
      })
    );
    trim.position.y = -0.88;
    this.crystalGroup.add(trim);

    // Glowing LED top diffuser strip on base
    this.ledStripMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x38bdf8,
      emissiveIntensity: 1.8,
      roughness: 0.2,
    });
    const ledStrip = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.03, 1.04), this.ledStripMat);
    ledStrip.position.y = -0.85;
    this.crystalGroup.add(ledStrip);

    // 3. Internal 3D Floating Engraving Layer
    // CRITICAL: transparent:false + alphaTest:0.25 puts the engraving in the opaque pass so Three.js
    // physical glass transmission ACTUALLY refracts and renders the engraving crisply INSIDE the crystal!
    this.engravingCanvas = document.createElement('canvas');
    this.engravingCanvas.width = 1024;
    this.engravingCanvas.height = 1220;
    this.engravingTex = new THREE.CanvasTexture(this.engravingCanvas);
    this.engravingTex.colorSpace = THREE.SRGBColorSpace;
    this.engravingTex.anisotropy = 8;

    const engGeo = new THREE.PlaneGeometry(engravingW, engravingH);
    this.engravingMat = new THREE.MeshStandardMaterial({
      map: this.engravingTex,
      transparent: false,
      alphaTest: 0.22,
      side: THREE.DoubleSide,
      roughness: 0.22,
      metalness: 0.15,
    });
    this.engravingMesh = new THREE.Mesh(engGeo, this.engravingMat);
    this.engravingMesh.position.set(0, centerY - 0.04, engravingZ);
    this.engravingMesh.renderOrder = 1;
    this.crystalGroup.add(this.engravingMesh);

    this.scene.add(this.crystalGroup);
    this._applyLightingTheme();
    this._renderEngravingTexture();
  }

  _renderEngravingTexture() {
    const c = this.engravingCanvas;
    const ctx = c.getContext('2d');
    const w = c.width, h = c.height;
    ctx.clearRect(0, 0, w, h);

    const { craft, scene, line1, line2, line3, fontFamily, logoScale, logoOffsetY } = this.state;

    // Color & material response per craft
    let primaryColor = '#1E293B';
    let secondaryColor = '#475569';
    let glowColor = 'rgba(255, 255, 255, 0.65)';

    if (craft === 'gold') {
      primaryColor = '#B45309';
      secondaryColor = '#92400E';
      glowColor = 'rgba(251, 191, 36, 0.45)';
      if (scene === 'dark') {
        primaryColor = '#FBBF24';
        secondaryColor = '#FDE68A';
      }
      this.engravingMat.metalness = 0.82;
      this.engravingMat.roughness = 0.22;
      this.engravingMat.emissive = new THREE.Color(scene === 'dark' ? 0x78350f : 0x000000);
      this.engravingMat.emissiveIntensity = scene === 'dark' ? 0.35 : 0.0;
    } else if (craft === 'uvcolor') {
      primaryColor = scene === 'dark' ? '#F8FAFC' : '#0F172A';
      secondaryColor = scene === 'dark' ? '#CBD5E1' : '#334155';
      this.engravingMat.metalness = 0.08;
      this.engravingMat.roughness = 0.35;
      this.engravingMat.emissive = new THREE.Color(0x000000);
      this.engravingMat.emissiveIntensity = 0;
    } else {
      // 3D subsurface frosted laser etching
      primaryColor = scene === 'dark' ? 'rgba(248, 250, 252, 0.95)' : 'rgba(15, 23, 42, 0.84)';
      secondaryColor = scene === 'dark' ? 'rgba(226, 232, 240, 0.82)' : 'rgba(51, 65, 85, 0.72)';
      this.engravingMat.metalness = 0.05;
      this.engravingMat.roughness = 0.65;
      this.engravingMat.emissive = new THREE.Color(scene === 'dark' ? 0xe0f2fe : 0x000000);
      this.engravingMat.emissiveIntensity = scene === 'dark' ? 0.35 : 0;
    }

    const fontStack =
      fontFamily === 'serif' ? 'Georgia, "Times New Roman", "Songti SC", serif' :
      fontFamily === 'mono' ? '"SF Mono", Menlo, monospace' :
      '"Inter", -apple-system, "PingFang SC", sans-serif';

    // Subtle ornamental inner laurel/diamond frame
    ctx.save();
    ctx.strokeStyle = primaryColor;
    ctx.globalAlpha = 0.26;
    ctx.lineWidth = 4;
    ctx.strokeRect(86, 110, w - 172, h - 220);
    ctx.globalAlpha = 1;

    // 1. Logo or Default Architectural Crest
    const centerYLogo = 340 + (Number(logoOffsetY) || 0) * 3;
    const scaleFactor = Number(logoScale) || 1.0;

    if (this.uploadedLogoImg) {
      const maxDim = 260 * scaleFactor;
      const ratio = Math.min(maxDim / this.uploadedLogoImg.width, maxDim / this.uploadedLogoImg.height);
      const dw = this.uploadedLogoImg.width * ratio;
      const dh = this.uploadedLogoImg.height * ratio;
      ctx.drawImage(this.uploadedLogoImg, w/2 - dw/2, centerYLogo - dh/2, dw, dh);
    } else {
      const r = 95 * scaleFactor;
      ctx.strokeStyle = primaryColor;
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(w/2, centerYLogo - r);
      ctx.lineTo(w/2 + r * 0.88, centerYLogo);
      ctx.lineTo(w/2, centerYLogo + r);
      ctx.lineTo(w/2 - r * 0.88, centerYLogo);
      ctx.closePath();
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(w/2, centerYLogo - r * 0.52);
      ctx.lineTo(w/2 + r * 0.45, centerYLogo);
      ctx.lineTo(w/2, centerYLogo + r * 0.52);
      ctx.lineTo(w/2 - r * 0.45, centerYLogo);
      ctx.closePath();
      ctx.fillStyle = primaryColor;
      ctx.globalAlpha = 0.24;
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.stroke();
    }

    // 2. Multi-line precision typography
    ctx.textAlign = 'center';
    ctx.shadowColor = glowColor;
    ctx.shadowBlur = craft === 'laser' ? 10 : 4;

    ctx.fillStyle = primaryColor;
    ctx.font = `700 60px ${fontStack}`;
    ctx.fillText((line1 || '').slice(0, 22), w/2, 625);

    // Engraved divider
    ctx.shadowBlur = 0;
    ctx.strokeStyle = primaryColor;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(w/2 - 160, 675);
    ctx.lineTo(w/2 + 160, 675);
    ctx.stroke();
    ctx.globalAlpha = 1;

    ctx.fillStyle = secondaryColor;
    ctx.font = `600 40px ${fontStack}`;
    ctx.fillText((line2 || '').slice(0, 28), w/2, 756);

    ctx.fillStyle = primaryColor;
    ctx.font = `700 46px ${fontStack}`;
    ctx.fillText((line3 || '').slice(0, 26), w/2, 855);

    ctx.fillStyle = secondaryColor;
    ctx.globalAlpha = 0.75;
    ctx.font = `500 24px "SF Mono", Menlo, monospace`;
    ctx.fillText('OPTICAL K9 CRYSTAL · BESPOKE EDITION', w/2, 995);
    ctx.restore();

    this.engravingTex.needsUpdate = true;
  }

  _applyLightingTheme() {
    const { scene, led } = this.state;

    if (scene === 'white') {
      this.scene.background = new THREE.Color(0xffffff);
      this.floorMat.color.setHex(0xffffff);
      this.plinthMat.color.setHex(0xf1f5f9);
      this.keyLight.intensity = 2.6;
      this.edgeMat.color.setHex(0x94a3b8);
      this.edgeMat.opacity = 0.32;
    } else if (scene === 'dark') {
      this.scene.background = new THREE.Color(0x0f172a);
      this.floorMat.color.setHex(0x0b1220);
      this.plinthMat.color.setHex(0x1e293b);
      this.keyLight.intensity = 2.2;
      this.edgeMat.color.setHex(0xe0f2fe);
      this.edgeMat.opacity = 0.45;
    } else {
      // Luxury Museum Gallery Light Ivory
      this.scene.background = new THREE.Color(0xf4f2ec);
      this.floorMat.color.setHex(0xeeece5);
      this.plinthMat.color.setHex(0xe5e1d8);
      this.keyLight.intensity = 2.4;
      this.edgeMat.color.setHex(0x64748b);
      this.edgeMat.opacity = 0.34;
    }

    const ledMap = {
      none: { color: 0x1e293b, intensity: 0, strip: 0.0 },
      ice: { color: 0x38bdf8, intensity: 2.4, strip: 1.7 },
      champagne: { color: 0xf59e0b, intensity: 2.2, strip: 1.5 },
      violet: { color: 0x8b5cf6, intensity: 2.3, strip: 1.6 },
    };
    const l = ledMap[led] || ledMap.ice;
    this.ledPointLight.color.setHex(l.color);
    this.ledPointLight.intensity = l.intensity;
    this.ledStripMat.color.setHex(l.color);
    this.ledStripMat.emissive.setHex(l.color);
    this.ledStripMat.emissiveIntensity = l.strip;
  }

  update(partial) {
    const shapeChanged = partial.shape && partial.shape !== this.state.shape;
    this.state = { ...this.state, ...partial };
    if (shapeChanged) {
      this._buildCrystalObject();
    } else {
      this._applyLightingTheme();
      this._renderEngravingTexture();
    }
  }

  setLogoImage(img) {
    this.uploadedLogoImg = img;
    this._renderEngravingTexture();
  }

  setAutoRotate(flag) {
    this.autoRotate = flag;
    this.controls.autoRotate = flag;
  }

  setCameraPreset(preset) {
    this.controls.autoRotate = false;
    this.autoRotate = false;
    if (preset === 'front') this.camera.position.set(0, 0.9, 6.2);
    else if (preset === 'left') this.camera.position.set(-3.2, 1.45, 5.2);
    else if (preset === 'right') this.camera.position.set(3.2, 1.45, 5.2);
    else if (preset === 'top') this.camera.position.set(0.4, 3.8, 4.9);
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  }

  captureDataUrl() {
    this.renderer.render(this.scene, this.camera);
    return this.renderer.domElement.toDataURL('image/png');
  }

  _bindResize() {
    this._ro = new ResizeObserver(() => {
      const w = this.container.clientWidth;
      const h = this.container.clientHeight;
      if (w > 0 && h > 0) {
        this.camera.aspect = w / h;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(w, h);
      }
    });
    this._ro.observe(this.container);
  }

  _animate() {
    this._raf = requestAnimationFrame(() => this._animate());
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    cancelAnimationFrame(this._raf);
    this._ro?.disconnect();
    this.envRT?.dispose();
    this.renderer.dispose();
  }
}
