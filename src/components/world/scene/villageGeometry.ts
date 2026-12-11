import * as THREE from 'three';
import { Facets, type Point } from './entranceGeometry';

export const villageMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .93, flatShading: true });
const prism = new THREE.BoxGeometry(1, 1, 1).toNonIndexed();
const stone = new THREE.IcosahedronGeometry(1, 0);
const pebble = new THREE.DodecahedronGeometry(1, 0);
const transform = new THREE.Object3D();
const vector = new THREE.Vector3();
const tint = new THREE.Color();
const faceColor = new THREE.Color();

function append(facets: Facets, geometry: THREE.BufferGeometry, color: string, variation: number) {
  const points = geometry.attributes.position;
  const indices = geometry.index;
  tint.set(color);
  const point = (i: number): Point => vector.fromBufferAttribute(points, indices ? indices.getX(i) : i)
    .applyMatrix4(transform.matrix).toArray();
  for (let i = 0; i < (indices?.count ?? points.count); i += 3) {
    faceColor.copy(tint).multiplyScalar(1 + Math.sin(i * 7.713) * variation);
    facets.triangle(point(i), point(i + 1), point(i + 2), faceColor);
  }
}

export function box(facets: Facets, position: Point, size: Point, color: string, rotation: Point = [0, 0, 0]) {
  transform.position.set(...position);
  transform.scale.set(...size);
  transform.rotation.set(...rotation);
  transform.updateMatrix();
  append(facets, prism, color, .055);
}

export function rock(facets: Facets, position: Point, size: Point, color: string, rotation: Point = [0, 0, 0], rounded = false) {
  transform.position.set(...position);
  transform.scale.set(...size);
  transform.rotation.set(...rotation);
  transform.updateMatrix();
  append(facets, rounded ? pebble : stone, color, .12);
}

const rods = new Map<number, THREE.CylinderGeometry>();

export function rod(facets: Facets, a: Point, b: Point, radius: number, color: string, tip = radius, sides = 6) {
  const end = new THREE.Vector3(...b);
  transform.position.set(...a);
  const axis = end.sub(transform.position);
  const length = axis.length();
  transform.position.addScaledVector(axis, .5);
  transform.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), axis.normalize());
  transform.scale.set(radius, length, radius);
  transform.updateMatrix();
  const key = sides + Math.round(tip / radius * 1000) * 32;
  let geometry = rods.get(key);
  if (!geometry) {
    geometry = new THREE.CylinderGeometry(tip / radius, 1, 1, sides);
    rods.set(key, geometry);
  }
  append(facets, geometry, color, .12);
}
