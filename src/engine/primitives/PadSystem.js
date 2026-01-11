import * as THREE from 'three';
import { LAYERS } from '../layers/LayerManager';

export class PadSystem {
  constructor(layerManager) {
    this.layerManager = layerManager;
    this.pads = new Map(); // id -> pad data
    this.instances = new Map(); // layer -> InstancedMesh
    this.geometries = {
      rect: new THREE.BoxGeometry(1, 1, 0.02),
      circle: new THREE.CylinderGeometry(0.5, 0.5, 0.02, 16)
    };
    
    // Initialize instance pools per layer
    this.maxInstances = 500;
  }

  createInstanceMesh(layerId, material, type = 'rect') {
    const geometry = this.geometries[type];
    const instanceMesh = new THREE.InstancedMesh(
      geometry, 
      material, 
      this.maxInstances
    );
    
    instanceMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    instanceMesh.frustumCulled = false;
    instanceMesh.userData.type = 'pad';
    instanceMesh.userData.layer = layerId;
    instanceMesh.userData.instanceType = type;

    // Use a consistent key: layerId_type
    const key = `${layerId}_${type}`;
    this.instances.set(key, instanceMesh);
    
    // Register with LayerManager once
    if (this.layerManager) {
      this.layerManager.addToLayer(instanceMesh, layerId);
    }
    
    return instanceMesh;
  }

  addPad(params) {
    const {
      id,
      type = 'rect',
      position = [0, 0, 0],
      size = [1, 1],
      layer = 'TOP_COPPER',
      rotation = 0
    } = params;

    const padId = id || `pad_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    // Convert string layer to ID
    const layerId = LAYERS[layer];
    if (layerId === undefined) {
      console.warn(`Unknown layer: ${layer}`);
      return null;
    }

    const padData = {
      id: padId,
      type,
      position: new THREE.Vector3(...position),
      size: new THREE.Vector2(...size),
      layer,
      rotation,
      instanceIndex: -1,
      instanceMesh: null
    };

    // Check if we have an instance mesh for this layer/type
    const instanceKey = `${layerId}_${type}`;
    if (!this.instances.has(instanceKey)) {
      console.warn(`No instance mesh created for ${instanceKey} (Layer: ${layer}). Call createInstanceMesh first.`);
      return null;
    }

    const instanceMesh = this.instances.get(instanceKey);
    
    // Find available instance index
    let instanceIndex = -1;
    for (let i = 0; i < this.maxInstances; i++) {
      if (!this.getInstanceAt(i, instanceKey)) {
        instanceIndex = i;
        break;
      }
    }

    if (instanceIndex === -1) {
      console.error('No available instance slots');
      return null;
    }

    padData.instanceIndex = instanceIndex;
    padData.instanceMesh = instanceMesh;
    padData.layerId = layerId;

    // Create transformation matrix
    const matrix = new THREE.Matrix4();
    const scale = new THREE.Vector3(size[0], size[1], 1);
    
    matrix.compose(
      new THREE.Vector3(position[0], position[1], position[2]),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, rotation)),
      scale
    );
    
    instanceMesh.setMatrixAt(instanceIndex, matrix);
    instanceMesh.instanceMatrix.needsUpdate = true;

    this.pads.set(padId, padData);
    
    return padId;
  }

  getInstanceAt(index, instanceKey) {
    for (const pad of this.pads.values()) {
      if (pad.instanceIndex === index && `${pad.layerId}_${pad.type}` === instanceKey) {
        return pad;
      }
    }
    return null;
  }

  removePad(padId) {
    const pad = this.pads.get(padId);
    if (!pad) return false;

    // Reset matrix for this instance
    const instanceKey = `${pad.layerId}_${pad.type}`;
    const instanceMesh = this.instances.get(instanceKey);
    
    if (instanceMesh) {
      const matrix = new THREE.Matrix4();
      matrix.makeScale(0, 0, 0); // Effectively hide the instance
      instanceMesh.setMatrixAt(pad.instanceIndex, matrix);
      instanceMesh.instanceMatrix.needsUpdate = true;
    }

    this.pads.delete(padId);
    return true;
  }

  updatePad(padId, updates) {
    const pad = this.pads.get(padId);
    if (!pad) return false;

    Object.assign(pad, updates);
    
    if (updates.position || updates.size || updates.rotation) {
      const instanceKey = `${pad.layerId}_${pad.type}`;
      const instanceMesh = this.instances.get(instanceKey);
      
      if (instanceMesh) {
        const matrix = new THREE.Matrix4();
        const pos = updates.position ? 
          new THREE.Vector3(...updates.position) : 
          pad.position.clone();
        const scale = updates.size ? 
          new THREE.Vector3(updates.size[0], updates.size[1], 1) : 
          new THREE.Vector3(pad.size.x, pad.size.y, 1);
        
        matrix.compose(
          pos,
          new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, updates.rotation || pad.rotation)),
          scale
        );
        
        instanceMesh.setMatrixAt(pad.instanceIndex, matrix);
        instanceMesh.instanceMatrix.needsUpdate = true;
      }
    }

    return true;
  }

  getPad(padId) {
    return this.pads.get(padId);
  }

  getAllPads() {
    return Array.from(this.pads.values());
  }

  dispose() {
    // Dispose geometries
    Object.values(this.geometries).forEach(geometry => geometry.dispose());
    
    // Dispose instance meshes
    this.instances.forEach(mesh => {
      if (mesh.geometry) mesh.geometry.dispose();
      if (mesh.material) mesh.material.dispose();
    });
    
    this.instances.clear();
    this.pads.clear();
  }
}