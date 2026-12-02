import { useEffect, useRef, useState } from 'react';
import { PauseIcon, PlayIcon } from '../ui/icons';
import * as THREE from 'three';
import type { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type { SharedViewportRenderer } from '../scene/sharedViewportRenderer';
import { controls } from '../scene/controls';
import { ageGenes, applyTreeGenes, type TreeSpecies } from './treeGenes';
import { TreeBloom } from './treeBloom';
import { applyTreeLook, rebuildFireflies, showFullDetail, updateTreeLook, updateTreeWind, type TreeLighting } from './treeLook';
import { AlienTree } from './alienTree';

interface TreeViewCanvasProps {
  viewportRef: React.RefObject<HTMLDivElement | null>;
  sharedRenderer: SharedViewportRenderer;
  species: TreeSpecies[];
  landColor: string; // the planet's land color, which the species' hues turn from
  shade: Omit<TreeLighting, 'lightDirection' | 'lightIntensity' | 'ambient' | 'diffuseWrap'>; // the planet's toon shade
  wind: number; // the Atmosphere's Wind, Beaufort 0 to 12
}

// The Tree view's own light, from the same side as its sun lamp below. TUNABLE
const VIEW_LIGHT = { lightDirection: new THREE.Vector3(30, 60, 20), lightIntensity: 1, ambient: 0.55, diffuseWrap: 0.3 };

const TURN_SPEED = 0.6; // OrbitControls' autoRotateSpeed: about one turn every 100 s at 60 fps
const GAP_SHARE = 0.25; // space between neighboring trees around the ring, as a share of the widest one
// The Age slider: the ages the chunk builds (vegetation/treeScatter.ts AGES), named; the plants rebuild once a drag settles.
const AGE_STAGES = [
  { age: 0, name: 'Sprout' },
  { age: 0.35, name: 'Young' },
  { age: 0.65, name: 'Middle' },
  { age: 1, name: 'Adult' },
  { age: 2, name: 'Old' },
];
const AGE_DEBOUNCE_MS = 150;
const stageName = (age: number) => AGE_STAGES.reduce((best, stage) => (Math.abs(stage.age - age) < Math.abs(best.age - age) ? stage : best)).name;

function disposeTree(tree: AlienTree) {
  tree.traverse((object) => {
    if (object instanceof THREE.Mesh || object instanceof THREE.Points) {
      object.geometry.dispose();
      (object.material as THREE.Material).dispose();
    }
  });
}

// The Tree view: every species whose eye is on, side by side on a ground disc, slowly turning, to tune species in
// isolation as SpeedTree's modeler and EZ-Tree's own app do. Drawn by the shared renderer like the planet and the chunk.
export function TreeViewCanvas({ viewportRef, sharedRenderer, species, landColor, shade, wind }: TreeViewCanvasProps) {
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const orbitRef = useRef<OrbitControls | null>(null);
  const groundRef = useRef<THREE.Mesh | null>(null);
  const treesRef = useRef(new Map<string, { tree: AlienTree; shapeKey: string; fireflyKey: string; lookKey: string }>());
  const windRef = useRef(wind);
  windRef.current = wind;
  const framedRef = useRef(''); // the shown species last framed: editing a gene keeps the camera where it is
  const [turning, setTurning] = useState(true);
  const turnBtnRef = useRef<HTMLButtonElement | null>(null);
  const ageRowRef = useRef<HTMLDivElement | null>(null);
  const [age, setAge] = useState(1); // the slider, shown at once
  const [builtAge, setBuiltAge] = useState(1); // what the plants are built at, once a drag settles
  useEffect(() => {
    const timer = setTimeout(() => setBuiltAge(age), AGE_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [age]);

  // OrbitControls captures the pointer on the viewport's own pointerdown, so a press must stop at the controls natively
  // (React's handler runs after the viewport's), or the release lands on the viewport and the click is lost.
  useEffect(() => {
    const stop = (event: Event) => event.stopPropagation();
    const elements = [turnBtnRef.current, ageRowRef.current].filter((element) => element !== null);
    elements.forEach((element) => element.addEventListener('pointerdown', stop));
    return () => elements.forEach((element) => element.removeEventListener('pointerdown', stop));
  }, []);

  useEffect(() => {
    if (orbitRef.current) orbitRef.current.autoRotate = turning;
  }, [turning]);

  useEffect(() => {
    const element = viewportRef.current;
    if (!element) return;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x202022);
    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 2000);
    camera.position.set(40, 20, 40);
    const orbit = controls(camera, element);
    orbit.autoRotate = turning;
    orbit.autoRotateSpeed = TURN_SPEED;
    scene.add(new THREE.HemisphereLight(0xffffff, 0x404040, 1.2));
    const sun = new THREE.DirectionalLight(0xffffff, 2);
    sun.position.set(30, 60, 20);
    scene.add(sun);
    const ground = new THREE.Mesh(new THREE.CircleGeometry(1, 64), new THREE.MeshLambertMaterial({ color: 0x3a3a3c }));
    ground.rotation.x = -Math.PI / 2;
    scene.add(ground);
    sceneRef.current = scene;
    cameraRef.current = camera;
    orbitRef.current = orbit;
    groundRef.current = ground;
    const trees = treesRef.current;
    const bloom = new TreeBloom();
    sharedRenderer.registerView('tree', {
      scene,
      camera,
      elementRef: viewportRef,
      onFrame: (frameTime: number) => {
        orbit.update();
        const time = frameTime / 1000;
        let glow = 0;
        trees.forEach(({ tree }) => {
          updateTreeWind(tree, time, windRef.current);
          glow = Math.max(glow, (tree.leavesMesh.material as THREE.ShaderMaterial).uniforms?.uGlow?.value ?? 0);
        });
        bloom.setStrength(glow);
      },
      postRender: (renderer, left, bottom, width, height) => bloom.render(renderer, scene, camera, left, bottom, width, height),
    });
    return () => {
      sharedRenderer.unregisterView('tree');
      bloom.dispose();
      orbit.dispose();
      trees.forEach(({ tree }) => disposeTree(tree));
      trees.clear();
      ground.geometry.dispose();
      ground.material.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- built once; the species effect below adds and regenerates trees
  }, []);

  // Builds or regenerates only the species that changed, lays the visible ones in a row, and frames them all.
  useEffect(() => {
    const scene = sceneRef.current;
    const camera = cameraRef.current;
    const orbit = orbitRef.current;
    const ground = groundRef.current;
    if (!scene || !camera || !orbit || !ground) return;
    const trees = treesRef.current;
    const shown = species.filter((each) => each.visible);
    for (const [id, entry] of trees) {
      if (!shown.some((each) => each.id === id)) {
        scene.remove(entry.tree);
        disposeTree(entry.tree);
        trees.delete(id);
      }
    }
    // Only what changed is redone ([B203]): shape genes rebuild the tree, Fireflies only its lights, and the look
    // (hues, Color range, Glow, land color, shade) only updates uniforms.
    for (const each of shown) {
      const genes = ageGenes(each.genes, builtAge); // at the Age slider's age, as the chunk builds it
      const { hueTurn, leafOffset, trunkOffset, trunkTopOffset, tipTurn, hueRange, glow, fireflies, spread: _spread, ...shapeGenes } = genes; // Spread places trees on the chunk only
      const shapeKey = JSON.stringify(shapeGenes);
      const fireflyKey = String(fireflies); // their places come from shape genes (seed, leaf size), their number from this
      const lookKey = JSON.stringify([hueTurn, leafOffset, trunkOffset, trunkTopOffset, tipTurn, hueRange, glow, landColor, shade]);
      const lighting = { ...VIEW_LIGHT, ...shade };
      let entry = trees.get(each.id);
      if (!entry) {
        entry = { tree: new AlienTree(), shapeKey: '', fireflyKey: '', lookKey: '' };
        trees.set(each.id, entry);
        scene.add(entry.tree);
      }
      if (entry.shapeKey !== shapeKey) {
        applyTreeGenes(entry.tree, genes);
        entry.tree.generate();
        applyTreeLook(entry.tree, genes, landColor, lighting);
      } else {
        if (entry.fireflyKey !== fireflyKey) rebuildFireflies(entry.tree, genes, landColor);
        if (entry.lookKey !== lookKey || entry.fireflyKey !== fireflyKey) updateTreeLook(entry.tree, genes, landColor, lighting);
      }
      showFullDetail(entry.tree);
      entry.shapeKey = shapeKey;
      entry.fireflyKey = fireflyKey;
      entry.lookKey = lookKey;
    }
    // Laid out and framed only when the shown set changes: editing a gene leaves every plant and the camera in place.
    const shownKey = shown.map((each) => each.id).join(',');
    if (shownKey === framedRef.current) return;
    framedRef.current = shownKey;

    // A ring on the ground disc, neighbors spaced by the widest footprint, so the turntable shows each in turn.
    const widths = shown.map((each) => {
      const size = new THREE.Box3().setFromObject(trees.get(each.id)!.tree).getSize(new THREE.Vector3());
      return Math.max(size.x, size.z, 1);
    });
    const step = Math.max(1, ...widths) * (1 + GAP_SHARE);
    const ringRadius = shown.length > 1 ? step / (2 * Math.sin(Math.PI / shown.length)) : 0;
    shown.forEach((each, i) => {
      const angle = (i / shown.length) * Math.PI * 2;
      trees.get(each.id)!.tree.position.set(Math.cos(angle) * ringRadius, 0, Math.sin(angle) * ringRadius);
    });
    // Fits the trees' bounding sphere in the narrower of the two view angles, keeping the viewing angle.
    const box = new THREE.Box3();
    trees.forEach(({ tree }) => box.expandByObject(tree));
    if (box.isEmpty()) box.set(new THREE.Vector3(-5, 0, -5), new THREE.Vector3(5, 10, 5));
    const sphere = box.getBoundingSphere(new THREE.Sphere());
    ground.scale.setScalar(Math.max(sphere.radius * 1.2, 10));
    const halfVertical = THREE.MathUtils.degToRad(camera.fov / 2);
    const halfHorizontal = Math.atan(Math.tan(halfVertical) * Math.max(camera.aspect, 1e-3));
    const distance = (sphere.radius / Math.sin(Math.min(halfVertical, halfHorizontal))) * 1.05;
    const direction = camera.position.clone().sub(orbit.target).normalize();
    orbit.target.copy(sphere.center);
    camera.position.copy(sphere.center).addScaledVector(direction, distance);
    camera.far = distance * 4;
    camera.updateProjectionMatrix();
  }, [species, landColor, shade, builtAge]);

  return (
    <>
    <div className="gumball-zoom-row tree-view-age-row" ref={ageRowRef}>
      <span className="gumball-zoom-label">Age</span>
      <input
        type="range"
        className="gumball-zoom-input"
        min={0}
        max={2}
        step={0.05}
        value={age}
        onChange={(event) => setAge(Number(event.target.value))}
        title="The plants' age: sprout, young, middle, adult, old"
        aria-label="Age"
      />
      <span className="gumball-zoom-label tree-view-age-stage">{stageName(age)}</span>
    </div>
    <button
      type="button"
      className={'gumball-btn gumball-btn--square tree-view-turn-btn' + (turning ? ' gumball-btn--active' : '')}
      title={turning ? 'Stop turning' : 'Turn the trees'}
      aria-label={turning ? 'Stop turning' : 'Turn the trees'}
      aria-pressed={turning}
      ref={turnBtnRef}
      onClick={() => setTurning((on) => !on)}
    >
      {turning ? <PauseIcon /> : <PlayIcon />}
    </button>
    </>
  );
}
