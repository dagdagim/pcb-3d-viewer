import * as THREE from 'three';
import vertexShader from './shaders/vertex.glsl';
import fragmentShader from './shaders/fragment.glsl';

export class CopperShaderMaterial extends THREE.ShaderMaterial {
  constructor(options = {}) {
    const uniforms = {
      uTime: { value: 0 },
      uHovered: { value: 0 },
      uSelected: { value: 0 },
      uInstanceHovered: { value: 0 },
      uInstanceSelected: { value: 0 },
      uBaseColor: { value: new THREE.Color(0xFFD700) },
      uHoverColor: { value: new THREE.Color(0x00FFFF) },
      uSelectColor: { value: new THREE.Color(0xFFFF00) },
      uRoughness: { value: 0.3 },
      uMetallic: { value: 0.9 }
    };

    super({
      uniforms,
      vertexShader,
      fragmentShader,
      side: THREE.DoubleSide,
      transparent: false,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1
    });

    // Apply options
    if (options.color) {
      this.uniforms.uBaseColor.value = new THREE.Color(options.color);
    }
    if (options.hoverColor) {
      this.uniforms.uHoverColor.value = new THREE.Color(options.hoverColor);
    }
    if (options.selectColor) {
      this.uniforms.uSelectColor.value = new THREE.Color(options.selectColor);
    }
  }

  update(time) {
    this.uniforms.uTime.value = time;
  }

  setHovered(hovered) {
    this.uniforms.uHovered.value = hovered ? 1 : 0;
  }

  setSelected(selected) {
    this.uniforms.uSelected.value = selected ? 1 : 0;
  }

  setInstanceHovered(state) {
    this.uniforms.uInstanceHovered.value = state ? 1 : 0;
  }

  setInstanceSelected(state) {
    this.uniforms.uInstanceSelected.value = state ? 1 : 0;
  }
}

// Helper to load GLSL files (in a real project, you'd use a loader)
const glsl = x => x;
export const vertexShaderSource = glsl`
  ${vertexShader}
`;

export const fragmentShaderSource = glsl`
  ${fragmentShader}
`;