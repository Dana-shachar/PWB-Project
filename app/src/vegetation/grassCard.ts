import * as THREE from 'three';

// The far grass picture: the real blades and weeds (grass shaders with GRASS_CARD) drawn once from above into a texture,
// as impostors capture plants (impostor.ts) and Ghost of Tsushima draws a far grass texture on the terrain. The ground
// tiles it without visible repeats (grassCardTile in chunk.frag.glsl); its mipmaps give the true average color far away.
// Recaptured only when a grass color changes.

const CARD_PIXELS = 512; // 8 m across: about 1.6 cm a pixel. TUNABLE
const KM = 0.001;

export class GrassCard {
  target = new THREE.WebGLRenderTarget(CARD_PIXELS, CARD_PIXELS, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping });
  private scene = new THREE.Scene();
  private camera: THREE.OrthographicCamera;
  private material: THREE.ShaderMaterial;
  private meshes: THREE.Mesh[] = [];
  private patchMeters: number;

  // geometry: the finest blade set; material: the grass material, recompiled with GRASS_CARD; patchMeters: its size.
  constructor(geometry: THREE.BufferGeometry, material: THREE.ShaderMaterial, patchMeters: number) {
    this.patchMeters = patchMeters;
    this.material = new THREE.ShaderMaterial({ vertexShader: material.vertexShader, fragmentShader: material.fragmentShader, uniforms: material.uniforms, defines: { GRASS_CARD: '' }, side: THREE.DoubleSide });
    const patch = patchMeters * KM;
    // The patch and its eight neighbors, so blades leaning in from outside fill the picture's rim.
    for (let j = -1; j <= 1; j++) {
      for (let i = -1; i <= 1; i++) {
        const mesh = new THREE.Mesh(geometry, this.material);
        mesh.position.set(i * patch, 0, j * patch);
        mesh.frustumCulled = false;
        this.meshes.push(mesh);
        this.scene.add(mesh);
      }
    }
    // Straight down onto the middle patch.
    this.camera = new THREE.OrthographicCamera(0, patch, 0, -patch, 0, 1);
    this.camera.position.set(0, 0.5, 0);
    this.camera.up.set(0, 0, -1);
    this.camera.lookAt(0, 0, 0);
  }

  // background: the shade between blades (the ground's grass color), wind held still for the capture.
  capture(renderer: THREE.WebGLRenderer, background: THREE.Color): void {
    const uniforms = this.material.uniforms;
    const saved = { wind: uniforms.uWind.value, time: uniforms.uTime.value };
    uniforms.uWind.value = 0;
    uniforms.uTime.value = 0;
    const previousTarget = renderer.getRenderTarget();
    const previousColor = renderer.getClearColor(new THREE.Color());
    const previousAlpha = renderer.getClearAlpha();
    renderer.setRenderTarget(this.target);
    renderer.setClearColor(background, 1);
    renderer.clear();
    renderer.render(this.scene, this.camera);
    renderer.setRenderTarget(previousTarget);
    renderer.setClearColor(previousColor, previousAlpha);
    uniforms.uWind.value = saved.wind;
    uniforms.uTime.value = saved.time;
  }

  get meters(): number {
    return this.patchMeters;
  }

  dispose(): void {
    this.target.dispose();
    this.material.dispose();
  }
}
