import React, { useRef, useEffect, useState, useCallback } from 'react';
import * as THREE from 'three';
import { PCBRenderer } from '../engine/core/renderer';
import { LayerManager, LAYERS } from '../engine/layers/LayerManager';
import { PadSystem } from '../engine/primitives/PadSystem';
import { ThroughHole } from '../engine/primitives/ThroughHole';
import { TraceSystem } from '../engine/primitives/Trace';
import { CopperShaderMaterial } from '../engine/materials/CopperShader';
import { PCBRaycaster } from '../engine/interaction/Raycaster';
import { PCBTransformControl } from '../engine/interaction/TransformControl';
import { PCBOrbitControl } from '../engine/interaction/OrbitControl';
import { exportPCB } from '../utils/serialization';
import Sidebar from './Sidebar';
import PerformanceMonitor from './PerformanceMonitor';

const getLayerColor = (layerKey) => {
  switch (layerKey) {
    case 'TOP_COPPER':
      return 0xFFD700;
    case 'BOTTOM_COPPER':
      return 0xCD7F32;
    case 'SUBSTRATE':
      return 0x8B4513;
    default:
      return 0x888888;
  }
};

const PCBViewer = () => {
  const containerRef = useRef(null);
  const rendererRef = useRef(null);
  const layerManagerRef = useRef(null);
  const padSystemRef = useRef(null);
  const traceSystemRef = useRef(null);
  const holeSystemRef = useRef(null);
  const raycasterRef = useRef(null);
  const transformControlRef = useRef(null);
  const orbitControlRef = useRef(null);
  
  const [selectedObject, setSelectedObject] = useState(null);
  const [hoveredObject, setHoveredObject] = useState(null);
  const [isMobile, setIsMobile] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [boardState, setBoardState] = useState({
    width: 100,
    height: 80,
    thickness: 1.6
  });

  // Initialize everything
  useEffect(() => {
    const fitBoardToView = (camera, orbitControl) => {
      if (!camera || !containerRef.current) return;

      const { width, height } = boardState;
      const radius = Math.max(width, height) * 0.6;
      const fov = (camera.fov * Math.PI) / 180;
      const dist = (radius / Math.sin(fov / 2)) * 1.1;

      camera.position.set(0, radius * 0.35, dist);
      camera.lookAt(0, 0, 0);

      if (orbitControl?.controls) {
        orbitControl.controls.target.set(0, 0, 0);
        orbitControl.controls.minDistance = radius * 0.4;
        orbitControl.controls.maxDistance = radius * 6;
        orbitControl.controls.update();
      }
    };

    const updateViewportState = () => {
      const isSmall = window.innerWidth <= 900;
      setIsMobile(isSmall);
      setIsSidebarOpen(!isSmall);
    };

    updateViewportState();
    window.addEventListener('resize', updateViewportState);
    const handleResize = () => {
      if (!rendererRef.current || !containerRef.current) return;
      const { clientWidth, clientHeight } = containerRef.current;
      rendererRef.current.resize(clientWidth, clientHeight);
      fitBoardToView(rendererRef.current.camera, orbitControlRef.current);
    };
    window.addEventListener('resize', handleResize);

    console.log('🚀 PCBViewer mounting...');

    if (!containerRef.current) {
      console.log('Container ref is null');
      return;
    }

    console.log(
      'Container size:',
      containerRef.current.clientWidth,
      'x',
      containerRef.current.clientHeight
    );

    // 1. Initialize renderer
    const pcbRenderer = new PCBRenderer(containerRef.current);
    const { scene, camera, renderer } = pcbRenderer.init();
    rendererRef.current = pcbRenderer;

    // 2. Create board substrate
    const boardGeometry = new THREE.BoxGeometry(
      boardState.width,
      boardState.height,
      boardState.thickness
    );
    const boardMaterial = new THREE.MeshPhysicalMaterial({ 
      color: 0x4a3728,
      roughness: 0.8,
      metalness: 0.1,
      clearcoat: 0.1,
      clearcoatRoughness: 0.5,
      polygonOffset: true,
      polygonOffsetFactor: -5,
      polygonOffsetUnits: 1
    });
    const board = new THREE.Mesh(boardGeometry, boardMaterial);
    board.userData = {
      type: 'board',
      pickable: false,
      width: boardState.width,
      height: boardState.height,
      thickness: boardState.thickness
    };
    const edges = new THREE.EdgesGeometry(boardGeometry);
    const lineMaterial = new THREE.LineBasicMaterial({ color: 0x000000, linewidth: 2 });
    const boardEdges = new THREE.LineSegments(edges, lineMaterial);
    boardEdges.userData.pickable = false;
    board.add(boardEdges);
    scene.add(board);

    // 3. Initialize layer manager
    const layerManager = new LayerManager();
    layerManagerRef.current = layerManager;
    
    // Create layers with color coding
    Object.keys(LAYERS).forEach(layerKey => {
      const layerId = LAYERS[layerKey];
      if (typeof layerId === 'number') {
        layerManager.createLayer(layerId, getLayerColor(layerKey));
      }
    });

    // 4. Initialize systems
    const padSystem = new PadSystem(layerManager);
    padSystemRef.current = padSystem;
    
    const traceSystem = new TraceSystem(layerManager);
    traceSystemRef.current = traceSystem;
    
    const holeSystem = new ThroughHole(layerManager);
    holeSystemRef.current = holeSystem;

    // 5. Create instance meshes for pads
    const copperMaterial = new CopperShaderMaterial({ color: 0xFFD700 });

    const topPadMesh = padSystem.createInstanceMesh(
      LAYERS.TOP_COPPER,
      copperMaterial,
      'rect'
    );
    if (topPadMesh) {
      console.log('✅ Created top pad instance mesh:', topPadMesh);
      scene.add(topPadMesh);
    }
    
    const bottomPadMesh = padSystem.createInstanceMesh(
      LAYERS.BOTTOM_COPPER,
      copperMaterial,
      'rect'
    );
    if (bottomPadMesh) {
      console.log('✅ Created bottom pad instance mesh:', bottomPadMesh);
      scene.add(bottomPadMesh);
    }

    const topCirclePadMesh = padSystem.createInstanceMesh(
      LAYERS.TOP_COPPER,
      copperMaterial,
      'circle'
    );
    if (topCirclePadMesh) {
      console.log('✅ Created top circle pad instance mesh:', topCirclePadMesh);
      scene.add(topCirclePadMesh);
    }

    const bottomCirclePadMesh = padSystem.createInstanceMesh(
      LAYERS.BOTTOM_COPPER,
      copperMaterial,
      'circle'
    );
    if (bottomCirclePadMesh) {
      console.log('✅ Created bottom circle pad instance mesh:', bottomCirclePadMesh);
      scene.add(bottomCirclePadMesh);
    }

    // 6. Initialize interaction systems
    const raycaster = new PCBRaycaster(camera, renderer.domElement);
    raycaster.setScene(scene);
    raycasterRef.current = raycaster;
    
    const transformControl = new PCBTransformControl(camera, renderer.domElement, scene);
    transformControl.init();
    transformControlRef.current = transformControl;

    const orbitControl = new PCBOrbitControl(camera, renderer.domElement);
    orbitControlRef.current = orbitControl;

    fitBoardToView(camera, orbitControl);

    // Setup event callbacks
    raycaster.onHover = (object, oldObject) => {
      setHoveredObject(object);
    };

    raycaster.onSelect = (object) => {
      setSelectedObject(object);
      transformControl.attach(object);
    };

    transformControl.onChange = (object) => {
      // Update React state when object is transformed
      if (object.userData.id) {
        console.log('Object moved:', object.position);
      }
    };

    transformControl.onChangeEnd = (object) => {
      // Could save state here
    };

    // 7. Start animation loop
    pcbRenderer.startAnimation((delta) => {
      // Update shader time
      if (copperMaterial) {
        copperMaterial.update(Date.now() * 0.001);
      }
      
      orbitControl.update();
      // Update raycaster
      raycaster.update();
    });

    // 8. Add some test components
    addTestComponents(padSystem, traceSystem, holeSystem);

    // Cleanup function
    return () => {
      raycaster.dispose();
      transformControl.dispose();
      orbitControl.dispose();
      padSystem.dispose();
      traceSystem.dispose();
      holeSystem.dispose();
      layerManager.disposeAll();
      pcbRenderer.dispose();
      window.removeEventListener('resize', updateViewportState);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  const addTestComponents = (padSystem, traceSystem, holeSystem) => {
    const gridSize = 8;
    for (let x = 0; x < gridSize; x += 1) {
      for (let y = 0; y < gridSize; y += 1) {
        const id = `pad_${x}_${y}`;
        const isTopLayer = (x + y) % 2 === 0;

        padSystem.addPad({
          id,
          type: Math.random() > 0.5 ? 'rect' : 'circle',
          position: [
            (x - gridSize / 2) * 10 + 5,
            (y - gridSize / 2) * 10 + 5,
            0
          ],
          size: [
            2 + Math.random() * 3,
            2 + Math.random() * 3
          ],
          layer: isTopLayer ? 'TOP_COPPER' : 'BOTTOM_COPPER',
          rotation: Math.random() * Math.PI * 2
        });
      }
    }

    const tracePoints1 = [];
    for (let i = 0; i < 20; i += 1) {
      const angle = (i / 20) * Math.PI * 2;
      tracePoints1.push([
        Math.cos(angle) * 20,
        Math.sin(angle) * 20
      ]);
    }

    traceSystem.createTrace({
      id: 'trace_spiral',
      points: tracePoints1,
      width: 0.6,
      layer: 'TOP_COPPER',
      color: 0xFFD700
    });

    for (let x = 0; x < gridSize - 1; x += 1) {
      for (let y = 0; y < gridSize - 1; y += 1) {
        holeSystem.createHole({
          id: `hole_${x}_${y}`,
          position: [
            (x - gridSize / 2 + 0.5) * 10,
            (y - gridSize / 2 + 0.5) * 10
          ],
          radius: 0.5 + Math.random() * 0.5,
          depth: 1.6
        });
      }
    }
  };

  const handleExport = useCallback(() => {
    const state = exportPCB(
      boardState,
      padSystemRef.current?.getAllPads() || [],
      traceSystemRef.current?.getAllTraces() || [],
      holeSystemRef.current?.getAllHoles() || []
    );
    
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'pcb_layout.json';
    a.click();
    URL.revokeObjectURL(url);
  }, [boardState]);

  const debugScene = useCallback(() => {
    if (!rendererRef.current || !rendererRef.current.scene) {
      console.log('No scene available');
      return;
    }

    const scene = rendererRef.current.scene;
    console.log('=== SCENE DEBUG ===');
    console.log('Total children:', scene.children.length);

    scene.children.forEach((child, i) => {
      console.log(`\n[${i}] ${child.type} - ${child.constructor.name}`);
      console.log('  Position:', child.position);
      console.log('  Visible:', child.visible);
      console.log('  UserData:', child.userData);

      if (child.type === 'InstancedMesh') {
        console.log('  Instance count:', child.count);
        console.log('  Instance matrix needs update:', child.instanceMatrix.needsUpdate);
      }

      if (child.children && child.children.length > 0) {
        console.log(`  Has ${child.children.length} children:`);
        child.children.forEach((subchild, j) => {
          console.log(`    [${j}] ${subchild.type} - ${subchild.userData?.type || 'no type'}`);
        });
      }
    });

    if (padSystemRef.current) {
      console.log('\n=== PAD SYSTEM ===');
      const pads = padSystemRef.current.getAllPads();
      console.log('Total pads:', pads.length);
      pads.forEach((pad, i) => {
        console.log(`  [${i}] ${pad.id} - ${pad.type} - layer:${pad.layer}`);
      });
    }

    if (traceSystemRef.current) {
      console.log('\n=== TRACE SYSTEM ===');
      const traces = traceSystemRef.current.getAllTraces();
      console.log('Total traces:', traces.length);
    }

    if (holeSystemRef.current) {
      console.log('\n=== HOLE SYSTEM ===');
      const holes = holeSystemRef.current.getAllHoles();
      console.log('Total holes:', holes.length);
    }
  }, []);

  const handleImport = useCallback((event) => {
    console.log('=== STARTING IMPORT ===');

    const fileList = event?.target?.files || event?.dataTransfer?.files;
    const file = fileList && fileList[0] ? fileList[0] : null;

    if (!file) {
      console.log('No file provided');
      return;
    }

    const reader = new FileReader();

    reader.onload = (e) => {
      try {
        const data = JSON.parse(e.target.result);
        console.log('📦 Import data:', data);
        console.log('📊 Board size:', data.board);
        console.log('🔢 Components count:', data.components?.length || 0);

        console.log('🧹 Clearing existing components...');
        const scene = rendererRef.current?.scene;
        console.log('🌍 Scene children before clear:', scene?.children.length || 0);

        if (padSystemRef.current) {
          const allPads = padSystemRef.current.getAllPads();
          console.log('Found', allPads.length, 'pads to clear');
          allPads.forEach((pad) => {
            if (pad?.id) {
              padSystemRef.current.removePad(pad.id);
            }
          });
        } else {
          console.warn('Pad system not available during clear');
        }

        if (traceSystemRef.current) {
          const allTraces = traceSystemRef.current.getAllTraces();
          console.log('Found', allTraces.length, 'traces to clear');
          allTraces.forEach((trace) => {
            const userData = trace.userData || {};
            if (userData.id) {
              traceSystemRef.current.removeTrace(userData.id);
            }
          });
        } else {
          console.warn('Trace system not available during clear');
        }

        if (holeSystemRef.current) {
          const allHoles = holeSystemRef.current.getAllHoles();
          console.log('Found', allHoles.length, 'holes to clear');
          allHoles.forEach((hole) => {
            const userData = hole.userData || {};
            if (userData.id) {
              holeSystemRef.current.removeHole(userData.id);
            }
          });
        } else {
          console.warn('Hole system not available during clear');
        }

        if (raycasterRef.current) {
          raycasterRef.current.clearSelection();
        }
        if (transformControlRef.current) {
          transformControlRef.current.detach();
        }
        setSelectedObject(null);
        setHoveredObject(null);

        if (data.board) {
          console.log('📐 Setting board size:', data.board);
          setBoardState({
            width: data.board.width || 100,
            height: data.board.height || 80,
            thickness: data.board.thickness || 1.6
          });
        }

        if (data.components && Array.isArray(data.components)) {
          console.log('🔄 Importing components...');

          let importedCount = 0;
          const importErrors = [];

          data.components.forEach((comp, index) => {
            console.log(`\n📝 Importing component ${index + 1}/${data.components.length}:`, {
              id: comp.id,
              type: comp.type,
              pos: comp.pos,
              layer: comp.layer
            });

            try {
              switch (comp.type) {
                case 'smd_rect':
                case 'smd_circle':
                  if (padSystemRef.current) {
                    console.log('🔘 Creating pad...');
                    const padType = comp.type === 'smd_rect' ? 'rect' : 'circle';
                    const padId = comp.id || `imported_pad_${index}`;
                    const createdId = padSystemRef.current.addPad({
                      id: padId,
                      type: padType,
                      position: comp.pos || [0, 0, 0],
                      size: comp.size || [1, 1],
                      layer: comp.layer || 'TOP_COPPER',
                      rotation: comp.rotation || 0
                    });

                    if (createdId) {
                      importedCount++;
                      console.log('✅ Pad created successfully');
                      const pad = padSystemRef.current.getPad(padId);
                      console.log('📋 Pad data after creation:', pad);
                    } else {
                      console.error('❌ Failed to create pad');
                    }
                  } else {
                    console.error('❌ Pad system not available');
                    importErrors.push(`Pad system missing for component ${index}`);
                  }
                  break;

                case 'path':
                  if (traceSystemRef.current) {
                    console.log('🔄 Creating trace...');
                    const traceId = comp.id || `imported_trace_${index}`;
                    const trace = traceSystemRef.current.createTrace({
                      id: traceId,
                      points: comp.points || [[0, 0], [10, 0]],
                      width: comp.width || 0.5,
                      layer: comp.layer || 'TOP_COPPER'
                    });

                    if (trace) {
                      importedCount++;
                      console.log('✅ Trace created successfully');
                      const traceMesh = traceSystemRef.current.getTrace(traceId);
                      console.log('📋 Trace mesh:', traceMesh);
                      console.log('📋 Trace parent:', traceMesh?.parent);
                    } else {
                      console.error('❌ Failed to create trace');
                    }
                  } else {
                    console.error('❌ Trace system not available');
                    importErrors.push(`Trace system missing for component ${index}`);
                  }
                  break;

                case 'through_hole':
                  if (holeSystemRef.current) {
                    console.log('🕳️ Creating hole...');
                    const holeId = comp.id || `imported_hole_${index}`;
                    const hole = holeSystemRef.current.createHole({
                      id: holeId,
                      position: comp.pos || [0, 0],
                      radius: comp.radius || 0.5,
                      depth: comp.depth || 1.6,
                      plating: comp.plating !== false
                    });

                    if (hole) {
                      importedCount++;
                      console.log('✅ Hole created successfully');
                      const holeMesh = holeSystemRef.current.getHole(holeId);
                      console.log('📋 Hole mesh:', holeMesh);
                    } else {
                      console.error('❌ Failed to create hole');
                    }
                  } else {
                    console.error('❌ Hole system not available');
                    importErrors.push(`Hole system missing for component ${index}`);
                  }
                  break;

                default:
                  console.warn(`⚠️ Unknown component type: ${comp.type}`);
                  importErrors.push(`Unknown type: ${comp.type}`);
              }
            } catch (error) {
              console.error(`❌ Error importing component ${index}:`, error);
              importErrors.push(`Index ${index}: ${error.message}`);
            }
          });

          console.log('\n📊 IMPORT SUMMARY:');
          console.log(`✅ Successfully imported: ${importedCount} components`);
          console.log(`❌ Errors: ${importErrors.length}`);
          if (importErrors.length > 0) {
            console.log('Error details:', importErrors);
          }

          if (rendererRef.current) {
            console.log('🔄 Forcing render update...');
            rendererRef.current.renderer.render(rendererRef.current.scene, rendererRef.current.camera);
          }

          console.log('🌍 Scene children after import:', scene?.children.length || 0);
          console.log('🔍 Scene contents:');
          scene?.children.forEach((child, i) => {
            console.log(`  ${i}. ${child.type} - ${child.userData?.type || 'no userData'}`);
          });

          setTimeout(() => {
            alert(`✅ Successfully imported ${importedCount} components!\nCheck console for details.`);
          }, 100);
        }
      } catch (error) {
        console.error('❌ Error parsing JSON file:', error);
        alert('❌ Error importing PCB file. Please check the file format.');
      }
    };

    reader.onerror = () => {
      console.error('❌ Error reading file');
      alert('❌ Error reading file. Please try again.');
    };

    reader.readAsText(file);

    console.log('=== IMPORT PROCESS STARTED ===');
  }, []);

  const handleDemoImport = useCallback(() => {
    console.log('Loading demo PCB...');

    const demoData = {
      board: {
        width: 120,
        height: 90,
        thickness: 1.6
      },
      components: [
        {
          id: 'demo_mcu',
          type: 'smd_rect',
          pos: [0, 0, 0.8],
          size: [12, 12],
          layer: 'TOP_COPPER',
          rotation: 45
        },
        {
          id: 'demo_usb',
          type: 'smd_rect',
          pos: [-40, 0, 0.8],
          size: [8, 14],
          layer: 'TOP_COPPER',
          rotation: 0
        },
        {
          id: 'demo_led_red',
          type: 'smd_circle',
          pos: [30, 30, 0.8],
          size: [2, 2],
          layer: 'TOP_COPPER',
          rotation: 0
        },
        {
          id: 'demo_led_green',
          type: 'smd_circle',
          pos: [35, 30, 0.8],
          size: [2, 2],
          layer: 'TOP_COPPER',
          rotation: 0
        },
        {
          id: 'demo_trace_power',
          type: 'path',
          points: [[-40, 7], [-30, 7], [-20, 10], [0, 10]],
          width: 1.0,
          layer: 'TOP_COPPER'
        },
        {
          id: 'demo_trace_signal',
          type: 'path',
          points: [[-40, -7], [-30, -7], [0, 0]],
          width: 0.3,
          layer: 'TOP_COPPER'
        },
        {
          id: 'demo_hole_mount',
          type: 'through_hole',
          pos: [50, 40],
          radius: 1.5,
          depth: 1.6,
          plating: true
        }
      ]
    };

    const demoBlob = new Blob([JSON.stringify(demoData, null, 2)], { type: 'application/json' });
    const fakeEvent = {
      target: {
        files: [demoBlob]
      }
    };

    handleImport(fakeEvent);
  }, [handleImport]);

  const handleClearSelection = useCallback(() => {
    if (raycasterRef.current) {
      raycasterRef.current.clearSelection();
    }
    if (transformControlRef.current) {
      transformControlRef.current.detach();
    }
    setSelectedObject(null);
  }, []);

  return (
    <div className="viewer-shell">
      <Sidebar 
        selectedObject={selectedObject}
        hoveredObject={hoveredObject}
        onExport={handleExport}
        onImport={handleImport}
        onDemoImport={handleDemoImport}
        onDebugScene={debugScene}
        onClearSelection={handleClearSelection}
        isMobile={isMobile}
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
      />
      <div 
        ref={containerRef} 
        className="viewer-canvas"
      >
        {isMobile && (
          <button
            className="mobile-sidebar-toggle"
            onClick={() => setIsSidebarOpen((open) => !open)}
            aria-label="Toggle controls"
          >
            {isSidebarOpen ? 'Hide Controls' : 'Show Controls'}
          </button>
        )}
        {rendererRef.current?.renderer && (
          <PerformanceMonitor renderer={rendererRef.current.renderer} />
        )}
      </div>
    </div>
  );
};

export default PCBViewer;