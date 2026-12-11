import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { seededRandom, type Point } from './entranceGeometry';

export function Timber({ at, size, color = '#705039', turn = 0 }: {
  at: Point; size: Point; color?: string; turn?: number;
}) {
  return (
    <mesh position={at} rotation-z={turn} castShadow receiveShadow>
      <boxGeometry args={size} />
      <meshStandardMaterial color={color} roughness={.91} />
    </mesh>
  );
}

const lathe = (profile: [radius: number, y: number][]) =>
  new THREE.LatheGeometry(profile.map(([radius, y]) => new THREE.Vector2(radius, y)), 14);
const potteryGeometry = {
  jug: lathe([[.02, 0], [.16, 0], [.23, .08], [.255, .24], [.22, .36], [.12, .44], [.095, .52], [.135, .57], [.112, .59], [.082, .565], [.071, .48]]),
  bowl: lathe([[.02, 0], [.085, 0], [.105, .025], [.15, .11], [.154, .13], [.138, .134], [.12, .092], [.065, .036], [0, .029]]),
  lamp: lathe([[.02, 0], [.12, 0], [.2, .044], [.245, .106], [.24, .125], [.216, .126], [.191, .082], [0, .061]]),
};

function Pottery({ shape, at, color }: { shape: keyof typeof potteryGeometry; at: Point; color: string }) {
  return (
    <mesh position={at} geometry={potteryGeometry[shape]} castShadow receiveShadow>
      <meshStandardMaterial color={color} roughness={.82} flatShading />
    </mesh>
  );
}

export function BambooSlips() {
  return (
    <group rotation-y={-.13}>
      {Array.from({ length: 14 }, (_, i) => (
        <group key={i} position-x={(i - 6.5) * .064}>
          <Timber at={[0, .026, .07]} size={[.057, .036, .66]} color={i % 3 ? '#caa467' : '#b78b54'} />
          {[0, 1, 2, 3].map(line => (
            <Timber key={line} at={[.006, .046, -.11 + .099 * line]} size={[.017, .002, .034]} turn={.1} color={i % 4 ? '#72533a' : '#987048'} />
          ))}
        </group>
      ))}
      {[-.19, .34].map(z => <Timber key={z} at={[0, .048, z]} size={[.93, .012, .021]} color="#836043" />)}
      <mesh position={[-.49, .105, .07]} rotation-x={Math.PI / 2} castShadow>
        <cylinderGeometry args={[.106, .106, .67, 13]} />
        <meshStandardMaterial color="#b58b54" roughness={.9} flatShading />
      </mesh>
      <mesh position={[-.49, .105, .407]} castShadow>
        <torusGeometry args={[.068, .01, 4, 14, 5.8]} />
        <meshStandardMaterial color="#735334" />
      </mesh>
      <group rotation-y={.29} position={[.76, 0, -.16]}>
        <Timber at={[0, .017, 0]} size={[.35, .024, .52]} color="#eee2bf" />
        <mesh position={[.16, .052, 0]} rotation-x={Math.PI / 2} castShadow>
          <cylinderGeometry args={[.055, .055, .54, 10]} />
          <meshStandardMaterial color="#e5d2a4" roughness={.93} />
        </mesh>
        <Timber at={[.21, .022, .26]} size={[.24, .044, .135]} color="#383633" />
      </group>
    </group>
  );
}

