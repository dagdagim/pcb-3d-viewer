import React, { useState } from 'react';
import * as THREE from 'three';

const Sidebar = ({
  selectedObject,
  hoveredObject,
  onExport,
  onImport,
  onDemoImport,
  onClearSelection,
  isMobile = false,
  isOpen = true,
  onClose
}) => {
  const [importKey, setImportKey] = useState(0);

  const handleImportClick = () => {
    const fileInput = document.createElement('input');
    fileInput.type = 'file';
    fileInput.accept = '.json';
    fileInput.style.display = 'none';

    fileInput.onchange = (event) => {
      const file = event.target.files?.[0];
      if (file) {
        onImport(event);
        setImportKey((prev) => prev + 1);
      }
      document.body.removeChild(fileInput);
    };

    document.body.appendChild(fileInput);
    fileInput.click();
  };

  const getObjectInfo = (obj) => {
    if (!obj) return null;

    const userData = obj.userData || {};

    const info = {
      type: userData.type || 'Unknown',
      id: userData.id || 'N/A',
      layer: userData.layer || 'N/A',
      position: obj.position
        ? `${obj.position.x.toFixed(2)}, ${obj.position.y.toFixed(2)}, ${obj.position.z.toFixed(2)}`
        : 'N/A',
      worldPosition: obj.getWorldPosition
        ? (() => {
            const worldPos = new THREE.Vector3();
            obj.getWorldPosition(worldPos);
            return `${worldPos.x.toFixed(2)}, ${worldPos.y.toFixed(2)}, ${worldPos.z.toFixed(2)}`;
          })()
        : 'N/A'
    };

    if (userData.type === 'pad') {
      info.size = userData.size
        ? `${userData.size[0].toFixed(2)} × ${userData.size[1].toFixed(2)}`
        : '2.00 × 2.00';
      info.rotation = userData.rotation
        ? `${((userData.rotation * (180 / Math.PI)) || 0).toFixed(1)}°`
        : '0°';
      info.surfaceArea = userData.size
        ? `${(userData.size[0] * userData.size[1]).toFixed(2)} mm²`
        : 'N/A';
    } else if (userData.type === 'trace') {
      info.width = userData.width ? `${userData.width} mm` : 'N/A';
      info.length = 'Calculating...';
    } else if (userData.type === 'through_hole') {
      info.radius = userData.radius ? `${userData.radius} mm` : 'N/A';
      info.depth = userData.depth ? `${userData.depth} mm` : 'N/A';
    } else if (userData.type === 'board') {
      info.dimensions = `${userData.width || 100} × ${userData.height || 80} × ${
        userData.thickness || 1.6
      } mm`;
      info.surfaceArea = `${((userData.width || 100) * (userData.height || 80)).toFixed(0)} mm²`;
    }

    return info;
  };

  const selectedInfo = getObjectInfo(selectedObject);
  const hoveredInfo = getObjectInfo(hoveredObject);
  const isPadSelected = selectedInfo && selectedInfo.type === 'pad';

  const formatLabel = (key) =>
    key
      .charAt(0)
      .toUpperCase()
      .concat(key.slice(1))
      .replace(/([A-Z])/g, ' $1');

  return (
    <div
      className={`sidebar${isMobile ? ' sidebar-mobile' : ''}${isOpen ? ' open' : ''}`}
      aria-hidden={!isOpen}
    >
      {isMobile && (
        <button className="sidebar-close" onClick={onClose} aria-label="Close controls">
          ✕
        </button>
      )}
      <div className="sidebar-header">
        <h2>PCB Inspector</h2>
        <div className="selection-status">
          {isPadSelected ? (
            <div className="pad-selected">
              <div className="pad-label">Selected Pad:</div>
              <div className="pad-id">{selectedInfo.id}</div>
            </div>
          ) : selectedInfo ? (
            <div className="object-selected">Selected: {selectedInfo.type}</div>
          ) : hoveredInfo ? (
            <div className="object-hovered">Hovering: {hoveredInfo.type}</div>
          ) : (
            <div className="no-selection">Click or hover on components</div>
          )}
        </div>
      </div>

      <div className="controls-section">
        <h3>Controls</h3>
        <div className="controls-grid">
          <button className="control-btn export-btn" onClick={onExport}>
            <span className="btn-icon">💾</span>
            <span className="btn-text">Export PCB (JSON)</span>
          </button>

          <button key={importKey} className="control-btn import-btn" onClick={handleImportClick}>
            <span className="btn-icon">📁</span>
            <span className="btn-text">Import PCB</span>
          </button>

          <button className="control-btn demo-btn" onClick={onDemoImport}>
            <span className="btn-icon">🎮</span>
            <span className="btn-text">Load Demo</span>
          </button>

          <button className="control-btn clear-btn" onClick={onClearSelection}>
            <span className="btn-icon">✕</span>
            <span className="btn-text">Clear Selection (ESC)</span>
          </button>
        </div>
      </div>

      {selectedInfo && (
        <div className="info-section selected-info">
          <h3>Selected Object Details</h3>
          <div className="info-grid">
            {Object.entries(selectedInfo).map(([key, value]) => (
              <div key={key} className="info-row">
                <span className="info-label">{formatLabel(key)}:</span>
                <span className="info-value">{value}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {hoveredInfo && !selectedInfo && (
        <div className="info-section hovered-info">
          <h3>Hovered Object</h3>
          <div className="info-grid">
            <div className="info-row">
              <span className="info-label">Type:</span>
              <span className="info-value">{hoveredInfo.type}</span>
            </div>
            <div className="info-row">
              <span className="info-label">ID:</span>
              <span className="info-value">{hoveredInfo.id}</span>
            </div>
            <div className="info-row">
              <span className="info-label">Position:</span>
              <span className="info-value">{hoveredInfo.position}</span>
            </div>
          </div>
        </div>
      )}

      <div className="shortcuts-section">
        <h3>Shortcuts</h3>
        <div className="shortcuts-grid">
          <div className="shortcut">
            <kbd>T</kbd>
            <span>Translate mode</span>
          </div>
          <div className="shortcut">
            <kbd>R</kbd>
            <span>Rotate mode</span>
          </div>
          <div className="shortcut">
            <kbd>S</kbd>
            <span>Scale mode</span>
          </div>
          <div className="shortcut">
            <kbd>ESC</kbd>
            <span>Clear selection</span>
          </div>
          <div className="shortcut">
            <kbd>Click</kbd>
            <span>Select object</span>
          </div>
          <div className="shortcut">
            <kbd>Mouse Wheel</kbd>
            <span>Zoom</span>
          </div>
        </div>
      </div>

      <div className="stats-footer">
        <div className="stat">
          <div className="stat-label">Performance</div>
          <div className="stat-value">Instanced rendering</div>
        </div>
        <div className="stat">
          <div className="stat-label">Visuals</div>
          <div className="stat-value">Custom shaders</div>
        </div>
        <div className="stat">
          <div className="stat-label">Precision</div>
          <div className="stat-value">Layer management</div>
        </div>
      </div>
    </div>
  );
};

export default Sidebar;