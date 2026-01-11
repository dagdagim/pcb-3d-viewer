import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

export class PCBOrbitControl {
  constructor(camera, domElement) {
    this.camera = camera;
    this.domElement = domElement;
    this.controls = new OrbitControls(camera, domElement);

    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.05;
    this.controls.rotateSpeed = 0.5;
    this.controls.panSpeed = 0.5;
    this.controls.zoomSpeed = 0.5;

    this.controls.minPolarAngle = 0;
    this.controls.maxPolarAngle = Math.PI / 2;

    this.controls.minDistance = 10;
    this.controls.maxDistance = 200;

    this.controls.enablePan = true;
    this.controls.target.set(0, 0, 0);
    this.controls.update();
  }

  update() {
    this.controls.update();
  }

  dispose() {
    this.controls.dispose();
  }

  reset() {
    this.controls.reset();
  }
}
