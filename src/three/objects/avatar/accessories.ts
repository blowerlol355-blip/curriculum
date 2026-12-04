import {
  BufferGeometry,
  Color,
  CylinderGeometry,
  DoubleSide,
  Euler,
  ExtrudeGeometry,
  FrontSide,
  Group,
  IcosahedronGeometry,
  Matrix4,
  Mesh,
  Path,
  Quaternion,
  ShaderMaterial,
  Shape,
  ShapeGeometry,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import accessoryVertexShader from "../../shaders/avatar-accessory/vertex.glsl";
import accessoryFragmentShader from "../../shaders/avatar-accessory/fragment.glsl";

import type { Material } from "three";

interface SharedAvatarUniforms {
  uProgress: { value: number };
  uAmbientStrength: { value: number };
}

const createSolidMaterial = (
  sharedUniforms: SharedAvatarUniforms,
  hexColor: string | number,
  options: {
    opacity?: number;
    shadeStrength?: number;
    specular?: number;
    doubleSide?: boolean;
    depthWrite?: boolean;
  } = {},
): ShaderMaterial => {
  const color = new Color(hexColor);
  return new ShaderMaterial({
    vertexShader: accessoryVertexShader,
    fragmentShader: accessoryFragmentShader,
    transparent: true,
    depthWrite: options.depthWrite ?? true,
    side: options.doubleSide ? DoubleSide : FrontSide,
    uniforms: {
      uColor: { value: color },
      uOpacity: { value: options.opacity ?? 1.0 },
      uShadeStrength: { value: options.shadeStrength ?? 0.65 },
      uSpecular: { value: options.specular ?? 0.06 },
      uUseMap: { value: 0.0 },
      uMap: { value: null },
      uProgress: sharedUniforms.uProgress,
      uAmbientStrength: sharedUniforms.uAmbientStrength,
    },
  });
};

const buildRoundedRectPath = (width: number, height: number, radius: number, isShape: boolean) => {
  const hw = width * 0.5;
  const hh = height * 0.5;
  const r = Math.min(radius, hw * 0.9, hh * 0.9);
  const p = isShape ? new Shape() : new Path();

  p.moveTo(-hw + r, -hh);
  p.lineTo(hw - r, -hh);
  p.quadraticCurveTo(hw, -hh, hw, -hh + r);
  p.lineTo(hw, hh - r);
  p.quadraticCurveTo(hw, hh, hw - r, hh);
  p.lineTo(-hw + r, hh);
  p.quadraticCurveTo(-hw, hh, -hw, hh - r);
  p.lineTo(-hw, -hh + r);
  p.quadraticCurveTo(-hw, -hh, -hw + r, -hh);

  return p;
};

const makeSegmentBetween = (p1: Vector3, p2: Vector3, radiusTop: number, radiusBottom: number): BufferGeometry => {
  const dir = new Vector3().subVectors(p2, p1);
  const len = dir.length();
  const geo = new CylinderGeometry(radiusTop, radiusBottom, len, 8, 1);

  const mid = new Vector3().addVectors(p1, p2).multiplyScalar(0.5);
  const quat = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), dir.normalize());
  const mat4 = new Matrix4().compose(mid, quat, new Vector3(1, 1, 1));
  geo.applyMatrix4(mat4);
  return geo;
};

/**
 * Rectangular crimson-red glasses with metallic gunmetal temple arms,
 * matching Blower Eduardo's reference eyewear in headBone space.
 */
