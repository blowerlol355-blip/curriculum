#include ../includes/avatar-progress/fragment.glsl;
#include ../includes/about-ambient.glsl;

uniform vec3 uColor;
uniform float uOpacity;
uniform float uShadeStrength;
uniform float uSpecular;
uniform float uUseMap;
uniform sampler2D uMap;

varying vec3 vViewNormal;
varying vec2 vUv;

void main() {
    float progress = getProgress();
    if (progress <= 0.001) discard;

    if (uUseMap > 0.5) {
        vec4 texColor = texture2D(uMap, vUv);
        float alpha = texColor.a * uOpacity * progress;
        if (alpha <= 0.01) discard;
        vec3 inked = applyAmbient(texColor.rgb);
        gl_FragColor = vec4(inked, alpha);
        return;
    }

    vec3 n = normalize(vViewNormal);
    vec3 lightDir = normalize(vec3(0.35, 0.75, 0.65));
    float ndl = dot(n, lightDir) * 0.5 + 0.5;
    float shade = mix(1.0, 0.72 + 0.42 * ndl, uShadeStrength);

    vec3 halfVec = normalize(lightDir + vec3(0.0, 0.0, 1.0));
    float spec = pow(max(dot(n, halfVec), 0.0), 24.0) * uSpecular;

    vec3 litColor = applyAmbient(uColor * shade + vec3(spec));
    gl_FragColor = vec4(litColor, uOpacity * progress);
}
