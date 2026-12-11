import { useMemo, useRef, type RefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Facets, petalGeometry, seededRandom, type Point } from './entranceGeometry';
import { rod, villageMaterial } from './villageGeometry';
import { meadowHeight } from './villageLayout';

const petalMaterial = new THREE.MeshStandardMaterial({
  vertexColors: true, roughness: .84, side: THREE.DoubleSide, emissive: '#e1979e', emissiveIntensity: .13,
});
const wingMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: .78 });
const blossomClusters = [[-10.5, -13.2], [2, -13.65], [-10.95, 8.6], [6.5, -5.53], [16.1, -5.64], [-7.6, -23.8]];
const butterflyHomes = [[-17.5, -1.1], [-19.6, -5.8], [-22.4, 2.75], [-17.85, 6.4],
  [10.2, -4.9], [16.07, -7.9], [16.8, -13.15], [17.23, 4.7]];
const wingTints = ['#f5bf71', '#fff4ce', '#dba795', '#f6d78c', '#f3d2b3', '#e0ab90', '#f5d080', '#eddaba'];

function wing() {
  const facets = new Facets();
  const hinge: Point = [0, 0, -.035], mid: Point = [.103, .013, -.034];
  const tips: Point[] = [[.044, .004, -.094], [.137, .015, -.135], [.185, .004, -.103], [.172, -.007, -.035],
    [.124, .001, -.010], [.144, .004, .050], [.102, -.006, .086], [.052, -.003, .053], [0, 0, .036]];
  tips.slice(1).forEach((tip, i) => facets.triangle(mid, tips[i], tip, i % 3 === 1 ? '#cfad76' : '#fff2d0'));
  facets.triangle(hinge, tips[0], mid, '#e6c38f');
  facets.triangle(hinge, mid, tips[8], '#e5bb83');
  return facets.geometry();
}

function atmosphere() {
  const random = seededRandom(282);
  const petals = Array.from({ length: 66 }, (_, i) => {
    const [cx, cz] = blossomClusters[i % blossomClusters.length];
    const x = cx + (random() - .5) * 4.6, z = cz + (random() - .5) * 4.45;
    return { x, z, y: meadowHeight(x, z), lift: 1.9 + random() * 2.5, seed: random(), rate: .047 + random() * .032,
      drift: .39 + random() * .53, size: .079 + random() * .058 };
  });
  const bodies = new Facets();
  rod(bodies, [0, 0, -.080], [0, 0, .085], .015, '#544238', .011, 5);
  for (const side of [-1, 1]) rod(bodies, [0, 0, -.074], [side * .025, .008, -.106], .004, '#665044', .003, 4);
  return { petals, petal: petalGeometry(), wing: wing(), body: bodies.geometry() };
}

export function ParticlesAndAtmosphere({ fishermanPosRef }: { fishermanPosRef: RefObject<THREE.Vector3> }) {
  const mesh = useMemo(atmosphere, []);
  const petals = useRef<THREE.InstancedMesh>(null);
  const wings = useRef<THREE.InstancedMesh>(null);
  const bodies = useRef<THREE.InstancedMesh>(null);
  const motion = useMemo(() => ({ root: new THREE.Object3D(), flap: new THREE.Object3D(), combined: new THREE.Matrix4() }), []);
  const colors = useMemo(() => wingTints.map(color => new THREE.Color(color)), []);

  useFrame(({ clock }) => {
    const time = clock.elapsedTime;
    const { root, flap, combined } = motion;
    if (petals.current) {
      mesh.petals.forEach((petal, i) => {
        const at = (time * petal.rate + petal.seed) % 1;
        const deltaX = petal.x - fishermanPosRef.current.x, deltaZ = petal.z - fishermanPosRef.current.z;
        const gust = Math.max(0, 1 - Math.hypot(deltaX, deltaZ) / 2.35) * (1 - at);
        root.position.set(petal.x + Math.sin(time * .72 + i) * .19 + (at - .5) * petal.drift + gust * deltaX * .24,
          petal.y + .10 + (1 - at) * petal.lift + gust * .39, petal.z + (at - .5) * .77 + gust * deltaZ * .23);
        root.rotation.set(time * 1.02 + i * 2.4, time * .71 + i, Math.sin(time + i) * .85);
        root.scale.setScalar(petal.size * Math.min(1, at * 11, (1 - at) * 12));
        root.updateMatrix();
        petals.current!.setMatrixAt(i, root.matrix);
      });
      petals.current.instanceMatrix.needsUpdate = true;
    }
    if (!wings.current || !bodies.current) return;
    butterflyHomes.forEach(([x, z], i) => {
      const cycle = time * (.65 + i % 3 * .16) + i * 2.39;
      const turn = Math.cos(cycle) * .85;
      const flightX = x + Math.sin(cycle) * 1.02, flightZ = z + Math.cos(cycle * .81) * .86;
      root.position.set(flightX, Math.max(.15, meadowHeight(flightX, flightZ)) + .62 + Math.sin(cycle * 1.8 + i) * .27, flightZ);
      root.rotation.set(.16 + Math.sin(cycle * 2.2) * .18, turn + i * .64, Math.sin(cycle) * .16);
      root.scale.setScalar(.64 + (i % 4) * .111);
      root.updateMatrix();
      bodies.current!.setMatrixAt(i, root.matrix);
      const lift = .25 + Math.sin(time * (19 + i % 4 * 2) + i) * .83;
      for (const side of [-1, 1]) {
        flap.rotation.z = side > 0 ? lift : Math.PI - lift;
        flap.updateMatrix();
        const index = i * 2 + Number(side > 0);
        wings.current!.setMatrixAt(index, combined.multiplyMatrices(root.matrix, flap.matrix));
      }
    });
    wings.current.instanceMatrix.needsUpdate = bodies.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <group name="Daytime petals and butterflies">
      <instancedMesh ref={petals} args={[mesh.petal, petalMaterial, mesh.petals.length]} frustumCulled={false} />
      <instancedMesh ref={bodies} args={[mesh.body, villageMaterial, butterflyHomes.length]} frustumCulled={false} />
      <instancedMesh ref={wings} args={[mesh.wing, wingMaterial, butterflyHomes.length * 2]} frustumCulled={false}
        onUpdate={instance => {
          colors.forEach((color, i) => {
            instance.setColorAt(i * 2, color);
            instance.setColorAt(i * 2 + 1, color);
          });
          if (instance.instanceColor) instance.instanceColor.needsUpdate = true;
        }} />
    </group>
  );
}
