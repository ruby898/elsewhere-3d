import type { Vector3 } from 'three';

type ThreeCore = { Vector3: typeof Vector3 };

// Use the WebGL renderer's core module in production. In dev, both Three and
// Fiber use Vite's optimized dependency entry instead.
const builtCore = import.meta.env.PROD
  ? import.meta.glob<ThreeCore>('../../../node_modules/three/build/three.core.js')
  : {};
export const loadThreeCore = import.meta.env.DEV
  ? () => import('three')
  : builtCore['../../../node_modules/three/build/three.core.js'];
