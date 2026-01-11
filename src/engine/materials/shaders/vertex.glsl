uniform float uHovered;
uniform float uSelected;

varying vec2 vUv;
varying vec3 vWorldPosition;
varying vec3 vNormal;
varying float vHover;
varying float vSelect;

void main() {
    vUv = uv;
    vHover = uHovered;
    vSelect = uSelected;

#ifdef USE_INSTANCING
    vec4 worldPosition = modelMatrix * instanceMatrix * vec4(position, 1.0);
    mat3 normalMat = mat3(modelMatrix * instanceMatrix);
#else
    vec4 worldPosition = modelMatrix * vec4(position, 1.0);
    mat3 normalMat = mat3(modelMatrix);
#endif

    vWorldPosition = worldPosition.xyz;
    vNormal = normalize(normalMat * normal);

    gl_Position = projectionMatrix * viewMatrix * worldPosition;
}