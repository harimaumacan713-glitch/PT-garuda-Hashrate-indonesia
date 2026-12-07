/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import * as topojson from 'topojson-client';
import * as d3 from 'd3';
import worldData from 'world-atlas/countries-110m.json';
import landData from 'world-atlas/land-110m.json';
import { GLOBAL_EXCHANGES, GlobalFinancialHub, getExchangeSessionStatus } from '../data/globalExchangesData';
import { RealTrade } from '../services/realtimeTradeStream';

export interface GlobeLayerSettings {
  showExchanges: boolean;
  showBorders: boolean;
  showLabels: boolean;
  showAtmosphere: boolean;
}

interface ActivePulse {
  mesh: THREE.Mesh;
  startTime: number;
  duration: number;
  maxScale: number;
  initialOpacity: number;
}

interface ActiveFloatingTag {
  sprite: THREE.Sprite;
  startPos: THREE.Vector3;
  startTime: number;
  duration: number;
}

interface ActiveArc {
  group: THREE.Group;
  line: THREE.Line;
  photon: THREE.Mesh;
  curve: THREE.QuadraticBezierCurve3;
  startTime: number;
  duration: number;
  fadeDuration: number;
}

interface LiveTradeMarker {
  id: string;
  pinMesh: THREE.Mesh;
  hitMesh: THREE.Mesh;
  trade: RealTrade;
  addedAt: number;
}

export class Global3DGlobeRenderer {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private cameraLight: THREE.DirectionalLight;
  private animationFrameId: number | null = null;
  private isDestroyed = false;

  // Globe Meshes
  private globeGroup: THREE.Group;
  private earthSphereMesh: THREE.Mesh | null = null;
  private bordersLineSegments: THREE.LineSegments | null = null;
  private atmosphereMesh: THREE.Mesh | null = null;
  private hubMarkersGroup: THREE.Group;
  private transactionsGroup: THREE.Group;
  private arcsGroup: THREE.Group;
  private starsPoints: THREE.Points | null = null;

  // Raycaster & Interaction
  private raycaster = new THREE.Raycaster();
  private pointer = new THREE.Vector2();
  private pointerDownPos = { x: 0, y: 0 };
  private hubHitMeshes: { mesh: THREE.Mesh; hub: GlobalFinancialHub }[] = [];
  private tradeHitMeshes: { mesh: THREE.Mesh; trade: RealTrade }[] = [];

  // Callbacks
  private onSelectHubCallback?: (hub: GlobalFinancialHub) => void;
  private onSelectTradeCallback?: (trade: RealTrade) => void;

  // Dynamic animations
  private hubPulseRings: { mesh: THREE.Mesh; baseScale: number; speed: number; phase: number }[] = [];
  private activePulses: ActivePulse[] = [];
  private activeFloatingTags: ActiveFloatingTag[] = [];
  private activeArcs: ActiveArc[] = [];
  private liveTradeMarkers: LiveTradeMarker[] = [];
  private readonly MAX_ACTIVE_PINS = 24;

  // Camera glide animation
  private targetCameraPos: THREE.Vector3 | null = null;
  private isGliding = false;

  constructor(
    container: HTMLElement, 
    onSelectHub?: (hub: GlobalFinancialHub) => void,
    onSelectTrade?: (trade: RealTrade) => void
  ) {
    this.container = container;
    this.onSelectHubCallback = onSelectHub;
    this.onSelectTradeCallback = onSelectTrade;

    const width = Math.max(10, container.clientWidth);
    const height = Math.max(10, container.clientHeight);
    const aspect = width / height;

    // 1. Scene setup - Deep Space pitch black
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x000000);

    // 2. Camera setup with FOV = 40
    this.camera = new THREE.PerspectiveCamera(40, aspect, 1, 2000);
    
    // Calculate initial optimal camera distance so globe sphere (R=100)
    // fits comfortably inside the viewport without being too large or clipped!
    const initialDist = this.calculateOptimalCameraDistance(width, height);
    
    // Position camera looking directly at Indonesia & Southeast Asia (lat: 12°N, lon: 114°E)
    // Tilted slightly from North to show China/Mongolia at top, Indonesia in center, Australia at bottom
    const indoPos = this.latLonToVector3(12.0, 114.0, initialDist);
    this.camera.position.copy(indoPos);
    this.camera.lookAt(0, 0, 0);

