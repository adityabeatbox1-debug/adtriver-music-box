// scene3d — small Three.js helpers for assembling scenes with predictable scale.
import * as THREE from "three";

const DEFAULT_COLOR = 0xb0b4bd;

function standardMaterial(opts = {}) {
  return new THREE.MeshStandardMaterial({
    color: opts.color ?? DEFAULT_COLOR,
    roughness: opts.roughness ?? 0.75,
    metalness: opts.metalness ?? 0.05,
    flatShading: opts.flatShading ?? false,
  });
}

export function box({ width = 1, height = 1, depth = 1, ...mat } = {}) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), standardMaterial(mat));
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

export function sphere({ radius = 0.5, segments = 24, ...mat } = {}) {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, segments, segments), standardMaterial(mat));
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

export function cylinder({ radiusTop = 0.5, radiusBottom = 0.5, height = 1, segments = 24, ...mat } = {}) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radiusTop, radiusBottom, height, segments), standardMaterial(mat));
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

export function ground({ size = 50, color = 0x5b6b4a, ...mat } = {}) {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size, size), standardMaterial({ color, roughness: 0.95, ...mat }));
  mesh.rotation.x = -Math.PI / 2;
  mesh.receiveShadow = true;
  return mesh;
}

export function boundingBox(object) {
  return new THREE.Box3().setFromObject(object);
}

export function size(object) {
  return boundingBox(object).getSize(new THREE.Vector3());
}

export function center(object) {
  return boundingBox(object).getCenter(new THREE.Vector3());
}

export function placeOnGround(object, groundY = 0) {
  object.position.y += groundY - boundingBox(object).min.y;
  return object;
}

export function centerAt(object, x = 0, z = 0) {
  const c = center(object);
  object.position.x += x - c.x;
  object.position.z += z - c.z;
  return object;
}

export function addDefaultLights(scene, { intensity = 1, sky = 0xffefd8, groundColor = 0x2e2118 } = {}) {
  const hemi = new THREE.HemisphereLight(sky, groundColor, 0.72 * intensity);
  const key = new THREE.DirectionalLight(0xffc184, 1.25 * intensity);
  key.position.set(4.5, 8, 5.5);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.near = 0.5;
  key.shadow.camera.far = 45;
  scene.add(hemi, key);
  return { hemi, key };
}
