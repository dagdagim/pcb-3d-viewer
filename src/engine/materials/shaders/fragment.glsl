uniform float uTime;
uniform float uHovered;
uniform float uSelected;
uniform vec3 uBaseColor;
uniform float uRoughness;
uniform float uMetallic;
uniform vec3 uHoverColor;
uniform vec3 uSelectColor;
uniform float uInstanceHovered;
uniform float uInstanceSelected;

varying vec2 vUv;
varying vec3 vWorldPosition;
varying vec3 vNormal;
varying float vHover;
varying float vSelect;

float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

void main() {
    vec3 normal = normalize(vNormal);
    vec3 viewDir = normalize(cameraPosition - vWorldPosition);

    float brush = sin((vWorldPosition.x + vWorldPosition.z) * 12.0 + uTime * 3.0) * 0.08;
    float noise = hash(vUv * 250.0) * 0.03;
    vec3 color = uBaseColor + brush - noise;

    float instanceHover = uInstanceHovered > 0.5 ? 1.0 : 0.0;
    float instanceSelect = uInstanceSelected > 0.5 ? 1.0 : 0.0;
    float hover = max(vHover, instanceHover);
    float select = max(vSelect, instanceSelect);

    color = mix(color, uHoverColor, hover * 0.6);
    color = mix(color, uSelectColor, select * 0.8);

    vec3 lightDir = normalize(vec3(0.4, 1.0, 0.3));
    float ndotl = max(dot(normal, lightDir), 0.0);
    vec3 diffuse = color * ndotl;

    vec3 halfVec = normalize(lightDir + viewDir);
    float specPower = mix(80.0, 8.0, clamp(uRoughness, 0.0, 1.0));
    float specular = pow(max(dot(normal, halfVec), 0.0), specPower);
    vec3 specColor = mix(vec3(0.04), color, clamp(uMetallic, 0.0, 1.0));

    float fresnel = pow(1.0 - max(dot(normal, viewDir), 0.0), 3.0);

    vec3 finalColor = diffuse + specular * specColor * 0.5 + fresnel * 0.25;
    finalColor = mix(color * 0.4, finalColor, 0.8);

    float glow = 0.0;
    if (hover > 0.5) {
        glow = sin(uTime * 10.0) * 0.3 + 0.5;
    }
    if (select > 0.5) {
        glow = 1.0;
    }
    finalColor += vec3(0.8, 0.6, 0.2) * glow * 0.3;

    gl_FragColor = vec4(finalColor, 1.0);
}