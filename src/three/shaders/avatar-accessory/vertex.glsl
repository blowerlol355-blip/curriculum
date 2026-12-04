#include ../includes/avatar-progress/vertex.glsl;

varying vec3 vViewNormal;
varying vec2 vUv;

void main() {
    vUv = uv;
    vViewNormal = normalize(normalMatrix * normal);

    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    vModelProgress = getModelProgress(position);
}