export const createGlasses = (
  sharedUniforms: SharedAvatarUniforms,
  overrideMaterial?: Material,
): Group => {
  const group = new Group();
  group.name = "avatar-glasses";

  const isHologram = !!overrideMaterial;

  const crimsonMat =
    overrideMaterial ??
    createSolidMaterial(sharedUniforms, "#a81722", {
      shadeStrength: 0.75,
      specular: 0.22,
    });

  const metalMat =
    overrideMaterial ??
    createSolidMaterial(sharedUniforms, "#70767e", {
      shadeStrength: 0.8,
      specular: 0.3,
    });

  const lensMat = isHologram
    ? null
    : createSolidMaterial(sharedUniforms, "#221820", {
        opacity: 0.14,
        shadeStrength: 0.2,
        specular: 0.28,
        doubleSide: true,
        depthWrite: false,
      });

  const outerW = 0.345;
  const outerH = 0.215;
  const innerW = 0.275;
  const innerH = 0.150;

  const rimShape = buildRoundedRectPath(outerW, outerH, 0.052, true) as Shape;
  const holePath = buildRoundedRectPath(innerW, innerH, 0.036, false);
  // Shift lens opening slightly down so top browbar is bolder like rectangular acetate frames
  const shiftedHole = new Path();
  const pts = holePath.getPoints(24);
  if (pts.length > 0) {
    shiftedHole.moveTo(pts[0]!.x, pts[0]!.y - 0.004);
    for (let i = 1; i < pts.length; i++) {
      shiftedHole.lineTo(pts[i]!.x, pts[i]!.y - 0.004);
    }
    shiftedHole.closePath();
  }
  rimShape.holes.push(shiftedHole);

  const rimGeo = new ExtrudeGeometry(rimShape, {
    depth: 0.026,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: 0.004,
    bevelThickness: 0.005,
  });
  rimGeo.center();

  const lensGeo = !isHologram ? new ShapeGeometry(buildRoundedRectPath(innerW, innerH, 0.036, true) as Shape, 12) : null;

  // Face symmetry centerline in headBone space is X = +0.025, eyes at Y = +0.155, front Z ~ +0.47
  const eyeY = 0.16;
  const frameZ = 0.498;
  const rightCenter = new Vector3(-0.195, eyeY, frameZ);
  const leftCenter = new Vector3(0.245, eyeY, frameZ);

  const rightRim = new Mesh(rimGeo, crimsonMat);
  rightRim.position.copy(rightCenter);
  rightRim.rotation.set(0.03, -0.11, -0.015);
  rightRim.renderOrder = isHologram ? 23 : 26;
  rightRim.frustumCulled = false;
  group.add(rightRim);

  const leftRim = new Mesh(rimGeo, crimsonMat);
  leftRim.position.copy(leftCenter);
  leftRim.rotation.set(0.03, 0.11, 0.015);
  leftRim.renderOrder = isHologram ? 23 : 26;
  leftRim.frustumCulled = false;
  group.add(leftRim);

  if (lensGeo && lensMat) {
    const rightLens = new Mesh(lensGeo, lensMat);
    rightLens.position.copy(rightCenter);
    rightLens.position.y -= 0.004;
    rightLens.rotation.copy(rightRim.rotation);
    rightLens.renderOrder = 26;
    rightLens.frustumCulled = false;
    group.add(rightLens);

    const leftLens = new Mesh(lensGeo, lensMat);
    leftLens.position.copy(leftCenter);
    leftLens.position.y -= 0.004;
    leftLens.rotation.copy(leftRim.rotation);
    leftLens.renderOrder = 26;
    leftLens.frustumCulled = false;
    group.add(leftLens);
  }

  // Arched crimson nose bridge + endpiece lugs + front red half of temple arms
  const crimsonParts: BufferGeometry[] = [];
  const bridgeP1 = new Vector3(-0.035, eyeY + 0.032, frameZ + 0.012);
  const bridgeMid = new Vector3(0.025, eyeY + 0.044, frameZ + 0.022);
  const bridgeP2 = new Vector3(0.085, eyeY + 0.032, frameZ + 0.012);
  crimsonParts.push(makeSegmentBetween(bridgeP1, bridgeMid, 0.015, 0.016));
  crimsonParts.push(makeSegmentBetween(bridgeMid, bridgeP2, 0.016, 0.015));

  // Right temple (-X): flares out from frame edge to clear temple cheek, then runs back
  const rLug = new Vector3(-0.365, eyeY + 0.035, frameZ - 0.012);
  const rFlare = new Vector3(-0.568, eyeY + 0.038, 0.39);
  const rSplit = new Vector3(-0.585, eyeY + 0.038, 0.25);
  crimsonParts.push(makeSegmentBetween(rLug, rFlare, 0.016, 0.017));
  crimsonParts.push(makeSegmentBetween(rFlare, rSplit, 0.014, 0.016));

  // Left temple (+X)
  const lLug = new Vector3(0.415, eyeY + 0.035, frameZ - 0.012);
  const lFlare = new Vector3(0.588, eyeY + 0.038, 0.39);
  const lSplit = new Vector3(0.602, eyeY + 0.038, 0.25);
  crimsonParts.push(makeSegmentBetween(lLug, lFlare, 0.016, 0.017));
  crimsonParts.push(makeSegmentBetween(lFlare, lSplit, 0.014, 0.016));

  const mergedCrimson = mergeGeometries(crimsonParts);
  const crimsonMesh = new Mesh(mergedCrimson, crimsonMat);
  crimsonMesh.renderOrder = isHologram ? 23 : 26;
  crimsonMesh.frustumCulled = false;
  group.add(crimsonMesh);

  // Rear gunmetal-grey temple arms resting over the ears
  const metalParts: BufferGeometry[] = [];
  const rEarTop = new Vector3(-0.585, eyeY + 0.034, -0.01);
  const rEarTip = new Vector3(-0.575, eyeY - 0.035, -0.085);
  metalParts.push(makeSegmentBetween(rSplit, rEarTop, 0.012, 0.014));
  metalParts.push(makeSegmentBetween(rEarTop, rEarTip, 0.010, 0.012));

  const lEarTop = new Vector3(0.602, eyeY + 0.034, -0.01);
  const lEarTip = new Vector3(0.592, eyeY - 0.035, -0.085);
  metalParts.push(makeSegmentBetween(lSplit, lEarTop, 0.012, 0.014));
  metalParts.push(makeSegmentBetween(lEarTop, lEarTip, 0.010, 0.012));

  const mergedMetal = mergeGeometries(metalParts);
  const metalMesh = new Mesh(mergedMetal, metalMat);
  metalMesh.renderOrder = isHologram ? 23 : 26;
  metalMesh.frustumCulled = false;
  group.add(metalMesh);

  return group;
};

