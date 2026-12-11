import { Vector3 } from 'three';
import { ZONE_WAYPOINTS } from '../../../data/worldData';
import { canWalk, DOCK, HOUSE, PAVILION, STUDY, TREE, WORKSHOP } from './villageLayout';

const destinations: Partial<Record<(typeof ZONE_WAYPOINTS)[number]['id'], readonly [number, number, number]>> = {
  hub: TREE,
  'my-house': HOUSE,
  fields: [-20, 0, -2.6],
  workshop: WORKSHOP,
  study: STUDY,
  bamboo: PAVILION,
  pier: DOCK,
  'future-path': [30.5, 0, -3.8],
};

export function waypointFacing(x: number, z: number) {
  const waypoint = ZONE_WAYPOINTS.find(({ position }) => position[0] === x && position[2] === z);
  const target = waypoint && destinations[waypoint.id];
  return target ? Math.atan2(target[0] - x, target[2] - z) : Math.PI;
}

function clearLine(x: number, z: number, toX: number, toZ: number) {
  const length = Math.hypot(toX - x, toZ - z);
  const samples = Math.ceil(length / .08);
  for (let i = 1; i <= samples; i++) {
    const at = i / samples;
    const px = x + (toX - x) * at, pz = z + (toZ - z) * at;
    const margin = Math.min(.05, length * at * .5, length * (1 - at) * .5);
    if (!canWalk(px, pz)) return false;
    if (margin > 0 && (!canWalk(px - margin, pz) || !canWalk(px + margin, pz)
      || !canWalk(px, pz - margin) || !canWalk(px, pz + margin))) return false;
  }
  return true;
}

const cell = .5, minX = -33, minZ = -36, columns = 130, rows = 117;
const neighbors = [[0, 1], [1, 0], [0, -1], [-1, 0], [1, 1], [-1, 1], [-1, -1], [1, -1]];
const worldX = (index: number) => minX + (index % columns) * cell;
const worldZ = (index: number) => minZ + Math.floor(index / columns) * cell;

function nearestCell(x: number, z: number, connected: boolean) {
  const col = Math.max(0, Math.min(columns - 1, Math.round((x - minX) / cell)));
  const row = Math.max(0, Math.min(rows - 1, Math.round((z - minZ) / cell)));
  let nearest = -1, distance = Infinity;
  for (let j = Math.max(0, row - 8); j <= Math.min(rows - 1, row + 8); j++) {
    for (let i = Math.max(0, col - 8); i <= Math.min(columns - 1, col + 8); i++) {
      const cx = minX + i * cell, cz = minZ + j * cell;
      const gap = (cx - x) ** 2 + (cz - z) ** 2;
      if (gap >= distance || !canWalk(cx, cz) || (connected && !clearLine(x, z, cx, cz))) continue;
      nearest = j * columns + i;
      distance = gap;
    }
  }
  return nearest;
}

type Node = { index: number; score: number };

function addNode(heap: Node[], node: Node) {
  let cursor = heap.length;
  heap.push(node);
  while (cursor > 0) {
    const parent = (cursor - 1) >> 1;
    if (heap[parent].score <= node.score) break;
    heap[cursor] = heap[parent];
    cursor = parent;
  }
  heap[cursor] = node;
}

function takeNode(heap: Node[]) {
  const first = heap[0], tail = heap.pop()!;
  if (!heap.length) return first;
  let cursor = 0;
  while (cursor * 2 + 1 < heap.length) {
    let child = cursor * 2 + 1;
    if (child + 1 < heap.length && heap[child + 1].score < heap[child].score) child++;
    if (heap[child].score >= tail.score) break;
    heap[cursor] = heap[child];
    cursor = child;
  }
  heap[cursor] = tail;
  return first;
}

export function villageRoute(from: Vector3, target: Vector3) {
  if (clearLine(from.x, from.z, target.x, target.z)) return [target];
  const first = nearestCell(from.x, from.z, true), last = nearestCell(target.x, target.z, false);
  if (first < 0 || last < 0) return [];
  const goals = new Float32Array(columns * rows).fill(Infinity);
  const path = new Int32Array(columns * rows).fill(-1);
  const visited = new Uint8Array(columns * rows);
  const open: Node[] = [{ index: first, score: 0 }];
  const lastX = worldX(last), lastZ = worldZ(last);
  goals[first] = 0;
  while (open.length) {
    const current = takeNode(open).index;
    if (current === last) break;
    if (visited[current]) continue;
    visited[current] = 1;
    const x = worldX(current), z = worldZ(current);
    for (const [dx, dz] of neighbors) {
      const col = current % columns + dx, row = Math.floor(current / columns) + dz;
      if (col < 0 || col >= columns || row < 0 || row >= rows) continue;
      const next = row * columns + col;
      const score = goals[current] + (dx && dz ? Math.SQRT2 : 1) * cell;
      if (score >= goals[next]) continue;
      const nx = worldX(next), nz = worldZ(next);
      if (!clearLine(x, z, nx, nz)) continue;
      goals[next] = score;
      path[next] = current;
      addNode(open, { index: next, score: score + Math.hypot(nx - lastX, nz - lastZ) });
    }
  }
  if (goals[last] === Infinity) return [];

  const points = [];
  for (let step = last; step !== -1; step = path[step]) points.push(new Vector3(worldX(step), 0, worldZ(step)));
  if (clearLine(lastX, lastZ, target.x, target.z)) points.unshift(target);
  const route: Vector3[] = [];
  let anchor = from;
  while (points.length) {
    let next = points.length - 1;
    while (next > 0 && clearLine(anchor.x, anchor.z, points[next - 1].x, points[next - 1].z)) next--;
    anchor = points[next];
    route.push(anchor);
    points.length = next;
  }
  return route;
}
