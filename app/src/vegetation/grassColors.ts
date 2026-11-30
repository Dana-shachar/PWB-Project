import * as THREE from 'three';
import { treeColors, type TreeSpecies } from '../trees/treeGenes';

// Grass colors, shared by the drawn grass (grassField.ts) and its panel's swatches (BiomePanel.tsx GrassSection).
// Dana (2026-11-28): grass hues follow the plants above them, so its hue turns from the trees' and shrubs' canopies;
// saturation and lightness stay the land's, so it keeps the planet's palette.

// The visible species' average canopy hue in degrees (a mean of angles, so 350° and 10° average to 0°); the land's
// hue when no species shows.
export function plantsHue(species: TreeSpecies[], landColor: string): number {
  let x = 0;
  let y = 0;
  const hsl = { h: 0, s: 0, l: 0 };
  for (const each of species) {
    if (!each.visible) continue;
    const colors = treeColors(each.genes, landColor);
    colors.canopyInner.clone().lerp(colors.canopyOuter, 0.5).getHSL(hsl, THREE.SRGBColorSpace);
    x += Math.cos(hsl.h * 2 * Math.PI);
    y += Math.sin(hsl.h * 2 * Math.PI);
  }
  if (x === 0 && y === 0) return new THREE.Color(landColor).getHSL(hsl, THREE.SRGBColorSpace).h * 360;
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}

// A grass color at an absolute hue (degrees), with the land's saturation and lightness scaled by these shares.
export function grassColor(landColor: string, hue: number, saturationShare: number, lightnessShare: number, target = new THREE.Color()): THREE.Color {
  const land = new THREE.Color(landColor).getHSL({ h: 0, s: 0, l: 0 }, THREE.SRGBColorSpace);
  const wrapped = (((hue % 360) + 360) % 360) / 360;
  return target.setHSL(wrapped, Math.min(land.s * saturationShare, 1), Math.min(land.l * lightnessShare, 0.95), THREE.SRGBColorSpace);
}

// How light each part is against the land, before Brightness: the tip clearly lighter than the base. TUNABLE
export const BASE_LIGHTNESS = 0.7;
export const TIP_LIGHTNESS = 1.2;