/**
 * Short, low-profile curly afro hugging the head contour cleanly without puffing past the ears.
 */
export const createCurlyHair = (
  sharedUniforms: SharedAvatarUniforms,
  overrideMaterial?: Material,
): Mesh => {
  // Deterministic PRNG so curl layout is consistent across reloads
  let seed = 42197;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const curlGeos: BufferGeometry[] = [];
  const mat4 = new Matrix4();
  const pos = new Vector3();
  const quat = new Quaternion();
  const euler = new Euler();
  const scale = new Vector3();

  // Compact dome closely fitted to the watertight head surface (connects seamlessly to sides/temples)
  const centerX = 0.005;
  const centerY = 0.40;
  const centerZ = -0.08;
  const rx = 0.595;
  const ry = 0.490;
  const rz = 0.565;

  const goldenAngle = Math.PI * (3 - Math.sqrt(5));

  // 1) Snug inner curl base so no flat skull cap shows between tight coils
  const coreCount = 75;
  for (let i = 0; i < coreCount; i++) {
    const t = i / (coreCount - 1);
    const polar = Math.sqrt(t) * 1.28;
    const theta = i * goldenAngle + 0.7;

    const sinP = Math.sin(polar);
    const cosP = Math.cos(polar);
    const dirX = Math.cos(theta) * sinP;
    const dirZ = Math.sin(theta) * sinP;
    const dirY = cosP;

    const px = centerX + dirX * (rx * 0.93);
    const py = centerY + dirY * (ry * 0.93);
    const pz = centerZ + dirZ * (rz * 0.93);

    // Keep only center forehead clear while temples wrap down smoothly
    if (pz > 0.30 && py < 0.47 && Math.abs(px) < 0.39) continue;
    // Keep ear opening clean
    if (Math.abs(px) > 0.50 && py < 0.31 && pz > -0.18 && pz < 0.18) continue;
    if (py < 0.12) continue;

    const geo = new IcosahedronGeometry(0.086, 1);
    pos.set(px, py, pz);
    euler.set(rand() * Math.PI, rand() * Math.PI, rand() * Math.PI);
    quat.setFromEuler(euler);
    scale.set(1.05, 0.90, 1.05);
    mat4.compose(pos, quat, scale);
    geo.applyMatrix4(mat4);
    curlGeos.push(geo);
  }

  // 2) Tight, short outer ringlets covering crown, hairline, temples, sides, and back with zero gaps
  const totalCurls = 250;
  for (let i = 0; i < totalCurls; i++) {
    const t = i / (totalCurls - 1);
    const polar = Math.sqrt(t) * 1.38;
    const theta = i * goldenAngle;

    const sinP = Math.sin(polar);
    const cosP = Math.cos(polar);

    const dirX = Math.cos(theta) * sinP;
    const dirZ = Math.sin(theta) * sinP;
    const dirY = cosP;

    const jitter = 0.97 + rand() * 0.05;
    const px = centerX + dirX * rx * jitter;
    const py = centerY + dirY * ry * jitter;
    const pz = centerZ + dirZ * rz * jitter;

    // Center forehead hairline well above eyebrows, while temples (|px| >= 0.38) taper down to sideburns
    if (pz > 0.30 && py < 0.47 && Math.abs(px) < 0.38) continue;
    if (pz > 0.35 && py < 0.30) continue;
    // Clean arch right over both ears
    if (Math.abs(px) > 0.49 && py < 0.32 && pz > -0.18 && pz < 0.18) continue;
    // Clean taper at lower nape
    if (py < 0.10) continue;

    const crownFactor = Math.max(0, Math.min(1, (dirY + 0.15) / 1.15));
    const baseRadius = 0.050 + crownFactor * 0.022 + rand() * 0.014;

    const geo = new IcosahedronGeometry(baseRadius, 1);
    pos.set(px, py, pz);
    euler.set(rand() * Math.PI, rand() * Math.PI, rand() * Math.PI);
    quat.setFromEuler(euler);
    scale.set(0.92 + rand() * 0.20, 0.80 + rand() * 0.20, 0.92 + rand() * 0.20);

    mat4.compose(pos, quat, scale);
    geo.applyMatrix4(mat4);
    curlGeos.push(geo);
  }

  const mergedCurls = mergeGeometries(curlGeos);
  const hairMat =
    overrideMaterial ??
    createSolidMaterial(sharedUniforms, "#151418", {
      shadeStrength: 0.92,
      specular: 0.09,
    });

  const hairMesh = new Mesh(mergedCurls, hairMat);
  hairMesh.name = "avatar-curly-hair";
  hairMesh.renderOrder = overrideMaterial ? 23 : 24;
  hairMesh.frustumCulled = false;
  return hairMesh;
};

