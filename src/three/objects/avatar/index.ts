import { resources } from "../../../utils/resources";
import { Mesh, Vector3, Euler, Group, ShaderMaterial, LinearSRGBColorSpace } from "three";
import { scene } from "../../core/scene";
import { animations } from "./animations";
import { sceneWeights, sceneWeightsInOut } from "../../../animations/scenes";
import { clone as cloneSkeleton } from "three/examples/jsm/utils/SkeletonUtils.js";
import { face } from "./face";
import { leftDesktop as avatarLeftDesktop } from "./left-desktop";
import {
  createCurlyHair,
  createFacialDetails,
  createGlasses,
  createLeftHandRings,
  createRightWristBracelet,
} from "./accessories";
import matcapVertexShader from "../../shaders/avatar-matcap/vertex.glsl";
import matcapFragmentShader from "../../shaders/avatar-matcap/fragment.glsl";
import headVertexShader from "../../shaders/avatar-head/vertex.glsl";
import headFragmentShader from "../../shaders/avatar-head/fragment.glsl";
import gsap from "gsap";
import { aboutProgress } from "../../../animations/transitions/about";

import type { Material, Bone, Texture } from "three";

let mesh: Mesh | null = null;
let rightHandBone: Bone | null = null;

const tIdleIntensity = { value: 0 };

const waypointsPosition = new Vector3();
const waypointsRotation = new Euler();
const transform = new Group();
const uniforms = {
  uProgress: { value: 0 },
  uAmbientStrength: { value: 0 },
  // Warm golden-tan trigueño skin tone matching Blower Eduardo's reference photo
  uSkinColor: { value: new Vector3(0.76, 0.54, 0.40) },
};
const contactPosition = new Vector3(0, -13, 0);
const contactRotation = new Euler(0, -Math.PI, 0);

const init = () => {
  setupMesh();
  animations.init();
  face.init();
  avatarLeftDesktop.init();
  gsap.ticker.add(tick);
};

interface MatcapStyle {
  texture: Texture;
  tint: Vector3;
  lowerTint: Vector3;
  splitY: number;
}

const getMatcapStyle = (name: string): MatcapStyle => {
  const matcapSkin: Texture = resources.items["matcap-skin"];
  const matcapGray: Texture = resources.items["matcap-gray"];
  const matcapBlack: Texture = resources.items["matcap-black"];

  matcapSkin.colorSpace = LinearSRGBColorSpace;
  matcapSkin.generateMipmaps = false;
  matcapGray.colorSpace = LinearSRGBColorSpace;
  matcapGray.generateMipmaps = false;
  matcapBlack.colorSpace = LinearSRGBColorSpace;
  matcapBlack.generateMipmaps = false;

  if (name === "skin") {
    // Neck, arms, and hands matched seamlessly to face skin tone
    const skinTint = new Vector3(1.14, 1.08, 1.02);
    return {
      texture: matcapSkin,
      tint: skinTint,
      lowerTint: skinTint,
      splitY: -999,
    };
  }

  if (name === "gray") {
    // Upper mesh (Y >= 3.2) is the matte jet-black crew-neck T-shirt;
    // Lower mesh (Y < 3.2) is the rolled cuffs of the washed charcoal cargo pants
    return {
      texture: matcapGray,
      tint: new Vector3(0.23, 0.23, 0.25),
      lowerTint: new Vector3(0.56, 0.58, 0.62),
      splitY: 3.2,
    };
  }

  if (name === "black") {
    // Main pants mesh -> washed charcoal-grey denim cargo look
    const pantsTint = new Vector3(0.56, 0.58, 0.62);
    return {
      texture: matcapGray,
      tint: pantsTint,
      lowerTint: pantsTint,
      splitY: -999,
    };
  }

  // "white" (sneakers) -> clean dark charcoal/black footwear
  const shoeTint = new Vector3(0.82, 0.82, 0.86);
  return {
    texture: matcapBlack,
    tint: shoeTint,
    lowerTint: shoeTint,
    splitY: -999,
  };
};

const getMaterial = (name: string): Material | null => {
  if (name === "face") return face.getMaterial();
  if (name === "head") {
    const texture = resources.items["head-texture"];
    texture.flipY = false;
    texture.colorSpace = LinearSRGBColorSpace;
    texture.generateMipmaps = false;
    return new ShaderMaterial({
      vertexShader: headVertexShader,
      fragmentShader: headFragmentShader,
      transparent: true,
      uniforms: {
        uHeadTexture: { value: texture },
        ...uniforms,
      },
    });
  }

  const style = getMatcapStyle(name);

  return new ShaderMaterial({
    vertexShader: matcapVertexShader,
    fragmentShader: matcapFragmentShader,
    transparent: true,
    uniforms: {
      uMatcap: { value: style.texture },
      uTint: { value: style.tint },
      uLowerTint: { value: style.lowerTint },
      uSplitY: { value: style.splitY },
      ...uniforms,
    },
  });
};

const setupMesh = () => {
  if (mesh) return;
  const resource = resources.items["avatar-model"];
  mesh = cloneSkeleton(resource.scene.children[0]) as Mesh;

  mesh.frustumCulled = false;

  mesh.traverse((child) => {
    if (child instanceof Mesh) {
      const mat = getMaterial(child.name);
      if (!mat) return;
      child.material = mat;
      child.frustumCulled = false;
      child.renderOrder = child.name === "face" ? 25 : 24;
    }
  });

  const brain = mesh.getObjectByName("brain") as Mesh;
  if (brain) {
    mesh.remove(brain);
  }

  // Head details: short curly afro, crimson/gunmetal glasses, mustache + goatee + dual ear studs
  const headBone = mesh.getObjectByName("headBone") as Bone | undefined;
  if (headBone) {
    headBone.add(createCurlyHair(uniforms));
    headBone.add(createGlasses(uniforms));
    headBone.add(createFacialDetails(uniforms));
  }

  // Left hand gold rings on ring & pinky fingers
  const leftHandBone = mesh.getObjectByName("leftHandBone");
  if (leftHandBone) {
    leftHandBone.add(createLeftHandRings(uniforms));
  }

  // Right wrist subtle dark cord bracelet
  const rightForearmBone = mesh.getObjectByName("rightForearmBone");
  if (rightForearmBone) {
    rightForearmBone.add(createRightWristBracelet(uniforms));
  }

  mesh.rotation.z = 0;

  transform.add(mesh);

  rightHandBone = mesh.getObjectByName("bone-right-hand") as Bone;

  scene.instance.add(transform);
};

const tick = () => {
  animations.update();

  const isContact = sceneWeights.contact > 0.001;

  if (isContact) {
    transform.position.copy(contactPosition);
    transform.rotation.copy(contactRotation);
    uniforms.uProgress.value = 0;
    uniforms.uAmbientStrength.value = 0;
    transform.visible = true;
    return;
  }

  transform.position.copy(waypointsPosition);
  transform.rotation.copy(waypointsRotation);

  uniforms.uProgress.value = aboutProgress.value * 1.1 - 0.1;
  uniforms.uAmbientStrength.value = sceneWeightsInOut.about.in;

  if (!mesh) return;
  if (uniforms.uProgress.value > 0.999 && sceneWeights.contact > 0.99) {
    mesh.visible = false;
  } else {
    mesh.visible = true;
  }
};

const destroy = () => {
  face.destroy();
  gsap.ticker.remove(tick);
};

export const avatar = {
  init,
  destroy,
  getMesh: () => mesh,
  getRightHandBone: () => rightHandBone,
  tIdleIntensity,
  waypointsPosition,
  waypointsRotation,
  uniforms,
  transform,
};
