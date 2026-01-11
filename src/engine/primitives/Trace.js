import * as THREE from 'three';
import { LAYERS } from '../layers/LayerManager';

export class TraceSystem {
  constructor(layerManager) {
    this.layerManager = layerManager;
    this.traces = new Map();
  }

  createTrace(params) {
    const {
      id,
      points = [[0, 0], [10, 0]],
      width = 0.5,
      layer = 'TOP_COPPER',
      color = 0xFFD700
    } = params;

    const traceId = id || `trace_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    // Convert 2D points to 3D. LayerManager will handle global Z offset, 
    // but we can set local Z to 0 or keep it if LayerManager adds to it.
    // Given the previous code had manual Z, we'll keep it but rely on LayerManager for Layer registration.
    const z = layer.includes('TOP') ? 0.01 : -0.01;
    const vec3Points = points.map(p => new THREE.Vector3(p[0], p[1], z));

    // Create path from points
    const path = new THREE.CatmullRomCurve3(vec3Points);
    
    // Create tube geometry along the path
    const geometry = new THREE.TubeGeometry(
      path,
      points.length * 5, // segments
      width / 2, // radius
      8, // radial segments
      false // closed
    );

    const material = new THREE.MeshBasicMaterial({ 
      color,
      side: THREE.DoubleSide
    });

    const mesh = new THREE.Mesh(geometry, material);
    
    mesh.userData.type = 'trace';
    mesh.userData.id = traceId;
    mesh.userData.points = points;
    mesh.userData.width = width;
    mesh.userData.layer = layer;

    // Add to appropriate layer
    const layerId = LAYERS[layer];
    if (layerId !== undefined) {
      this.layerManager.addToLayer(mesh, layerId);
    } else {
      console.warn(`Unknown trace layer: ${layer}`);
    }

    this.traces.set(traceId, mesh);
    
    return {
      id: traceId,
      mesh,
      update: (newPoints) => this.updateTrace(traceId, newPoints),
      remove: () => this.removeTrace(traceId)
    };
  }

  updateTrace(traceId, newPoints) {
    const trace = this.traces.get(traceId);
    if (!trace) return false;

    // Dispose old geometry
    trace.geometry.dispose();

    const z = trace.userData.layer.includes('TOP') ? 0.01 : -0.01;
    const vec3Points = newPoints.map(p => new THREE.Vector3(p[0], p[1], z));
    const path = new THREE.CatmullRomCurve3(vec3Points);
    
    // Create new geometry
    trace.geometry = new THREE.TubeGeometry(
      path,
      newPoints.length * 5,
      trace.userData.width / 2,
      8,
      false
    );

    trace.userData.points = newPoints;
    return true;
  }

  removeTrace(traceId) {
    const trace = this.traces.get(traceId);
    if (!trace) return false;

    // Remove from scene
    if (trace.parent) {
      trace.parent.remove(trace);
    }
    
    // Dispose resources
    if (trace.geometry) trace.geometry.dispose();
    if (trace.material) trace.material.dispose();
    
    this.traces.delete(traceId);
    return true;
  }

  getTrace(traceId) {
    return this.traces.get(traceId);
  }

  getAllTraces() {
    return Array.from(this.traces.values());
  }

  dispose() {
    this.traces.forEach(trace => {
      if (trace.geometry) trace.geometry.dispose();
      if (trace.material) trace.material.dispose();
    });
    this.traces.clear();
  }
}