/**
 * Mustache, subtle soul patch, chin goatee ("candado"), and studs on BOTH earlobes.
 */
export const createFacialDetails = (
  sharedUniforms: SharedAvatarUniforms,
  overrideMaterial?: Material,
): Group => {
  const group = new Group();
  group.name = "avatar-facial-details";

  const isHologram = !!overrideMaterial;
  const beardGeos: BufferGeometry[] = [];
  const mat4 = new Matrix4();
  const quat = new Quaternion();
  const euler = new Euler();

  const addTuft = (
    x: number,
    y: number,
    z: number,
    sx: number,
    sy: number,
    sz: number,
    rx = 0,
    ry = 0,
    rz = 0,
  ) => {
    const g = new SphereGeometry(1, 8, 6);
    euler.set(rx, ry, rz);
    quat.setFromEuler(euler);
    mat4.compose(new Vector3(x, y, z), quat, new Vector3(sx, sy, sz));
    g.applyMatrix4(mat4);
    beardGeos.push(g);
  };

  const cx = 0.025;

  // 1) Mustache positioned clearly above the lowered mouth line (right below nose/glasses)
  addTuft(cx, -0.014, 0.484, 0.042, 0.016, 0.020, 0.05, 0, 0);
  addTuft(cx - 0.048, -0.020, 0.480, 0.046, 0.017, 0.020, 0.05, -0.08, 0.16);
  addTuft(cx + 0.048, -0.020, 0.480, 0.046, 0.017, 0.020, 0.05, 0.08, -0.16);
  addTuft(cx - 0.090, -0.034, 0.470, 0.034, 0.014, 0.018, 0.05, -0.16, 0.34);
  addTuft(cx + 0.090, -0.034, 0.470, 0.034, 0.014, 0.018, 0.05, 0.16, -0.34);

  // 2) Small soul patch under lower lip (below the lowered mouth)
  addTuft(cx, -0.184, 0.438, 0.021, 0.016, 0.015, 0.25, 0, 0);

  // 3) Chin goatee ("candado" on bottom/front of chin)
  addTuft(cx, -0.234, 0.414, 0.058, 0.028, 0.032, 0.35, 0, 0);
  addTuft(cx - 0.045, -0.236, 0.406, 0.046, 0.026, 0.028, 0.35, -0.15, 0.1);
  addTuft(cx + 0.045, -0.236, 0.406, 0.046, 0.026, 0.028, 0.35, 0.15, -0.1);
  addTuft(cx, -0.255, 0.384, 0.064, 0.024, 0.038, 0.55, 0, 0);
  addTuft(cx - 0.052, -0.251, 0.379, 0.044, 0.022, 0.032, 0.5, -0.2, 0.12);
  addTuft(cx + 0.052, -0.251, 0.379, 0.044, 0.022, 0.032, 0.5, 0.2, -0.12);

  const beardMat =
    overrideMaterial ??
    createSolidMaterial(sharedUniforms, "#151214", {
      shadeStrength: 0.7,
      specular: 0.03,
    });

  const beardMesh = new Mesh(mergeGeometries(beardGeos), beardMat);
  beardMesh.renderOrder = isHologram ? 23 : 26;
  beardMesh.frustumCulled = false;
  group.add(beardMesh);

  // 4) Bright silver/crystal earring studs on BOTH earlobes (-X right ear & +X left ear)
  if (!isHologram) {
    const studMat = createSolidMaterial(sharedUniforms, "#f0f5fa", {
      shadeStrength: 0.35,
      specular: 0.55,
    });

    const leftStud = new SphereGeometry(0.022, 10, 10);
    leftStud.translate(0.625, 0.040, 0.042);

    const rightStud = new SphereGeometry(0.022, 10, 10);
    rightStud.translate(-0.620, 0.040, 0.042);

    const studsMesh = new Mesh(mergeGeometries([leftStud, rightStud]), studMat);
    studsMesh.renderOrder = 26;
    studsMesh.frustumCulled = false;
    group.add(studsMesh);
  }

  return group;
};

