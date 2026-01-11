export const exportPCB = (board, pads, traces, holes) => {
  const components = [];
  
  // Export pads
  pads.forEach(pad => {
    components.push({
      id: pad.id,
      type: `smd_${pad.type}`,
      pos: [pad.position.x, pad.position.y, pad.position.z],
      size: [pad.size.x, pad.size.y],
      layer: pad.layer,
      rotation: pad.rotation || 0
    });
  });
  
  // Export traces
  traces.forEach(trace => {
    const userData = trace.userData || {};
    components.push({
      id: userData.id,
      type: 'path',
      points: userData.points || [],
      width: userData.width || 0.5,
      layer: userData.layer
    });
  });
  
  // Export holes
  holes.forEach(hole => {
    const userData = hole.userData || {};
    components.push({
      id: userData.id,
      type: 'through_hole',
      pos: [hole.position.x, hole.position.y, hole.position.z],
      radius: userData.radius || 0.5,
      depth: userData.depth || 1.6,
      plating: userData.plating !== false
    });
  });
  
  return {
    board: {
      width: board.width,
      height: board.height,
      thickness: board.thickness
    },
    components
  };
};

export const importPCB = (data, padSystem, traceSystem, holeSystem, boardState) => {
  // Clear existing components
  if (padSystem) {
    const allPads = padSystem.getAllPads();
    allPads.forEach(pad => padSystem.removePad(pad.id));
  }
  
  if (traceSystem) {
    const allTraces = traceSystem.getAllTraces();
    allTraces.forEach(trace => traceSystem.removeTrace(trace.userData.id));
  }
  
  if (holeSystem) {
    const allHoles = holeSystem.getAllHoles();
    allHoles.forEach(hole => holeSystem.removeHole(hole.userData.id));
  }
  
  // Create new components from data
  data.components.forEach(comp => {
    try {
      switch (comp.type) {
        case 'smd_rect':
        case 'smd_circle':
          if (padSystem) {
            padSystem.addPad({
              id: comp.id,
              type: comp.type.replace('smd_', ''),
              position: comp.pos,
              size: comp.size,
              layer: comp.layer,
              rotation: comp.rotation || 0
            });
          }
          break;
          
        case 'path':
          if (traceSystem) {
            traceSystem.createTrace({
              id: comp.id,
              points: comp.points,
              width: comp.width,
              layer: comp.layer
            });
          }
          break;
          
        case 'through_hole':
          if (holeSystem) {
            holeSystem.createHole({
              id: comp.id,
              position: comp.pos.slice(0, 2),
              radius: comp.radius,
              depth: comp.depth,
              plating: comp.plating
            });
          }
          break;
          
        default:
          console.warn(`Unknown component type: ${comp.type}`);
      }
    } catch (error) {
      console.error(`Error importing component ${comp.id}:`, error);
    }
  });
  
  return true;
};