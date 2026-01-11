import * as THREE from 'three';
import { TransformControls } from 'three/examples/jsm/controls/TransformControls.js';

export class PCBTransformControl {
  constructor(camera, domElement, scene) {
    this.camera = camera;
    this.domElement = domElement;
    this.scene = scene;
    this.control = null;
    this.helper = null;
    this.currentObject = null;
    
    this.onChange = null;
    this.onChangeStart = null;
    this.onChangeEnd = null;
  }

  init() {
    this.control = new TransformControls(this.camera, this.domElement);
    this.control.setSpace('world');
    this.control.setMode('translate');
    
    // Lock to XZ plane for PCB components
    this.control.showX = true;
    this.control.showY = false;
    this.control.showZ = true;
    
    // Add event listeners
    this.control.addEventListener('change', () => {
      if (this.onChange && this.currentObject) {
        this.onChange(this.currentObject);
      }
    });
    
    this.control.addEventListener('mouseDown', () => {
      if (this.onChangeStart && this.currentObject) {
        this.onChangeStart(this.currentObject);
      }
    });
    
    this.control.addEventListener('mouseUp', () => {
      if (this.onChangeEnd && this.currentObject) {
        this.onChangeEnd(this.currentObject);
      }
    });
    
    if (typeof this.control.getHelper === 'function') {
      this.helper = this.control.getHelper();
      this.helper.visible = false;
      this.scene.add(this.helper);
    } else {
      this.helper = this.control;
      this.scene.add(this.control);
    }
    
    // Handle keyboard shortcuts
    window.addEventListener('keydown', (event) => {
      switch (event.key.toLowerCase()) {
        case 't':
          this.control.setMode('translate');
          break;
        case 'r':
          this.control.setMode('rotate');
          break;
        case 's':
          this.control.setMode('scale');
          break;
        case 'escape':
          this.detach();
          break;
      }
    });
  }

  attach(object) {
    if (this.currentObject === object) return;
    
    this.detach();
    this.currentObject = object;
    
    if (object) {
      this.control.attach(object);
      if (this.helper) {
        this.helper.visible = true;
      } else {
        this.control.visible = true;
      }
    } else {
      if (this.helper) {
        this.helper.visible = false;
      } else {
        this.control.visible = false;
      }
    }
  }

  detach() {
    if (this.currentObject) {
      this.control.detach();
      this.currentObject = null;
      if (this.helper) {
        this.helper.visible = false;
      } else {
        this.control.visible = false;
      }
    }
  }

  setMode(mode) {
    this.control.setMode(mode);
  }

  dispose() {
    if (this.control) {
      this.control.dispose();
      const target = this.helper || this.control;
      if (target && target.parent) {
        target.parent.remove(target);
      }
    }
  }
}