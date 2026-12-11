import * as THREE from 'three';

export type Point = [number, number, number];

export function seededRandom(seed: number) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

export class Facets {
  private positions: number[] = [];
  private colors: number[] = [];
  private uvs: number[] = [];
  private tint = new THREE.Color();

  triangle(a: Point, b: Point, c: Point, color: string | THREE.Color, uv?: number[]) {
    this.positions.push(...a, ...b, ...c);
    this.tint.set(color);
    for (let i = 0; i < 3; i++) this.colors.push(this.tint.r, this.tint.g, this.tint.b);
    if (uv) this.uvs.push(...uv);
  }

  quad(a: Point, b: Point, c: Point, d: Point, color: string | THREE.Color) {
    this.triangle(a, b, c, color);
    this.triangle(a, c, d, color);
  }

  geometry() {
    const mesh = new THREE.BufferGeometry();
    mesh.setAttribute('position', new THREE.Float32BufferAttribute(this.positions, 3));
    mesh.setAttribute('color', new THREE.Float32BufferAttribute(this.colors, 3));
    if (this.uvs.length) mesh.setAttribute('uv', new THREE.Float32BufferAttribute(this.uvs, 2));
    mesh.computeVertexNormals();
    return mesh;
  }
}

export function branch(a: Point, b: Point, bottom: number, top: number, materialIndex = 0) {
  const start = new THREE.Vector3(...a);
  const end = new THREE.Vector3(...b);
  const direction = end.clone().sub(start);
  const geometry = new THREE.CylinderGeometry(top, bottom, direction.length(), 7);
  const quaternion = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
  geometry.applyQuaternion(quaternion).translate(...start.lerp(end, .5).toArray());
  const colors = [];
  const base = new THREE.Color(['#594032', '#654636', '#75513c', '#855e45'][materialIndex % 4]);
  for (let i = 0; i < geometry.attributes.position.count; i++) {
    const color = base.clone().multiplyScalar(.89 + (i % 7) * .043);
    colors.push(color.r, color.g, color.b);
  }
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  return geometry;
}

export function instanceGeometry(
  geometry: THREE.BufferGeometry,
  material: THREE.Material,
  items: { position: Point; scale: Point; rotation?: Point; color?: string | THREE.Color }[],
) {
  const mesh = new THREE.InstancedMesh(geometry, material, items.length);
  const transform = new THREE.Object3D();
  const color = new THREE.Color();
  for (const [i, item] of items.entries()) {
    transform.position.set(...item.position);
    transform.scale.set(...item.scale);
    transform.rotation.set(...(item.rotation ?? [0, 0, 0]));
    transform.updateMatrix();
    mesh.setMatrixAt(i, transform.matrix);
    if (item.color) mesh.setColorAt(i, color.set(item.color));
  }
  mesh.computeBoundingSphere();
  return mesh;
}

export function petalGeometry() {
  const mesh = new Facets();
  const rim: Point[] = [[0, 0, 0], [-.25, .05, .28], [-.49, .16, .64], [-.27, .19, .94],
    [.03, .17, 1], [.31, .12, .91], [.44, .08, .61], [.2, 0, .24]];
  for (let i = 0; i < rim.length; i++) {
    mesh.triangle([0, .005, .52], rim[(i + 1) % rim.length], rim[i], i < 4 ? '#fff3f5' : '#ffd5e2');
  }
  return mesh.geometry();
}
