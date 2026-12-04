#include <skinning_pars_vertex>
#include ../includes/avatar-progress/vertex.glsl;

varying vec2 vUv;
varying float vRestY;

void main() {
    vRestY = position.y;
    vUv = uv;

    #include <skinbase_vertex>
    #include <begin_vertex>

    // Position-only radial compression on upper hair crown (100% continuous across UV seams -> zero gaps/cracks)
    float crownFactor = smoothstep(5.48, 5.85, position.y);
    vec3 headAxis = vec3(0.51, position.y, 0.92);
    transformed.xz = mix(transformed.xz, headAxis.xz, crownFactor * 0.11);
    transformed.y -= crownFactor * 0.06;

    #include <skinning_vertex>

    #include <project_vertex>

    vModelProgress = getModelProgress(transformed);
}