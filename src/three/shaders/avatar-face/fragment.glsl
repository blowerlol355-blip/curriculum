#include ../includes/avatar-progress/fragment.glsl;

varying vec2 vUv;
uniform sampler2D uTexture;
uniform float uFrame;
uniform vec3 uSkinColor;

#define ROWS 4.
#define COLUMNS 4.

void main() {
  // Calculate tile position
  float column = mod(uFrame, COLUMNS);
  float row = floor(uFrame / COLUMNS);

  // Flip Y because texture atlases often start from top-left
  row = (ROWS - 1.0) - row;

  // Shift the lower mouth region downward on the face so it sits clearly beneath the 3D mustache
  vec2 localUv = vUv;
  if (localUv.y < 0.37) {
    localUv.y = min(localUv.y + 0.095, 0.37);
  }

  // Scale UVs to a single tile
  vec2 uv = localUv;
  uv.x = (uv.x + column) / COLUMNS;
  uv.y = (uv.y + row) / ROWS;

  vec4 textureColor = texture2D(uTexture, uv);

  // Keep white eye catchlights crisp while darkening brows & pupils to deep black-brown
  float isHighlight = smoothstep(0.65, 0.90, min(textureColor.r, min(textureColor.g, textureColor.b)));
  vec3 featureColor = mix(textureColor.rgb * 0.28, vec3(0.96), isHighlight);

  float progress = getProgress();

  gl_FragColor = vec4(featureColor, progress * textureColor.a);
}