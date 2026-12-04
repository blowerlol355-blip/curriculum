#include ../includes/avatar-progress/fragment.glsl;
#include ../includes/about-ambient.glsl;

uniform sampler2D uHeadTexture;
uniform vec2 uHeadTextureSize;
uniform vec3 uSkinColor;

varying vec2 vUv;
varying float vRestY;

void main() {
    vec4 tex = texture2D(uHeadTexture, vUv);

    bool isFaceSkin = (vUv.x < 0.56 && vUv.y < 0.48);
    bool isEar = (vUv.x > 0.58 && vUv.x < 0.75 && vUv.y < 0.20) || (vUv.x > 0.38 && vUv.x < 0.53 && vUv.y > 0.82);

    vec3 jetBlackHair = vec3(0.065, 0.062, 0.072);
    vec3 finalColor;
    if (isFaceSkin || isEar) {
        vec3 skinTone = tex.rgb * uSkinColor;
        // Dark sideburn/hairline border painted on the skin UV island -> turn clean black instead of brown
        float skinLuma = dot(tex.rgb, vec3(0.299, 0.587, 0.114));
        float isPaintedHairBorder = 1.0 - smoothstep(0.32, 0.62, skinLuma);
        finalColor = mix(skinTone, jetBlackHair, isPaintedHairBorder);
    } else {
        // Solid matte jet-black hair cap with subtle dark nape shadow at the very bottom
        vec3 lowShadow = mix(tex.rgb * (uSkinColor * 0.85), jetBlackHair, 0.85);
        float fade = smoothstep(5.04, 5.24, vRestY);
        finalColor = mix(lowShadow, jetBlackHair, fade);
    }

    float progress = getProgress();

    gl_FragColor = vec4(applyAmbient(finalColor), progress);
}