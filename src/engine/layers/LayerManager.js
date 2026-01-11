import * as THREE from 'three';

export const LAYERS = {
  SUBSTRATE: 0,
  TOP_COPPER: 1,
  BOTTOM_COPPER: -1,
  TOP_SOLDER: 2,
  BOTTOM_SOLDER: -2,
  TOP_SILK: 3,
  BOTTOM_SILK: -3
};

export class LayerManager {
  constructor() {
    this.layers = new Map();
    this.zOffsets = new Map([
      [LAYERS.SUBSTRATE, 0],
      [LAYERS.TOP_COPPER, 0.01],
      [LAYERS.BOTTOM_COPPER, -0.01],
      [LAYERS.TOP_SOLDER, 0.02],
      [LAYERS.BOTTOM_SOLDER, -0.02],
      [LAYERS.TOP_SILK, 0.03],
      [LAYERS.BOTTOM_SILK, -0.03]
    ]);
  }

  createLayer(layerId, color = 0x888888) {
    const layer = {
      id: layerId,
      objects: [],
      visible: true,
      color
    };
    this.layers.set(layerId, layer);
    return layer;
  }

  addToLayer(object, layerId) {
    const layer = this.layers.get(layerId);
    if (!layer) {
      console.warn(`Layer ${layerId} does not exist`);
      return;
    }

    // Apply Z offset to avoid Z-fighting
    const zOffset = this.zOffsets.get(layerId) || 0;
    object.position.z += zOffset;

    // Apply polygon offset for materials
    if (object.material) {
      object.material.polygonOffset = true;
      object.material.polygonOffsetFactor = layerId;
      object.material.polygonOffsetUnits = 1;
    }

    object.userData.layer = layerId;
    layer.objects.push(object);
    
    return object;
  }

  setLayerVisible(layerId, visible) {
    const layer = this.layers.get(layerId);
    if (layer) {
      layer.visible = visible;
      layer.objects.forEach(obj => {
        obj.visible = visible;
      });
    }
  }

  disposeLayer(layerId) {
    const layer = this.layers.get(layerId);
    if (layer) {
      layer.objects.forEach(obj => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) obj.material.dispose();
      });
      this.layers.delete(layerId);
    }
  }

  disposeAll() {
    this.layers.forEach((layer, layerId) => {
      this.disposeLayer(layerId);
    });
  }
}