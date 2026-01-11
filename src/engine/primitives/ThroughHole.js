import * as THREE from 'three';
import { LAYERS } from '../layers/LayerManager';

export class ThroughHole {
  constructor(layerManager) {
    this.layerManager = layerManager;
    this.holes = new Map();
  }

  createHole(params) {
    const {
      id,
      position = [0, 0, 0],
      radius = 0.5,
      depth = 1.6,
      plating = true
    } = params;
    
    const holeId = id || `hole_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    // Create cylinder geometry for the hole
    const geometry = new THREE.CylinderGeometry(radius, radius, depth, 16);
    const material = new THREE.MeshBasicMaterial({ 
      color: plating ? 0x8B4513 : 0x000000,
      side: THREE.DoubleSide
    });

    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(position[0], position[1], 0);
    mesh.rotation.x = Math.PI / 2; // Rotate to be vertical
    
    mesh.userData.type = 'through_hole';
    mesh.userData.id = holeId;
    mesh.userData.radius = radius;
    mesh.userData.depth = depth;
    mesh.userData.plating = plating;

    // Add to SUBSTRATE layer (goes through all layers)
    this.layerManager.addToLayer(mesh, LAYERS.SUBSTRATE);

    this.holes.set(holeId, mesh);
    
    return {
      id: holeId,
      mesh,
      remove: () => this.removeHole(holeId)
    };
  }

  removeHole(holeId) {
    const hole = this.holes.get(holeId);
    if (!hole) return false;

    // Remove from scene
    if (hole.parent) {
      hole.parent.remove(hole);
    }
    
    // Dispose resources
    if (hole.geometry) hole.geometry.dispose();
    if (hole.material) hole.material.dispose();
    
    this.holes.delete(holeId);
    return true;
  }

  getHole(holeId) {
    return this.holes.get(holeId);
  }

  getAllHoles() {
    return Array.from(this.holes.values());
  }

  dispose() {
    this.holes.forEach(hole => {
      if (hole.geometry) hole.geometry.dispose();
      if (hole.material) hole.material.dispose();
    });
    this.holes.clear();
  }
}