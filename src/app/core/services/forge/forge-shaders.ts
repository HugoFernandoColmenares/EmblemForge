export const FLOOR_VERTEX = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const FLOOR_FRAGMENT = `
  varying vec2 vUv;
  uniform float uTime;
  uniform float uCrackProgress;
  uniform float uCrackIntensity;
  uniform float uMode;
  uniform vec3 uThemeColor;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float voronoiEdge(vec2 x) {
    vec2 n = floor(x);
    vec2 f = fract(x);
    vec2 mg, mr;
    float md = 8.0;
    for (int j = -1; j <= 1; j++) {
      for (int i = -1; i <= 1; i++) {
        vec2 g = vec2(float(i), float(j));
        vec2 o = vec2(hash(n + g), hash(n + g + vec2(17.3, 9.2)));
        vec2 r = g + o - f;
        float d = dot(r, r);
        if (d < md) {
          md = d;
          mr = r;
          mg = g;
        }
      }
    }
    md = 8.0;
    for (int j = -1; j <= 1; j++) {
      for (int i = -1; i <= 1; i++) {
        vec2 g = mg + vec2(float(i), float(j));
        vec2 o = vec2(hash(n + g), hash(n + g + vec2(17.3, 9.2)));
        vec2 r = g + o - f;
        if (dot(mr - r, mr - r) > 0.00001) {
          md = min(md, dot(0.5 * (mr + r), normalize(r - mr)));
        }
      }
    }
    return md;
  }

  void main() {
    vec2 p = (vUv - 0.5) * 2.0;
    float dist = length(p);
    float angle = atan(p.y, p.x);
    float alphaEdge = smoothstep(0.98, 0.35, dist);
    vec3 baseStone = uThemeColor * (0.7 + 0.3 * noise(p * 12.0));
    vec3 col = baseStone;

    if (uMode < 0.5) {
      vec2 warpedP = p * 5.2 + vec2(noise(p * 4.0), noise(p * 4.0 + 5.2)) * 0.45;
      float edge = voronoiEdge(warpedP);
      float radial = abs(sin(angle * 5.0 + noise(p * 6.0) * 1.4));
      float crackMask = min(edge, radial * 0.22 + 0.02);
      float radiusLimit = uCrackProgress * 0.85;
      float reveal = smoothstep(radiusLimit + 0.08, radiusLimit - 0.12, dist) * step(0.001, uCrackProgress);
      float crackWidth = mix(0.065, 0.02, clamp(dist * 1.4, 0.0, 1.0));
      float glowLine = 1.0 - smoothstep(0.0, crackWidth, crackMask);
      float hotCore = 1.0 - smoothstep(0.0, crackWidth * 0.38, crackMask);
      float flicker = 0.82 + 0.18 * sin(uTime * 11.0 + dist * 8.0);
      vec3 lavaColor = mix(vec3(0.9, 0.18, 0.02), vec3(1.0, 0.78, 0.22), hotCore);
      float centerHeat = smoothstep(0.32, 0.0, dist) * uCrackProgress * 0.55;
      col += lavaColor * (glowLine * 1.7 + centerHeat) * reveal * flicker * uCrackIntensity;
      float wavePos = uCrackProgress * 0.95;
      float wave = smoothstep(0.05, 0.0, abs(dist - wavePos)) * (1.0 - uCrackProgress);
      col += vec3(1.0, 0.6, 0.2) * wave * 1.3 * uCrackIntensity;
    } else if (uMode < 1.5) {
      float ring1 = smoothstep(0.03, 0.0, abs(dist - 0.32));
      float ring2 = smoothstep(0.02, 0.0, abs(dist - 0.48));
      float runes = step(0.6, sin(angle * 16.0 + uTime * 1.5));
      vec3 gold = vec3(1.0, 0.78, 0.25);
      col += gold * (ring1 * 0.9 + ring2 * runes * 0.6) * uCrackIntensity * uCrackProgress;
    } else {
      float swirl = sin(angle * 4.0 - uTime * 3.5 + dist * 12.0) * 0.5 + 0.5;
      float ring = smoothstep(0.04, 0.0, abs(dist - 0.42));
      float inner = smoothstep(0.42, 0.0, dist) * swirl;
      vec3 arcane = mix(vec3(0.1, 0.75, 1.0), vec3(0.65, 0.2, 1.0), swirl);
      col += arcane * (ring * 1.3 + inner * 0.7) * uCrackIntensity * uCrackProgress;
    }

    gl_FragColor = vec4(col, alphaEdge * 0.96);
  }
`;
