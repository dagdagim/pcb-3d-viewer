import * as THREE from 'three';

export class PCBRaycaster {
  constructor(camera, domElement) {
    this.camera = camera;
    this.domElement = domElement;
    this.raycaster = new THREE.Raycaster();
    this.mouse = new THREE.Vector2();
    this.hoveredObject = null;
    this.selectedObject = null;
    
    // Event listeners
    this.onMouseMove = this.onMouseMove.bind(this);
    this.onClick = this.onClick.bind(this);
    
    this.domElement.addEventListener('mousemove', this.onMouseMove);
    this.domElement.addEventListener('click', this.onClick);
    
    // Callbacks
    this.onHover = null;
    this.onSelect = null;
  }

  setCamera(camera) {
    this.camera = camera;
  }

  onMouseMove(event) {
    // Calculate mouse position in normalized device coordinates
    const rect = this.domElement.getBoundingClientRect();
    this.mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    
    this.update();
  }

  onClick(event) {
    if (this.hoveredObject) {
      if (
        this.hoveredObject.type === 'InstancedMesh' &&
        this.hoveredObject.userData &&
        typeof this.hoveredObject.userData.hoveredInstanceId === 'number'
      ) {
        this.hoveredObject.userData.selectedInstanceId = this.hoveredObject.userData.hoveredInstanceId;
      } else if (this.hoveredObject.userData) {
        delete this.hoveredObject.userData.selectedInstanceId;
      }
      this.selectedObject = this.hoveredObject;
      if (this.onSelect) {
        this.onSelect(this.selectedObject);
      }
      
      // Update shader uniforms
      this.updateShaderStates();
    }
  }

  update() {
    // Update the picking ray with the camera and mouse position
    this.raycaster.setFromCamera(this.mouse, this.camera);
    
    // Find intersected objects
    const intersects = this.raycaster.intersectObjects(
      this.scene ? this.scene.children : [],
      true
    );

    // Filter to find pickable objects (skip board/non-pickable)
    const intersect = intersects.find((i) => {
      const obj = i.object;
      const userData = obj.userData || {};
      return (
        userData.type !== 'board' &&
        userData.pickable !== false &&
        obj.visible &&
        (userData.type || obj.type === 'InstancedMesh')
      );
    });
    
    // Handle hover state
    if (intersect && intersect.object !== this.hoveredObject) {
      const oldHovered = this.hoveredObject;
      this.hoveredObject = intersect.object;
      
      if (
        this.hoveredObject.type === 'InstancedMesh' &&
        intersect.instanceId !== undefined
      ) {
        this.hoveredObject.userData = this.hoveredObject.userData || {};
        this.hoveredObject.userData.hoveredInstanceId = intersect.instanceId;
      }
      if (oldHovered && oldHovered.userData) {
        delete oldHovered.userData.hoveredInstanceId;
      }
      
      // Update shader uniforms
      this.updateShaderStates();
      
      // Change cursor
      this.domElement.style.cursor = 'pointer';
      
      if (this.onHover) {
        this.onHover(this.hoveredObject, oldHovered);
      }
    } else if (!intersect && this.hoveredObject) {
      const oldHovered = this.hoveredObject;
      this.hoveredObject = null;
      
      // Update shader uniforms
      this.updateShaderStates();
      
      // Reset cursor
      this.domElement.style.cursor = 'default';
      
      if (this.onHover) {
        this.onHover(null, oldHovered);
      }
      if (oldHovered && oldHovered.userData) {
        delete oldHovered.userData.hoveredInstanceId;
      }
    }
  }

  updateShaderStates() {
    // Reset previous hovered/selected objects
    if (this.lastHovered && this.lastHovered !== this.hoveredObject) {
      this.setObjectHovered(this.lastHovered, false);
    }
    if (this.lastSelected && this.lastSelected !== this.selectedObject) {
      this.setObjectSelected(this.lastSelected, false);
    }
    
    // Set new states
    if (this.hoveredObject) {
      this.setObjectHovered(this.hoveredObject, true);
    }
    if (this.selectedObject) {
      this.setObjectSelected(this.selectedObject, true);
    }
    
    this.lastHovered = this.hoveredObject;
    this.lastSelected = this.selectedObject;
  }

  setObjectHovered(object, hovered) {
    if (object.material && object.material.uniforms) {
      object.material.uniforms.uHovered.value = hovered ? 1 : 0;
    } else if (object.material && object.material.setHovered) {
      object.material.setHovered(hovered);
    }
    const hasInstance = object.userData && typeof object.userData.hoveredInstanceId === 'number';
    if (object.material && object.material.setInstanceHovered) {
      object.material.setInstanceHovered(hovered && hasInstance);
    } else if (object.material && object.material.uniforms && object.material.uniforms.uInstanceHovered) {
      object.material.uniforms.uInstanceHovered.value = hovered && hasInstance ? 1 : 0;
    }
  }

  setObjectSelected(object, selected) {
    if (object.material && object.material.uniforms) {
      object.material.uniforms.uSelected.value = selected ? 1 : 0;
    } else if (object.material && object.material.setSelected) {
      object.material.setSelected(selected);
    }
    const hasInstance = object.userData && typeof object.userData.selectedInstanceId === 'number';
    if (object.material && object.material.setInstanceSelected) {
      object.material.setInstanceSelected(selected && hasInstance);
    } else if (object.material && object.material.uniforms && object.material.uniforms.uInstanceSelected) {
      object.material.uniforms.uInstanceSelected.value = selected && hasInstance ? 1 : 0;
    }
  }

  setScene(scene) {
    this.scene = scene;
  }

  clearSelection() {
    if (this.selectedObject) {
      if (this.selectedObject.userData) {
        delete this.selectedObject.userData.selectedInstanceId;
      }
      this.setObjectSelected(this.selectedObject, false);
      this.selectedObject = null;
      this.lastSelected = null;
    }
  }

  dispose() {
    this.domElement.removeEventListener('mousemove', this.onMouseMove);
    this.domElement.removeEventListener('click', this.onClick);
    this.clearSelection();
  }
}