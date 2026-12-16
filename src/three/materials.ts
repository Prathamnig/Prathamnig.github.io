import * as THREE from 'three'
import { cssColor } from './stage'

/* The site's real materials. All are physically based, so they only look
   right with the stage's environment map. */

/** Mirror chrome: the tether, the visor rim, the cuff band. */
export const chrome = () =>
  new THREE.MeshPhysicalMaterial({ color: cssColor('--scene-chrome', '#e8ecee'), metalness: 1, roughness: 0.12 })

/** Satin metal: softer reflections for large surfaces. */
export const satin = () =>
  new THREE.MeshPhysicalMaterial({ color: '#c9d0d4', metalness: 0.92, roughness: 0.3 })

/** Foil: chrome with a thin-film sheen that shifts with the viewing angle,
 * like a crumpled wrapper. The one place colour appears on the site. */
export const foil = () =>
  new THREE.MeshPhysicalMaterial({
    color: '#e4e8ea',
    metalness: 1,
    roughness: 0.16,
    iridescence: 0.7,
    iridescenceIOR: 1.3,
    iridescenceThicknessRange: [260, 420],
  })

/** Glazed porcelain: matte body under a clear glossy coat. */
export const porcelain = () =>
  new THREE.MeshPhysicalMaterial({
    color: cssColor('--scene-porcelain', '#dfe4e6'),
    metalness: 0,
    roughness: 0.42,
    clearcoat: 0.9,
    clearcoatRoughness: 0.16,
  })

/** Dark lacquer for contrast parts (gloves, boots, the cuff). */
export const lacquer = () =>
  new THREE.MeshPhysicalMaterial({
    color: cssColor('--scene-ink', '#1a2024'),
    metalness: 0.2,
    roughness: 0.36,
    clearcoat: 1,
    clearcoatRoughness: 0.1,
  })

/** Smoked glass: the astronaut's visor. */
export const smokedGlass = () =>
  new THREE.MeshPhysicalMaterial({
    color: '#1b2227',
    metalness: 0.4,
    roughness: 0.04,
    clearcoat: 1,
    iridescence: 0.6,
    iridescenceIOR: 1.25,
  })
