import * as THREE from 'three';

export const disposeObject = (object) => {
  if (!object) return;
  
  if (object.geometry) {
    object.geometry.dispose();
  }
  
  if (object.material) {
    if (Array.isArray(object.material)) {
      object.material.forEach(material => disposeMaterial(material));
    } else {
      disposeMaterial(object.material);
    }
  }
  
  if (object.children) {
    object.children.forEach(child => disposeObject(child));
  }
};

export const disposeMaterial = (material) => {
  if (!material) return;
  
  material.dispose();
  
  // Dispose textures
  Object.keys(material).forEach(key => {
    const value = material[key];
    if (value && value.isTexture) {
      value.dispose();
    }
  });
};

export const disposeScene = (scene) => {
  if (!scene) return;
  
  scene.traverse(disposeObject);
  
  // Clear scene
  while(scene.children.length > 0) {
    scene.remove(scene.children[0]);
  }
};

export const getMemoryInfo = (renderer) => {
  if (!renderer || !renderer.info) return null;
  
  return {
    geometries: renderer.info.memory.geometries,
    textures: renderer.info.memory.textures,
    programs: renderer.info.programs ? renderer.info.programs.length : 0,
    renderCalls: renderer.info.render.calls,
    triangles: renderer.info.render.triangles,
    lines: renderer.info.render.lines,
    points: renderer.info.render.points
  };
};