/**
 * Two subtle gold rings on the left hand's ring & pinky fingers (matching reference photo).
 */
export const createLeftHandRings = (sharedUniforms: SharedAvatarUniforms): Mesh => {
  const ringMat = createSolidMaterial(sharedUniforms, "#d8ac42", {
    shadeStrength: 0.75,
    specular: 0.45,
  });

  const ring1 = new TorusGeometry(0.032, 0.0085, 8, 16);
  ring1.rotateX(Math.PI / 2);
  ring1.translate(-0.048, 0.232, 0.145);

  const ring2 = new TorusGeometry(0.029, 0.008, 8, 16);
  ring2.rotateX(Math.PI / 2);
  ring2.translate(-0.108, 0.220, 0.155);

  const merged = mergeGeometries([ring1, ring2]);
  const mesh = new Mesh(merged, ringMat);
  mesh.name = "avatar-left-hand-rings";
  mesh.renderOrder = 25;
  mesh.frustumCulled = false;
  return mesh;
};

/**
 * Thin dark cord bracelet on the right wrist (visible in reference photo).
 */
export const createRightWristBracelet = (sharedUniforms: SharedAvatarUniforms): Mesh => {
  const mat = createSolidMaterial(sharedUniforms, "#18181a", {
    shadeStrength: 0.6,
    specular: 0.08,
  });

  const bracelet = new TorusGeometry(0.118, 0.009, 8, 20);
  bracelet.rotateX(Math.PI / 2);
  bracelet.scale(0.95, 1.0, 1.16);
  bracelet.translate(-0.041, 0.450, 0.159);

  const mesh = new Mesh(bracelet, mat);
  mesh.name = "avatar-right-wrist-bracelet";
  mesh.renderOrder = 25;
  mesh.frustumCulled = false;
  return mesh;
};
