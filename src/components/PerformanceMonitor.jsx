import React, { useEffect, useState, useRef } from 'react';

const PerformanceMonitor = ({ renderer }) => {
  const [stats, setStats] = useState({
    fps: 60,
    memory: { geometries: 0, textures: 0 },
    render: { calls: 0, triangles: 0 }
  });
  
  const [isMinimized, setIsMinimized] = useState(false);
  const frameCountRef = useRef(0);
  const lastTimeRef = useRef(performance.now());

  useEffect(() => {
    if (!renderer) return;
    
    let animationFrameId;
    
    const updateStats = () => {
      const currentTime = performance.now();
      frameCountRef.current++;
      
      // Update FPS every second
      if (currentTime - lastTimeRef.current >= 1000) {
        const fps = Math.round((frameCountRef.current * 1000) / (currentTime - lastTimeRef.current));
        
        setStats({
          fps,
          memory: renderer.info.memory,
          render: renderer.info.render
        });
        
        frameCountRef.current = 0;
        lastTimeRef.current = currentTime;
      }
      
      animationFrameId = requestAnimationFrame(updateStats);
    };
    
    updateStats();
    
    return () => {
      if (animationFrameId) {
        cancelAnimationFrame(animationFrameId);
      }
    };
  }, [renderer]);
  
  const getFPSColor = (fps) => {
    if (fps >= 50) return '#22c55e'; // Green
    if (fps >= 30) return '#eab308'; // Yellow
    return '#ef4444'; // Red
  };
  
  const formatNumber = (num) => {
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
    return num.toString();
  };

  if (isMinimized) {
    return (
      <div 
        className="performance-monitor minimized"
        onClick={() => setIsMinimized(false)}
      >
        <div className="fps-indicator" style={{ color: getFPSColor(stats.fps) }}>
          {stats.fps} FPS
        </div>
        <div className="minimize-btn">↗</div>
      </div>
    );
  }

  return (
    <div className="performance-monitor">
      <div className="monitor-header">
        <div className="monitor-title">
          <span className="monitor-icon">⚡</span>
          Performance
        </div>
        <button 
          className="minimize-btn"
          onClick={() => setIsMinimized(true)}
        >
          ↲
        </button>
      </div>
      
      <div className="monitor-grid">
        <div className="stat-card">
          <div className="stat-value" style={{ color: getFPSColor(stats.fps) }}>
            {stats.fps}
          </div>
          <div className="stat-label">FPS</div>
          <div className="stat-bar">
            <div 
              className="stat-bar-fill"
              style={{ 
                width: `${Math.min(stats.fps, 60) / 60 * 100}%`,
                background: getFPSColor(stats.fps)
              }}
            />
          </div>
        </div>
        
        <div className="stat-card">
          <div className="stat-value">{stats.render.calls || 0}</div>
          <div className="stat-label">Draw Calls</div>
          <div className="stat-bar">
            <div 
              className="stat-bar-fill"
              style={{ 
                width: `${Math.min((stats.render.calls || 0) / 50 * 100, 100)}%`,
                background: stats.render.calls > 30 ? '#ef4444' : '#22c55e'
              }}
            />
          </div>
        </div>
        
        <div className="stat-card">
          <div className="stat-value">{formatNumber(stats.render.triangles || 0)}</div>
          <div className="stat-label">Triangles</div>
        </div>
        
        <div className="stat-card">
          <div className="stat-value">{stats.memory.geometries || 0}</div>
          <div className="stat-label">Geometries</div>
        </div>
        
        <div className="stat-card">
          <div className="stat-value">{stats.memory.textures || 0}</div>
          <div className="stat-label">Textures</div>
        </div>
      </div>
      
      <div className="monitor-footer">
        <div className="feature-indicator active">
          <div className="indicator-dot" />
          Instanced Rendering
        </div>
        <div className="feature-indicator active">
          <div className="indicator-dot" />
          Custom Shaders
        </div>
        <div className="feature-indicator active">
          <div className="indicator-dot" />
          Layer Management
        </div>
      </div>
    </div>
  );
};

export default PerformanceMonitor;