import React from 'react';
import {
  Play,
  Pause,
  SkipForward,
  RotateCcw,
  RefreshCw,
  Sliders,
  Database,
  Sparkles,
  Eye,
  EyeOff,
  Activity
} from 'lucide-react';

export default function ControlPanel({
  k,
  setK,
  n,
  setN,
  datasetType,
  setDatasetType,
  initMethod,
  setInitMethod,
  showLines,
  setShowLines,
  speed,
  setSpeed,
  isPlaying,
  setIsPlaying,
  onStep,
  onReset,
  onRegenerate,
  stepType, // 'assign' | 'update' | 'converged' | 'init'
  iteration,
  isConverged
}) {
  
  // Render explanatory message based on the current step type
  const getStepExplanation = () => {
    if (isConverged) {
      return {
        title: '¡Algoritmo Convergido!',
        desc: 'Los centroides ya no cambian de posición. Todos los puntos han sido óptimamente asignados según sus distancias euclidianas.',
        color: '#39ff14'
      };
    }
    
    switch (stepType) {
      case 'init':
        return {
          title: 'Algoritmo Inicializado',
          desc: 'Los puntos de datos y centroides iniciales han sido colocados en el hiperplano. Presiona "Siguiente Paso" o "Auto" para iniciar.',
          color: '#00f2fe'
        };
      case 'assign':
        return {
          title: 'Fase de Asignación',
          desc: 'Cada punto se asocia al centroide más cercano en el espacio 3D. Observa cómo cambian los colores de los puntos.',
          color: '#f355ff'
        };
      case 'update':
        return {
          title: 'Fase de Actualización',
          desc: 'Los centroides se trasladan al promedio (centro geométrico) de todos los puntos asignados a su respectivo grupo.',
          color: '#ffd700'
        };
      default:
        return {
          title: 'Simulador K-Means',
          desc: 'Configura las variables y reproduce la simulación.',
          color: '#94a3b8'
        };
    }
  };

  const explanation = getStepExplanation();

  return (
    <div className="glass-panel control-panel-container">
      <div className="panel-header">
        <h1>K-Means 3D</h1>
        <p className="subtitle">Visualizador Interactivo de Clustering</p>
      </div>

      <div className="scrollable-content">
        {/* Dynamic Step Explanation Card */}
        <div 
          className="step-card"
          style={{ borderLeft: `4px solid ${explanation.color}` }}
        >
          <div className="step-card-header">
            <Activity size={16} style={{ color: explanation.color }} />
            <span style={{ color: explanation.color, fontWeight: 600 }}>
              {explanation.title}
            </span>
          </div>
          <p className="step-card-desc">{explanation.desc}</p>
          <div className="step-badge-row">
            <span className="badge">Iteración: {iteration}</span>
            <span className="badge">
              Estado: {isConverged ? 'Convergido' : stepType === 'assign' ? 'Por Asignar' : stepType === 'update' ? 'Por Actualizar' : 'Inicial'}
            </span>
          </div>
        </div>

        {/* Algorithm Settings Section */}
        <div className="panel-section">
          <h2>
            <Sliders size={18} /> Configuración
          </h2>
          
          <div className="control-group">
            <div className="control-label-row">
              <label>Número de Clústeres (K)</label>
              <span className="control-value">{k}</span>
            </div>
            <input
              type="range"
              min="2"
              max="8"
              value={k}
              disabled={isPlaying}
              onChange={(e) => setK(parseInt(e.target.value))}
            />
          </div>

          <div className="control-group">
            <div className="control-label-row">
              <label>Cantidad de Datos (N)</label>
              <span className="control-value">{n}</span>
            </div>
            <input
              type="range"
              min="100"
              max="800"
              step="50"
              value={n}
              disabled={isPlaying}
              onChange={(e) => setN(parseInt(e.target.value))}
            />
          </div>

          <div className="control-group">
            <label>Distribución del Dataset</label>
            <select
              value={datasetType}
              disabled={isPlaying}
              onChange={(e) => setDatasetType(e.target.value)}
            >
              <option value="gaussian">Nubes Gaussianas (Blobs)</option>
              <option value="spheres">Esferas Concéntricas</option>
              <option value="helix">Doble Hélice 3D</option>
              <option value="noise">Ruido Uniforme</option>
            </select>
          </div>

          <div className="control-group">
            <label>Inicialización de Centroides</label>
            <select
              value={initMethod}
              disabled={isPlaying}
              onChange={(e) => setInitMethod(e.target.value)}
            >
              <option value="random">Selección Aleatoria</option>
              <option value="kmeans++">K-Means++ (Probabilístico)</option>
            </select>
          </div>
        </div>

        {/* Simulation Speed Section */}
        <div className="panel-section">
          <h2>
            <Activity size={18} /> Velocidad de Simulación
          </h2>
          <div className="control-group">
            <div className="control-label-row">
              <label>Intervalo de actualización</label>
              <span className="control-value">{speed}ms</span>
            </div>
            <input
              type="range"
              min="200"
              max="2000"
              step="100"
              value={speed}
              onChange={(e) => setSpeed(parseInt(e.target.value))}
            />
          </div>
        </div>

        {/* Visibility Helpers */}
        <div className="panel-section checkbox-section">
          <button 
            type="button" 
            className="toggle-button"
            onClick={() => setShowLines(!showLines)}
          >
            {showLines ? <EyeOff size={16} /> : <Eye size={16} />}
            {showLines ? 'Ocultar Enlaces Voronoi' : 'Mostrar Enlaces Voronoi'}
          </button>
        </div>
      </div>

      {/* Primary Action Buttons */}
      <div className="panel-footer">
        <div className="action-row-main">
          <button
            className="primary"
            onClick={() => setIsPlaying(!isPlaying)}
            disabled={isConverged}
          >
            {isPlaying ? <Pause size={18} /> : <Play size={18} />}
            {isPlaying ? 'Pausar' : 'Auto Play'}
          </button>
          
          <button
            onClick={onStep}
            disabled={isPlaying || isConverged}
          >
            <SkipForward size={18} />
            Siguiente
          </button>
        </div>

        <div className="action-row-secondary">
          <button onClick={onReset} className="danger">
            <RotateCcw size={16} /> Reiniciar
          </button>
          <button onClick={onRegenerate}>
            <RefreshCw size={16} /> Regenerar Datos
          </button>
        </div>
      </div>

      {/* Styled JSX scoped specifically for ControlPanel layout */}
      <style>{`
        .control-panel-container {
          position: absolute;
          top: 20px;
          left: 20px;
          width: 380px;
          max-height: calc(100vh - 40px);
          z-index: 10;
          display: flex;
          flex-direction: column;
          padding: 20px;
          overflow: hidden;
        }

        .panel-header {
          border-bottom: 1px solid var(--border-color);
          padding-bottom: 15px;
          margin-bottom: 15px;
        }

        .subtitle {
          font-size: 0.85rem;
          color: var(--text-secondary);
        }

        .scrollable-content {
          flex: 1;
          overflow-y: auto;
          padding-right: 5px;
          margin-bottom: 15px;
        }

        .step-card {
          background: rgba(10, 14, 26, 0.5);
          border-radius: 8px;
          padding: 12px;
          margin-bottom: 20px;
          border: 1px solid rgba(255, 255, 255, 0.04);
        }

        .step-card-header {
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 0.95rem;
          margin-bottom: 6px;
        }

        .step-card-desc {
          font-size: 0.85rem;
          color: var(--text-secondary);
          line-height: 1.4;
          margin-bottom: 8px;
        }

        .step-badge-row {
          display: flex;
          gap: 6px;
        }

        .badge {
          background: rgba(255, 255, 255, 0.05);
          border: 1px solid rgba(255, 255, 255, 0.08);
          font-size: 0.75rem;
          padding: 3px 8px;
          border-radius: 12px;
          color: var(--text-secondary);
        }

        .panel-section {
          margin-bottom: 20px;
          border-bottom: 1px solid rgba(255, 255, 255, 0.04);
          padding-bottom: 15px;
        }

        .panel-section h2 {
          font-size: 1rem;
          color: var(--text-primary);
          margin-bottom: 12px;
        }

        .control-group {
          margin-bottom: 14px;
        }

        .control-group label {
          display: block;
          font-size: 0.85rem;
          color: var(--text-secondary);
          margin-bottom: 6px;
        }

        .control-label-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          font-size: 0.85rem;
          color: var(--text-secondary);
          margin-bottom: 6px;
        }

        .control-value {
          color: var(--accent-cyan);
          font-weight: 600;
          background: rgba(0, 242, 254, 0.1);
          padding: 1px 6px;
          border-radius: 4px;
          font-size: 0.8rem;
        }

        .checkbox-section {
          border-bottom: none;
          padding-bottom: 0;
        }

        .toggle-button {
          width: 100%;
          justify-content: center;
          font-size: 0.85rem;
        }

        .panel-footer {
          border-top: 1px solid var(--border-color);
          padding-top: 15px;
          display: flex;
          flex-direction: column;
          gap: 10px;
        }

        .action-row-main {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 10px;
        }

        .action-row-secondary {
          display: grid;
          grid-template-columns: 1.2fr 1.8fr;
          gap: 10px;
        }
      `}</style>
    </div>
  );
}
