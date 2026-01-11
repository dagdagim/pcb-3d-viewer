import React from 'react';
import PCBViewer from './components/PCBViewer';
import './App.css';

function App() {
  return (
    <div className="App">
      <header className="App-header">
        <h1>PCB 3D Viewer & Editor</h1>
        <p>High-performance PCB visualization with vanilla Three.js</p>
        <div className="tech-badges">
          <span className="badge">Instanced Rendering</span>
          <span className="badge">Custom Shaders</span>
          <span className="badge">Precise Layer Management</span>
        </div>
      </header>

      <main>
        <PCBViewer />
      </main>

      {/* Updated footer */}
      <footer>
        <div className="footer-content">
          <p>
            Click on components to select • Use T/R/S keys for transform modes • ESC to clear selection
          </p>
          <div className="footer-stats">
            <span>Performance: Instanced rendering</span>
            <span>•</span>
            <span>Visuals: Custom shaders</span>
            <span>•</span>
            <span>Precision: Layer management</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;