    // 3. WebGLRenderer setup
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
      alpha: false
    });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.25;
    
    // Append to container
    container.innerHTML = '';
    container.appendChild(this.renderer.domElement);

    // 4. OrbitControls
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.05;
    this.controls.minDistance = 140;
    this.controls.maxDistance = 650;
    this.controls.rotateSpeed = 0.7;
    this.controls.zoomSpeed = 0.85;
    this.controls.autoRotate = false;
    this.controls.autoRotateSpeed = 0.4;

    // 5. Balanced Omnidirectional Lighting Rig (Eliminates pitch black shadows)
    // Camera light that always illuminates the face currently viewed by user
    this.cameraLight = new THREE.DirectionalLight(0xffffff, 1.3);
    this.cameraLight.position.set(0, 0, 1);
    this.camera.add(this.cameraLight);
    this.scene.add(this.camera);

    // Global ambient illumination so all continents are clearly visible
    const ambientLight = new THREE.AmbientLight(0xffffff, 1.9);
    this.scene.add(ambientLight);

    // Hemisphere light for natural earth tone bounce
    const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 1.1);
    this.scene.add(hemiLight);

    // Top soft directional light for natural sphere 3D curvature
    const topLight = new THREE.DirectionalLight(0x93c5fd, 0.6);
    topLight.position.set(0, 300, 100);
    this.scene.add(topLight);

    // 6. Stars background
    this.setupStars();

    // 7. Globe Group
    this.globeGroup = new THREE.Group();
    this.scene.add(this.globeGroup);

    // 8. Financial Hubs Group
    this.hubMarkersGroup = new THREE.Group();
    this.globeGroup.add(this.hubMarkersGroup);

    // 9. Real-Time Transactions & Arcs Groups
    this.arcsGroup = new THREE.Group();
    this.globeGroup.add(this.arcsGroup);

    this.transactionsGroup = new THREE.Group();
    this.globeGroup.add(this.transactionsGroup);

    // 10. Build Earth Surface with visible dark slate land and crisp labels
    this.buildEarthSurface();
    this.buildCountryBorders();
    this.buildAtmosphere();
    this.buildFinancialHubs();

    // 11. Event listeners
    this.setupEventListeners();

    // 12. Start animation loop
    this.animate();
  }

  /**
   * Calculates camera distance dynamically so globe (R=100) fits comfortably (~75-80% height/width)
   * on any screen size, especially mobile phones in portrait mode.
   */
  private calculateOptimalCameraDistance(width: number, height: number): number {
    const aspect = width / height;
    const targetRadius = 100;

    if (aspect < 1.0) {
      // Portrait screen (mobile phone)
      const verticalFovRad = (this.camera.fov * Math.PI) / 360;
      const horizontalFovRad = 2 * Math.atan(Math.tan(verticalFovRad) * aspect);
      return (targetRadius / Math.sin(horizontalFovRad / 2)) * 1.18;
    } else {
      // Landscape screen (tablet/desktop)
      const verticalFovRad = (this.camera.fov * Math.PI) / 360;
      return (targetRadius / Math.sin(verticalFovRad)) * 1.20;
    }
  }

  private setupStars(): void {
    const starCount = 600;
    const starGeometry = new THREE.BufferGeometry();
    const positions = new Float32Array(starCount * 3);

    for (let i = 0; i < starCount; i++) {
      const radius = 700 + Math.random() * 300;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(Math.random() * 2 - 1);

      positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
      positions[i * 3 + 2] = radius * Math.cos(phi);
    }

    starGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const starMaterial = new THREE.PointsMaterial({
      color: 0x94a3b8,
      size: 1.4,
      transparent: true,
      opacity: 0.65
    });

    this.starsPoints = new THREE.Points(starGeometry, starMaterial);
    this.scene.add(this.starsPoints);
  }

  /**
   * Generates a high-contrast dark scientific Earth texture (4096x2048) matching
   * Copernicus Atmosphere / NASA Eyes style:
   * - Deep marine slate ocean (#131924) clearly distinct from outer space (#000000)
   * - Clearly visible dark slate landmass (#2d3748)
   * - Crisp coastlines and country borders (#52637a)
   * - Readable country names (#f8fafc)
   */
  private buildEarthSurface(): void {
    const canvas = document.createElement('canvas');
    canvas.width = 4096;
    canvas.height = 2048;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // 1. Ocean fill - Dark marine slate (clearly distinct from outer space black #000000)
    ctx.fillStyle = '#131924';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Setup Equirectangular projection
    const projection = d3.geoEquirectangular()
      .translate([canvas.width / 2, canvas.height / 2])
      .scale(canvas.width / (2 * Math.PI));

    const path = d3.geoPath(projection, ctx);

    // 2. Graticule (Lat/Lon grid) in subtle slate
    ctx.beginPath();
    ctx.strokeStyle = '#1e2838';
    ctx.lineWidth = 1.2;
    path(d3.geoGraticule10());
    ctx.stroke();

    // 3. Draw Landmasses from TopoJSON
    try {
      const landFeature = topojson.feature(landData as any, (landData as any).objects.land);
      
      // Base landmass fill - Visible slate grey
      ctx.beginPath();
      ctx.fillStyle = '#2d3748';
      path(landFeature);
      ctx.fill();

      // Coastlines - Crisp light slate outline
      ctx.beginPath();
      ctx.strokeStyle = '#4f627d';
      ctx.lineWidth = 2.0;
      path(landFeature);
      ctx.stroke();
    } catch (e) {
      console.warn('[3DGlobe] Land texture render fallback:', e);
    }

    // 4. Draw Individual Country Polygons and Borders
    try {
      const countriesGeo = topojson.feature(worldData as any, (worldData as any).objects.countries) as any;
      
      // Country boundary strokes
      ctx.beginPath();
      ctx.strokeStyle = '#5a6e8b';
      ctx.lineWidth = 1.4;
      path(countriesGeo);
      ctx.stroke();

      // 5. Render Country Labels cleanly directly on the texture
      const primaryCountries: { [key: string]: { label: string; offset?: [number, number] } } = {
        'Indonesia': { label: 'Indonesia', offset: [0, 0] },
        'Australia': { label: 'Australia', offset: [0, 0] },
        'China': { label: 'China', offset: [0, -4] },
        'India': { label: 'India', offset: [0, 0] },
        'Russia': { label: 'Russia', offset: [0, -10] },
        'Mongolia': { label: 'Mongolia', offset: [0, 0] },
        'Kazakhstan': { label: 'Kazakhstan', offset: [0, 0] },
        'Myanmar': { label: 'Myanmar', offset: [0, 0] },
        'Thailand': { label: 'Thailand', offset: [0, 0] },
        'Papua New Guinea': { label: 'Papua New Guinea', offset: [0, 0] },
        'Malaysia': { label: 'Malaysia', offset: [0, 0] },
        'Philippines': { label: 'Philippines', offset: [0, 0] },
        'Japan': { label: 'Japan', offset: [0, 0] },
        'Turkmenistan': { label: 'Turkmenistan', offset: [0, 0] },
        'Iran': { label: 'Iran', offset: [0, 0] },
        'Saudi Arabia': { label: 'Saudi Arabia', offset: [0, 0] },
        'United States of America': { label: 'United States', offset: [0, 0] },
        'Canada': { label: 'Canada', offset: [0, 0] },
        'Brazil': { label: 'Brazil', offset: [0, 0] },
        'United Kingdom': { label: 'United Kingdom', offset: [0, 0] },
        'Germany': { label: 'Germany', offset: [0, 0] },
        'South Africa': { label: 'South Africa', offset: [0, 0] }
      };

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      for (const feat of countriesGeo.features) {
        const countryName = feat.properties?.name;
        if (!countryName) continue;

        const config = primaryCountries[countryName];
        if (config) {
          const centroid = d3.geoCentroid(feat);
          const coords = projection([
            centroid[0] + (config.offset?.[0] || 0),
            centroid[1] + (config.offset?.[1] || 0)
          ]);

          if (coords) {
            const isHero = ['Indonesia', 'Australia', 'China', 'India', 'Russia'].includes(countryName);

            // Text drop shadow for high contrast legibility
            ctx.shadowColor = 'rgba(0, 0, 0, 0.95)';
            ctx.shadowBlur = 6;
            ctx.shadowOffsetX = 0;
            ctx.shadowOffsetY = 1;

            if (isHero) {
              ctx.font = 'bold 28px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
              ctx.fillStyle = '#ffffff'; // Crisp white
            } else {
              ctx.font = 'bold 21px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
              ctx.fillStyle = '#e2e8f0'; // Readable light slate
            }

            ctx.fillText(config.label, coords[0], coords[1]);

            // Reset shadow
            ctx.shadowColor = 'transparent';
            ctx.shadowBlur = 0;
          }
        }
      }
    } catch (err) {
      console.warn('[3DGlobe] Country labels render notice:', err);
    }

    // Create Canvas Texture
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = this.renderer.capabilities.getMaxAnisotropy();
    texture.needsUpdate = true;

    // Use MeshLambertMaterial with balanced ambient reflection
    const sphereGeometry = new THREE.SphereGeometry(100, 64, 64);
    const sphereMaterial = new THREE.MeshLambertMaterial({
      map: texture,
      reflectivity: 0.15
    });

    this.earthSphereMesh = new THREE.Mesh(sphereGeometry, sphereMaterial);
    this.globeGroup.add(this.earthSphereMesh);
  }

  /**
   * Builds vector country borders in 3D directly from TopoJSON
   * as THREE.LineSegments hovering slightly above the sphere (R = 100.25).
   */
  private buildCountryBorders(): void {
    try {
      const countriesObj = (worldData as any).objects.countries;
      const bordersMesh = topojson.mesh(worldData as any, countriesObj, (a: any, b: any) => a !== b);
      
      const linePositions: number[] = [];
      const radius = 100.25;

      if (bordersMesh && bordersMesh.coordinates) {
        for (const line of bordersMesh.coordinates) {
          for (let i = 0; i < line.length - 1; i++) {
            const p1 = line[i];
            const p2 = line[i + 1];

            const v1 = this.latLonToVector3(p1[1], p1[0], radius);
            const v2 = this.latLonToVector3(p2[1], p2[0], radius);

            linePositions.push(v1.x, v1.y, v1.z);
            linePositions.push(v2.x, v2.y, v2.z);
          }
        }
      }

      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(linePositions, 3));

      // Crisp vector border material
      const material = new THREE.LineBasicMaterial({
        color: 0x71829d,
        transparent: true,
        opacity: 0.88,
        linewidth: 1
      });

      this.bordersLineSegments = new THREE.LineSegments(geometry, material);
      this.globeGroup.add(this.bordersLineSegments);
    } catch (err) {
      console.warn('[3DGlobe] Borders generation error:', err);
    }
  }

  /**
   * Atmospheric Fresnel limb glow shell (R = 101.8)
   */
  private buildAtmosphere(): void {
    const atmosphereGeometry = new THREE.SphereGeometry(101.8, 48, 48);

    const atmosphereVertexShader = `
      varying vec3 vNormal;
      void main() {
        vNormal = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `;

    const atmosphereFragmentShader = `
      varying vec3 vNormal;
      void main() {
        float intensity = pow(0.62 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 2.8);
        gl_FragColor = vec4(0.28, 0.58, 0.95, 1.0) * intensity * 0.75;
      }
    `;

    const atmosphereMaterial = new THREE.ShaderMaterial({
      vertexShader: atmosphereVertexShader,
      fragmentShader: atmosphereFragmentShader,
      blending: THREE.AdditiveBlending,
      side: THREE.BackSide,
      transparent: true,
      depthWrite: false
    });

    this.atmosphereMesh = new THREE.Mesh(atmosphereGeometry, atmosphereMaterial);
    this.globeGroup.add(this.atmosphereMesh);
  }

  /**
   * Financial center markers with interactive 3D pins and pulse rings.
   */
  private buildFinancialHubs(): void {
    this.hubMarkersGroup.clear();
    this.hubHitMeshes = [];
    this.hubPulseRings = [];

    const hubPinGeo = new THREE.SphereGeometry(1.2, 16, 16);
    const ringGeo = new THREE.RingGeometry(1.6, 2.3, 32);

    GLOBAL_EXCHANGES.forEach((hub, idx) => {
      const session = getExchangeSessionStatus(hub);
      const isIndo = hub.id === 'IDX';

      const pinColor = isIndo ? 0x00B26A : (session.isOpen ? 0x10b981 : 0x94a3b8);
      
      const pinMat = new THREE.MeshBasicMaterial({
        color: pinColor,
        toneMapped: false
      });

      const pinMesh = new THREE.Mesh(hubPinGeo, pinMat);
      const pinPos = this.latLonToVector3(hub.lat, hub.lon, 101.2);
      pinMesh.position.copy(pinPos);
      pinMesh.lookAt(0, 0, 0);

      // Hit testing target mesh
      const hitTargetGeo = new THREE.SphereGeometry(5.0, 8, 8);
      const hitTargetMat = new THREE.MeshBasicMaterial({ visible: false });
      const hitMesh = new THREE.Mesh(hitTargetGeo, hitTargetMat);
      hitMesh.position.copy(pinPos);
      this.hubHitMeshes.push({ mesh: hitMesh, hub });
      this.hubMarkersGroup.add(hitMesh);

      // Radar Pulse Ring
      const ringMat = new THREE.MeshBasicMaterial({
        color: pinColor,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.65,
        depthWrite: false
      });
      const ringMesh = new THREE.Mesh(ringGeo, ringMat);
      ringMesh.position.copy(this.latLonToVector3(hub.lat, hub.lon, 101.35));
      ringMesh.lookAt(0, 0, 0);

      this.hubPulseRings.push({
        mesh: ringMesh,
        baseScale: 1.0,
        speed: 1.5 + (idx % 3) * 0.4,
        phase: (idx * 0.7) % Math.PI
      });

      this.hubMarkersGroup.add(pinMesh);
      this.hubMarkersGroup.add(ringMesh);
    });
  }

  // =========================================================================
  // REAL-TIME TRANSACTION ANIMATION ENGINE (ON 3D GLOBE)
  // =========================================================================

  /**
   * Dispatches a real-time transaction event directly onto the 3D globe:
   * 1. Pulse animation at the verified exchange matching server node.
   * 2. Flash light beacon particle.
   * 3. 3D Floating tag displaying asset pair and price.
   * 4. Interactive transaction pin (clickable to view trade details).
   * 5. 3D Arc line with moving photon along the route (when origin and target exist).
   */
  public addRealTransaction(trade: RealTrade): void {
    if (this.isDestroyed || !trade.originLocation) return;

    const origin = trade.originLocation;
    const isBuy = trade.side === 'BUY';
    const colorHex = isBuy ? 0x00E676 : 0xFF1744; // Green for BUY, Red for SELL
    const originPos = this.latLonToVector3(origin.lat, origin.lon, 101.4);

    // 1. Brief Pulse Animation at Origin Node
    const pulseRingGeo = new THREE.RingGeometry(1.5, 2.5, 32);
    const pulseRingMat = new THREE.MeshBasicMaterial({
      color: colorHex,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.95,
      depthWrite: false
    });
    const pulseRingMesh = new THREE.Mesh(pulseRingGeo, pulseRingMat);
    pulseRingMesh.position.copy(originPos);
    pulseRingMesh.lookAt(0, 0, 0);
    this.transactionsGroup.add(pulseRingMesh);

    this.activePulses.push({
      mesh: pulseRingMesh,
      startTime: performance.now(),
      duration: 2200, // 2.2 seconds
      maxScale: 5.0,
      initialOpacity: 0.95
    });

    // 2. Flash Beacon Particle
    const flashGeo = new THREE.SphereGeometry(1.6, 12, 12);
    const flashMat = new THREE.MeshBasicMaterial({
      color: colorHex,
      toneMapped: false,
      transparent: true,
      opacity: 1.0
    });
    const flashMesh = new THREE.Mesh(flashGeo, flashMat);
    flashMesh.position.copy(this.latLonToVector3(origin.lat, origin.lon, 101.6));
    this.transactionsGroup.add(flashMesh);

    this.activePulses.push({
      mesh: flashMesh,
      startTime: performance.now(),
      duration: 1200,
      maxScale: 2.2,
      initialOpacity: 1.0
    });

    // 3. 3D Floating Tag with Trade Information
    this.createFloatingTag(trade, originPos, isBuy);

    // 4. Interactive Transaction Pin on the Globe Surface
    this.addInteractiveTradePin(trade, originPos, colorHex);

    // 5. 3D Arc with Moving Photon (when verified destination exists)
    if (trade.targetLocation) {
      this.createTransactionArc(origin, trade.targetLocation, colorHex);
    }
  }

  /**
   * Creates a canvas-based 3D floating tag showing the trade execution
   */
  private createFloatingTag(trade: RealTrade, originPos: THREE.Vector3, isBuy: boolean): void {
    const canvas = document.createElement('canvas');
    canvas.width = 320;
    canvas.height = 80;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Background pill
    ctx.fillStyle = 'rgba(7, 12, 20, 0.92)';
    ctx.strokeStyle = isBuy ? '#00E676' : '#FF1744';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(8, 8, canvas.width - 16, canvas.height - 16, 18);
    ctx.fill();
    ctx.stroke();

    // Side badge
    ctx.fillStyle = isBuy ? '#00E676' : '#FF1744';
    ctx.beginPath();
    ctx.arc(38, 40, 12, 0, Math.PI * 2);
    ctx.fill();

    // Text: Symbol & Price
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    const sideText = isBuy ? 'BUY' : 'SELL';
    const priceFormatted = trade.price >= 1000 
      ? `$${trade.price.toLocaleString('en-US', { maximumFractionDigits: 1 })}` 
      : `$${trade.price.toFixed(3)}`;
    
    ctx.fillText(`${sideText} ${trade.symbol}`, 62, 30);

    ctx.font = '18px monospace';
    ctx.fillStyle = isBuy ? '#4ade80' : '#f87171';
    ctx.fillText(`${priceFormatted} · ${trade.quantity.toFixed(4)}`, 62, 54);

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;

    const spriteMat = new THREE.SpriteMaterial({
      map: texture,
      transparent: true,
      opacity: 1.0,
      depthTest: false
    });

    const sprite = new THREE.Sprite(spriteMat);
    sprite.scale.set(16, 4, 1);
    sprite.position.copy(originPos.clone().multiplyScalar(1.03));
    this.transactionsGroup.add(sprite);

    this.activeFloatingTags.push({
      sprite,
      startPos: sprite.position.clone(),
      startTime: performance.now(),
      duration: 2500
    });
  }

  /**
   * Adds an interactive pin for this trade on the globe (capped at MAX_ACTIVE_PINS)
   */
  private addInteractiveTradePin(trade: RealTrade, pos: THREE.Vector3, colorHex: number): void {
    // If maximum reached, prune oldest
    if (this.liveTradeMarkers.length >= this.MAX_ACTIVE_PINS) {
      const oldest = this.liveTradeMarkers.shift();
      if (oldest) {
        this.transactionsGroup.remove(oldest.pinMesh);
        this.transactionsGroup.remove(oldest.hitMesh);
        if (oldest.pinMesh.geometry) oldest.pinMesh.geometry.dispose();
        if (oldest.pinMesh.material) (oldest.pinMesh.material as THREE.Material).dispose();
        // Remove from hit test list
        this.tradeHitMeshes = this.tradeHitMeshes.filter(m => m.mesh !== oldest.hitMesh);
      }
    }

    const pinGeo = new THREE.SphereGeometry(1.4, 12, 12);
    const pinMat = new THREE.MeshBasicMaterial({
      color: colorHex,
      toneMapped: false
    });
    const pinMesh = new THREE.Mesh(pinGeo, pinMat);
    pinMesh.position.copy(pos);

    // Hit area for clicking
    const hitGeo = new THREE.SphereGeometry(6.0, 8, 8);
    const hitMat = new THREE.MeshBasicMaterial({ visible: false });
    const hitMesh = new THREE.Mesh(hitGeo, hitMat);
    hitMesh.position.copy(pos);

    this.transactionsGroup.add(pinMesh);
    this.transactionsGroup.add(hitMesh);

    this.tradeHitMeshes.push({ mesh: hitMesh, trade });
    this.liveTradeMarkers.push({
      id: trade.id,
      pinMesh,
      hitMesh,
      trade,
      addedAt: performance.now()
    });
  }

  /**
   * Creates an animated 3D parabolic arc over the globe with a traveling photon particle
   */
  private createTransactionArc(
    origin: { lat: number; lon: number },
    target: { lat: number; lon: number },
    colorHex: number
  ): void {
    const start = this.latLonToVector3(origin.lat, origin.lon, 100.8);
    const end = this.latLonToVector3(target.lat, target.lon, 100.8);

    // Great circle elevation: higher arc for longer distances
    const distance = start.distanceTo(end);
    if (distance < 2) return; // Ignore coincident points

    const elevation = Math.min(38, Math.max(12, distance * 0.22));
    const mid = start.clone().add(end).multiplyScalar(0.5).normalize().multiplyScalar(100.8 + elevation);

    const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
    const points = curve.getPoints(40);
    const curveGeo = new THREE.BufferGeometry().setFromPoints(points);

    const curveMat = new THREE.LineBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.65,
      linewidth: 1.5
    });

    const line = new THREE.Line(curveGeo, curveMat);

    // Photon particle traveling along the arc
    const photonGeo = new THREE.SphereGeometry(1.3, 12, 12);
    const photonMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      toneMapped: false
    });
    const photon = new THREE.Mesh(photonGeo, photonMat);
    photon.position.copy(start);

    const arcGroup = new THREE.Group();
    arcGroup.add(line);
    arcGroup.add(photon);
    this.arcsGroup.add(arcGroup);

    this.activeArcs.push({
      group: arcGroup,
      line,
      photon,
      curve,
      startTime: performance.now(),
      duration: 1800, // 1.8 seconds travel
      fadeDuration: 800 // 0.8 seconds fade out
    });
  }

  /**
   * Helper: Convert lat/lon degrees to Three.js Cartesian coordinate on sphere of radius R
   */
  public latLonToVector3(lat: number, lon: number, radius: number): THREE.Vector3 {
    const latRad = lat * (Math.PI / 180);
    const lonRad = lon * (Math.PI / 180);

    const x = radius * Math.cos(latRad) * Math.cos(lonRad);
    const y = radius * Math.sin(latRad);
    const z = -radius * Math.cos(latRad) * Math.sin(lonRad);

    return new THREE.Vector3(x, y, z);
  }

  /**
   * Smoothly glides the camera to focus on a specific lat/lon
   */
  public focusLocation(lat: number, lon: number, distance?: number): void {
    const dist = distance || this.calculateOptimalCameraDistance(
      this.container.clientWidth, 
      this.container.clientHeight
    );
    const targetPos = this.latLonToVector3(lat, lon, dist);
    this.targetCameraPos = targetPos;
    this.isGliding = true;
  }

  /**
   * Focuses on Indonesia & Southeast Asia (lat: 12°N, lon: 114°E)
   * Exact framing from user's reference image
   */
  public focusIndonesia(): void {
    const dist = this.calculateOptimalCameraDistance(
      this.container.clientWidth, 
      this.container.clientHeight
    );
    this.focusLocation(12.0, 114.0, dist);
  }

  public toggleAutoRotate(enabled?: boolean): boolean {
    if (enabled !== undefined) {
      this.controls.autoRotate = enabled;
    } else {
      this.controls.autoRotate = !this.controls.autoRotate;
    }
    return this.controls.autoRotate;
  }

  public getAutoRotate(): boolean {
    return this.controls.autoRotate;
  }

  public zoomIn(): void {
    this.camera.position.multiplyScalar(0.85);
    this.controls.update();
  }

  public zoomOut(): void {
    this.camera.position.multiplyScalar(1.18);
    this.controls.update();
  }

  public resetView(): void {
    this.focusIndonesia();
  }

  public updateLayerVisibility(settings: GlobeLayerSettings): void {
    if (this.hubMarkersGroup) {
      this.hubMarkersGroup.visible = settings.showExchanges;
    }
    if (this.bordersLineSegments) {
      this.bordersLineSegments.visible = settings.showBorders;
    }
    if (this.atmosphereMesh) {
      this.atmosphereMesh.visible = settings.showAtmosphere;
    }
  }

  private setupEventListeners(): void {
    const dom = this.renderer.domElement;

    dom.addEventListener('pointerdown', (e) => {
      this.pointerDownPos = { x: e.clientX, y: e.clientY };
    });

    dom.addEventListener('pointerup', (e) => {
      const dx = Math.abs(e.clientX - this.pointerDownPos.x);
      const dy = Math.abs(e.clientY - this.pointerDownPos.y);

      if (dx < 6 && dy < 6) {
        this.handleClick(e);
      }
    });

    window.addEventListener('resize', this.handleResize);
  }

  private handleClick(event: PointerEvent): void {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(this.pointer, this.camera);

    // 1. Check live trade markers first
    const tradeHitObjects = this.tradeHitMeshes.map(m => m.mesh);
    const tradeIntersects = this.raycaster.intersectObjects(tradeHitObjects, false);

    if (tradeIntersects.length > 0) {
      const hit = tradeIntersects[0].object;
      const matched = this.tradeHitMeshes.find(m => m.mesh === hit);
      if (matched && this.onSelectTradeCallback) {
        this.onSelectTradeCallback(matched.trade);
        return;
      }
    }

    // 2. Check financial hub markers
    const hubHitObjects = this.hubHitMeshes.map(m => m.mesh);
    const hubIntersects = this.raycaster.intersectObjects(hubHitObjects, false);

    if (hubIntersects.length > 0) {
      const hit = hubIntersects[0].object;
      const matched = this.hubHitMeshes.find(m => m.mesh === hit);
      if (matched) {
        const dist = this.calculateOptimalCameraDistance(
          this.container.clientWidth, 
          this.container.clientHeight
        ) * 0.85;
        this.focusLocation(matched.hub.lat, matched.hub.lon, dist);
        if (this.onSelectHubCallback) {
          this.onSelectHubCallback(matched.hub);
        }
      }
    }
  }

  private handleResize = (): void => {
    if (this.isDestroyed || !this.container) return;
    const width = this.container.clientWidth;
    const height = this.container.clientHeight;

    if (width > 0 && height > 0) {
      this.camera.aspect = width / height;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(width, height);
    }
  };

  public resize(): void {
    this.handleResize();
  }

  private animate = (): void => {
    if (this.isDestroyed) return;

    this.animationFrameId = requestAnimationFrame(this.animate);

    const now = performance.now();
    const timeSec = now * 0.001;

    // 1. Smooth Camera Glide
    if (this.isGliding && this.targetCameraPos) {
      this.camera.position.lerp(this.targetCameraPos, 0.06);
      this.camera.lookAt(0, 0, 0);

      if (this.camera.position.distanceTo(this.targetCameraPos) < 1.0) {
        this.camera.position.copy(this.targetCameraPos);
        this.isGliding = false;
        this.targetCameraPos = null;
      }
    }

    // 2. Animate Financial Hub Radar Rings
    for (const item of this.hubPulseRings) {
      const progress = ((timeSec * item.speed + item.phase) % 2.0) / 2.0;
      const scale = 1.0 + progress * 2.2;
      const opacity = Math.max(0, 0.65 * (1.0 - progress));

      item.mesh.scale.set(scale, scale, 1);
      (item.mesh.material as THREE.MeshBasicMaterial).opacity = opacity;
    }

    // 3. Animate Real-Time Transaction Pulse Rings & Flash Beacons
    for (let i = this.activePulses.length - 1; i >= 0; i--) {
      const item = this.activePulses[i];
      const elapsed = now - item.startTime;
      const t = elapsed / item.duration;

      if (t >= 1.0) {
        this.transactionsGroup.remove(item.mesh);
        if (item.mesh.geometry) item.mesh.geometry.dispose();
        if (item.mesh.material) (item.mesh.material as THREE.Material).dispose();
        this.activePulses.splice(i, 1);
      } else {
        const scale = 1.0 + (item.maxScale - 1.0) * t;
        item.mesh.scale.set(scale, scale, 1);
        const mat = item.mesh.material as THREE.MeshBasicMaterial;
        mat.opacity = item.initialOpacity * (1.0 - t);
      }
    }

    // 4. Animate 3D Floating Tags (Elevate & Fade)
    for (let i = this.activeFloatingTags.length - 1; i >= 0; i--) {
      const tag = this.activeFloatingTags[i];
      const elapsed = now - tag.startTime;
      const t = elapsed / tag.duration;

      if (t >= 1.0) {
        this.transactionsGroup.remove(tag.sprite);
        if (tag.sprite.material.map) tag.sprite.material.map.dispose();
        tag.sprite.material.dispose();
        this.activeFloatingTags.splice(i, 1);
      } else {
        // Gently float outward from globe
        const currentElev = 1.0 + t * 0.04;
        tag.sprite.position.copy(tag.startPos.clone().multiplyScalar(currentElev));
        tag.sprite.material.opacity = Math.max(0, 1.0 - Math.pow(t, 2));
      }
    }

    // 5. Animate 3D Transaction Arcs & Flying Photons
    for (let i = this.activeArcs.length - 1; i >= 0; i--) {
      const arc = this.activeArcs[i];
      const elapsed = now - arc.startTime;
      const tTravel = Math.min(1.0, elapsed / arc.duration);

      // Move photon along curve
      if (tTravel < 1.0) {
        const currentPos = arc.curve.getPoint(tTravel);
        arc.photon.position.copy(currentPos);
      } else {
        // Travel complete, fade out
        const fadeElapsed = elapsed - arc.duration;
        const tFade = Math.min(1.0, fadeElapsed / arc.fadeDuration);

        if (tFade >= 1.0) {
          this.arcsGroup.remove(arc.group);
          if (arc.line.geometry) arc.line.geometry.dispose();
          if (arc.line.material) (arc.line.material as THREE.Material).dispose();
          if (arc.photon.geometry) arc.photon.geometry.dispose();
          if (arc.photon.material) (arc.photon.material as THREE.Material).dispose();
          this.activeArcs.splice(i, 1);
          continue;
        } else {
          const fadeOpacity = 0.65 * (1.0 - tFade);
          (arc.line.material as THREE.LineBasicMaterial).opacity = fadeOpacity;
          (arc.photon.material as THREE.MeshBasicMaterial).opacity = 1.0 - tFade;
        }
      }
    }

    // 6. Update Controls
    this.controls.update();

    // 7. Render
    this.renderer.render(this.scene, this.camera);
  };

  public destroy(): void {
    this.isDestroyed = true;
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }

    window.removeEventListener('resize', this.handleResize);

    this.controls.dispose();

    // Dispose Geometries and Materials
    this.scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.LineSegments || obj instanceof THREE.Points || obj instanceof THREE.Sprite) {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          if (Array.isArray(obj.material)) {
            obj.material.forEach(m => m.dispose());
          } else {
            obj.material.dispose();
          }
        }
      }
    });

    this.renderer.dispose();
    if (this.renderer.domElement && this.renderer.domElement.parentNode) {
      this.renderer.domElement.parentNode.removeChild(this.renderer.domElement);
    }
  }
}