function Steam() {
  const steam = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const time = clock.elapsedTime;
    steam.current?.children.forEach((child, i) => {
      const mesh = child as THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
      const life = (time * .65 + i / 6) % 1;
      mesh.position.set(Math.sin(time * 2 + life * 6) * life * .10, .58 + life * .57, -.09 + life * .084);
      const scale = .024 + life * .09;
      mesh.scale.set(scale * .69, scale * 1.4, scale);
      mesh.material.opacity = Math.sin(life * Math.PI) * .16;
    });
  });
  return (
    <group ref={steam}>
      {Array.from({ length: 6 }, (_, i) => (
        <mesh key={i} renderOrder={4} raycast={() => null}>
          <icosahedronGeometry args={[1, 1]} />
          <meshBasicMaterial color="#fff1d5" transparent opacity={0} depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
}

export function WarmWine() {
  return (
    <>
      <Pottery shape="jug" at={[0, 0, -.09]} color="#a7593c" />
      <mesh position={[.21, .36, -.09]} rotation-z={-.23} castShadow>
        <torusGeometry args={[.124, .031, 6, 12]} />
        <meshStandardMaterial color="#965138" roughness={.84} flatShading />
      </mesh>
      <mesh position={[-.205, .25, -.02]} rotation={[.28, 0, .87]} geometry={potteryGeometry.jug} scale={[.35, .36, .35]} castShadow>
        <meshStandardMaterial color="#ad6042" roughness={.9} flatShading />
      </mesh>
      <Pottery shape="bowl" at={[-.39, 0, .23]} color="#8d9981" />
      <Pottery shape="bowl" at={[.34, 0, .22]} color="#d6c39e" />
      <mesh position={[.34, .09, .22]}><cylinderGeometry args={[.115, .115, .009, 14]} /><meshStandardMaterial color="#a86b36" roughness={.32} /></mesh>
      <group position={[.32, .019, .425]} rotation-y={.16}>
        {[-.028, .016].map(z => <Timber key={z} at={[0, 0, z]} size={[.48, .019, .018]} color="#5b3d2c" />)}
      </group>
      <Steam />
    </>
  );
}

export function CraftBox() {
  return (
    <group rotation-y={-.12}>
      {/* Solid bottom board (top at y = .11) */}
      <Timber at={[0, .055, 0]} size={[1.16, .11, .66]} color="#7a5136" />
      {/* Front & back walls */}
      {[-.295, .295].map(z => <Timber key={z} at={[0, .23, z]} size={[1.16, .28, .064]} color={z > 0 ? '#9e6d46' : '#80563a'} />)}
      {/* Left & right walls + sturdy handle uprights */}
      {[-.548, .548].map(x => (
        <group key={x}>
          <Timber at={[x, .23, 0]} size={[.064, .28, .53]} color="#754f35" />
          <Timber at={[x, .43, 0]} size={[.078, .44, .11]} color="#8e603e" />
        </group>
      ))}
      {/* Carry handle */}
      <mesh position={[0, .635, 0]} rotation-z={Math.PI / 2} castShadow receiveShadow>
        <cylinderGeometry args={[.038, .038, 1.18, 10]} />
        <meshStandardMaterial color="#b1875d" roughness={.88} flatShading />
      </mesh>
      {/* Wooden Luban ruler resting flat inside front cavity */}
      <group position={[-.12, .126, .145]} rotation-y={.05}>
        <Timber at={[0, 0, 0]} size={[.66, .026, .092]} color="#d2aa69" />
        {Array.from({ length: 11 }, (_, i) => (
          <Timber key={i} at={[-.27 + i * .054, .015, -.016]} size={[.006, .003, i % 5 ? .028 : .046]} color="#694936" />
        ))}
      </group>
      {/* Wooden hand plane resting neatly at back-left */}
      <group position={[-.23, .11, -.11]} rotation-y={-.06}>
        <Timber at={[0, .055, 0]} size={[.34, .11, .12]} color="#a07248" />
        <Timber at={[-.06, .088, 0]} size={[.03, .03, .22]} color="#6b4831" />
        <Timber at={[.02, .115, 0]} size={[.016, .11, .082]} turn={-.46} color="#484b4f" />
      </group>
      {/* Craftsman ink-line box (墨斗) resting flat at back-right */}
      <group position={[.25, .11, -.08]} rotation-y={-.18}>
        <Timber at={[0, .05, 0]} size={[.28, .10, .145]} color="#5c3e2b" />
        <Timber at={[-.07, .102, 0]} size={[.085, .01, .085]} color="#25221f" />
        <mesh position={[.065, .128, 0]} rotation-x={Math.PI / 2} castShadow>
          <cylinderGeometry args={[.062, .062, .082, 10]} />
          <meshStandardMaterial color="#73533b" roughness={.86} flatShading />
        </mesh>
        <mesh position={[.065, .128, 0]} rotation-x={Math.PI / 2}>
          <cylinderGeometry args={[.02, .02, .13, 8]} />
          <meshStandardMaterial color="#3c2a1e" roughness={.9} />
        </mesh>
      </group>
    </group>
  );
}

function paintLandscape() {
  const canvas = document.createElement('canvas');
  canvas.width = 384;
  canvas.height = 670;
  const ctx = canvas.getContext('2d')!;
  const random = seededRandom(148);
  ctx.fillStyle = '#eee3c7';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  for (let i = 0; i < 2200; i++) {
    ctx.fillStyle = i % 2 ? 'rgba(103,75,45,.035)' : 'rgba(255,254,225,.13)';
    ctx.fillRect(random() * 384, random() * 670, 1 + random() * 8, 1 + random() * 3);
  }
  const ridge = (x: number, y: number, width: number, height: number, ink: string) => {
    const wash = ctx.createLinearGradient(x, y - height, x, y);
    wash.addColorStop(0, ink);
    wash.addColorStop(1, 'rgba(101,94,73,.03)');
    ctx.beginPath();
    ctx.moveTo(x - width / 2, y);
    for (let i = 1; i < 27; i++) {
      const t = i / 27;
      ctx.lineTo(x + (t - .5) * width, y - height * Math.sin(Math.PI * t) ** (1.4 + random() * 1.2) * (.62 + random() * .37));
    }
    ctx.lineTo(x + width / 2, y);
    ctx.fillStyle = wash;
    ctx.fill();
  };
  ridge(275, 345, 190, 179, '#adad9d');
  ridge(203, 378, 210, 235, '#7b7c69');
  ridge(132, 404, 190, 286, '#595b4a');
  ridge(115, 406, 144, 233, '#686858');
  ridge(40, 501, 159, 118, '#747662');
  ridge(288, 580, 187, 128, '#4d5446');
  ridge(320, 619, 250, 108, '#59614c');
  ctx.strokeStyle = 'rgba(92,95,74,.37)';
  ctx.lineWidth = 1.3;
  for (let i = 0; i < 17; i++) {
    const x = 64 + random() * 233, y = 423 + random() * 124;
    ctx.beginPath();
    ctx.ellipse(x, y, 6 + random() * 30, 1.6, 0, 0, Math.PI);
    ctx.stroke();
  }
  for (let i = 0; i < 17; i++) {
    const x = 55 + random() * 284, y = 588 + random() * 48, height = 13 + random() * 31;
    ctx.strokeStyle = i % 2 ? '#555a47' : '#6f7058';
    ctx.lineWidth = 1 + random() * 2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x - 3, y - height * .65, x + 2, y - height);
    for (let b = 1; b <= 4; b++) {
      const branchY = y - height * b / 5, reach = 2 + (5 - b) * 2;
      ctx.moveTo(x - reach, branchY + 3);
      ctx.quadraticCurveTo(x - 3, branchY - 4, x + reach, branchY + 1);
    }
    ctx.stroke();
  }
  ctx.fillStyle = '#a65d47';
  ctx.fillRect(297, 104, 21, 21);
  ctx.strokeStyle = '#eec79d';
  ctx.strokeRect(301, 108, 13, 13);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

export function InkScroll() {
  const painting = useMemo(paintLandscape, []);
  useEffect(() => () => painting.dispose(), [painting]);
  return (
    <>
      <Timber at={[0, 0, 0]} size={[1.07, 1.72, .032]} color="#d6c39f" />
      <mesh position={[0, -.015, .018]} receiveShadow>
        <planeGeometry args={[.87, 1.46]} />
        <meshStandardMaterial map={painting} roughness={.98} />
      </mesh>
      {[-.86, .86].map(y => (
        <mesh key={y} position={[0, y, .018]} rotation-z={Math.PI / 2} castShadow>
          <cylinderGeometry args={[.041, .041, 1.19, 9]} />
          <meshStandardMaterial color="#65462f" roughness={.82} />
        </mesh>
      ))}
      <Timber at={[-.25, .974, .003]} size={[.55, .015, .019]} turn={.42} color="#6c5944" />
      <Timber at={[.25, .974, .003]} size={[.55, .015, .019]} turn={-.42} color="#6c5944" />
    </>
  );
}

export function BookChest() {
  return (
    <group rotation-y={-.15}>
      <Timber at={[0, .29, 0]} size={[1.3, .53, .76]} color="#88634a" />
      <Timber at={[0, .58, 0]} size={[1.35, .095, .8]} color="#ad8761" />
      {[-.13, .07].map(y => <Timber key={y} at={[0, y + .31, .383]} size={[1.26, .013, .008]} color="#6b4d39" />)}
      {[-.46, .46].map(x => <Timber key={x} at={[x, .06, 0]} size={[.12, .12, .73]} color="#614532" />)}
      <Timber at={[0, .51, .404]} size={[.145, .19, .024]} color="#49463d" />
      <Timber at={[0, .493, .42]} size={[.044, .035, .025]} color="#b29a73" />
      {['#777f6f', '#8a6660', '#5d6f6e'].map((color, i) => (
        <group key={color} position={[-.28 + i * .04, .64 + i * .075, .08]} rotation-y={.16 - i * .1}>
          <Timber at={[0, .031, 0]} size={[.56, .062, .36]} color="#d4c09a" />
          {[0, .062].map(y => <Timber key={y} at={[0, y, 0]} size={[.59, .014, .37]} color={color} />)}
          {[-.123, 0, .123].map(z => <Timber key={z} at={[-.247, .071, z]} size={[.029, .006, .013]} color="#cbb68e" />)}
        </group>
      ))}
    </group>
  );
}

export function OilLamp() {
  return (
    <>
      <Pottery shape="lamp" at={[0, 0, 0]} color="#a65f40" />
      <mesh position={[0, .09, 0]}>
        <cylinderGeometry args={[.2, .2, .012, 14]} />
        <meshStandardMaterial color="#86603b" roughness={.42} />
      </mesh>
      <Timber at={[.12, .11, .02]} size={[.12, .018, .018]} turn={.24} color="#5a493e" />
    </>
  );
}

export function VermilionSeal() {
  return (
    <>
      <Timber at={[-.09, .05, 0]} size={[.205, .1, .21]} color="#a83626" />
      <mesh position={[-.09, .145, 0]} castShadow>
        <cylinderGeometry args={[.064, .084, .13, 6]} />
        <meshStandardMaterial color="#ba412f" roughness={.68} flatShading />
      </mesh>
      <mesh position={[-.09, .222, 0]} scale={[.073, .046, .068]} castShadow>
        <icosahedronGeometry args={[1, 0]} />
        <meshStandardMaterial color="#c5543b" roughness={.72} flatShading />
      </mesh>
      <mesh position={[.152, .042, .025]} castShadow>
        <cylinderGeometry args={[.108, .112, .083, 10]} />
        <meshStandardMaterial color="#734231" roughness={.88} flatShading />
      </mesh>
      <mesh position={[.152, .087, .025]}>
        <cylinderGeometry args={[.088, .088, .013, 10]} />
        <meshStandardMaterial color="#9e231c" roughness={.62} />
      </mesh>
    </>
  );
}
