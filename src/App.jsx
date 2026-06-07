import React, { useState, useEffect, useCallback } from 'react';
import ThreeCanvas from './components/ThreeCanvas';
import ControlPanel from './components/ControlPanel';
import StatsPanel from './components/StatsPanel';
import {
  generateGaussianBlobs,
  generateConcentricSpheres,
  generateHelix,
  generateUniformNoise,
  initializeRandomCentroids,
  initializeKMeansPlusPlus,
  assignPointsToCentroids,
  updateCentroids
} from './utils/kmeans';

export default function App() {
  // Simulator configuration states
  const [k, setK] = useState(3);
  const [n, setN] = useState(300);
  const [datasetType, setDatasetType] = useState('gaussian');
  const [initMethod, setInitMethod] = useState('kmeans++');
  
  // Simulation execution states
  const [points, setPoints] = useState([]);
  const [centroids, setCentroids] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [wcssHistory, setWcssHistory] = useState([]);
  
  // Controller states
  const [stepType, setStepType] = useState('init'); // 'init' | 'assign' | 'update'
  const [iteration, setIteration] = useState(0);
  const [isConverged, setIsConverged] = useState(false);
  const [showLines, setShowLines] = useState(false);
  
  // Playback states
  const [speed, setSpeed] = useState(600); // interval in ms
  const [isPlaying, setIsPlaying] = useState(false);

  // Generate a fresh set of points and initialize centroids
  const handleRegenerate = useCallback(() => {
    setIsPlaying(false);
    
    // 1. Generate points based on dataset distribution type
    let newPoints = [];
    switch (datasetType) {
      case 'gaussian':
        newPoints = generateGaussianBlobs(n, Math.min(k, 4)); // standard blob groups
        break;
      case 'spheres':
        newPoints = generateConcentricSpheres(n, Math.min(k, 3)); // nested spherical shells
        break;
      case 'helix':
        newPoints = generateHelix(n, Math.min(k, 3)); // helix ribbons
        break;
      case 'noise':
        newPoints = generateUniformNoise(n); // uniform random distribution
        break;
      default:
        newPoints = generateGaussianBlobs(n, k);
    }
    
    // 2. Initialize centroids based on chosen strategy
    let newCentroids = [];
    if (initMethod === 'kmeans++') {
      newCentroids = initializeKMeansPlusPlus(newPoints, k);
    } else {
      newCentroids = initializeRandomCentroids(newPoints, k);
    }

    setPoints(newPoints);
    setCentroids(newCentroids);
    
    // 3. Reset clustering assignments and metrics
    setAssignments(new Array(newPoints.length).fill(-1));
    setWcssHistory([]);
    setIteration(0);
    setIsConverged(false);
    setStepType('init');
  }, [k, n, datasetType, initMethod]);

  // Keep same points, but re-place/re-initialize centroids to see how they converge differently
  const handleReset = useCallback(() => {
    setIsPlaying(false);
    
    let newCentroids = [];
    if (initMethod === 'kmeans++') {
      newCentroids = initializeKMeansPlusPlus(points, k);
    } else {
      newCentroids = initializeRandomCentroids(points, k);
    }

    setCentroids(newCentroids);
    setAssignments(new Array(points.length).fill(-1));
    setWcssHistory([]);
    setIteration(0);
    setIsConverged(false);
    setStepType('init');
  }, [points, k, initMethod]);

  // Trigger regeneration on initialization or when configuration parameters change
  useEffect(() => {
    handleRegenerate();
  }, [handleRegenerate]);

  // Execute a single step of the K-Means cycle
  const handleStep = useCallback(() => {
    if (isConverged || points.length === 0 || centroids.length === 0) return;

    if (stepType === 'init' || stepType === 'update') {
      // --------------------
      // PHASE 1: ASSIGNMENT
      // --------------------
      const { assignments: newAssignments, wcss } = assignPointsToCentroids(points, centroids);
      setAssignments(newAssignments);
      setWcssHistory(prev => [...prev, wcss]);
      setStepType('assign');
    } else if (stepType === 'assign') {
      // --------------------
      // PHASE 2: UPDATE
      // --------------------
      const { centroids: newCentroids, converged } = updateCentroids(
        points,
        assignments,
        centroids,
        k
      );

      setCentroids(newCentroids);
      
      if (converged) {
        setIsConverged(true);
        setIsPlaying(false);
      } else {
        setStepType('update');
        setIteration(prev => prev + 1);
      }
    }
  }, [stepType, points, centroids, assignments, k, isConverged]);

  // Auto-run Timer Effect
  useEffect(() => {
    let timerId = null;

    if (isPlaying && !isConverged) {
      timerId = setInterval(() => {
        handleStep();
      }, speed);
    } else if (isConverged) {
      setIsPlaying(false);
    }

    return () => {
      if (timerId) clearInterval(timerId);
    };
  }, [isPlaying, isConverged, speed, handleStep]);

  return (
    <div className="app-container">
      {/* 3D Visualizer WebGL Canvas */}
      <ThreeCanvas
        points={points}
        centroids={centroids}
        assignments={assignments}
        showLines={showLines}
        isAnimating={isPlaying}
      />

      {/* Settings control panel (left side) */}
      <ControlPanel
        k={k}
        setK={setK}
        n={n}
        setN={setN}
        datasetType={datasetType}
        setDatasetType={setDatasetType}
        initMethod={initMethod}
        setInitMethod={setInitMethod}
        showLines={showLines}
        setShowLines={setShowLines}
        speed={speed}
        setSpeed={setSpeed}
        isPlaying={isPlaying}
        setIsPlaying={setIsPlaying}
        onStep={handleStep}
        onReset={handleReset}
        onRegenerate={handleRegenerate}
        stepType={stepType}
        iteration={iteration}
        isConverged={isConverged}
      />

      {/* Quantitative stats board (right side) */}
      <StatsPanel
        wcssHistory={wcssHistory}
        centroids={centroids}
        assignments={assignments}
        points={points}
      />

      {/* GitHub Repository Floating Footer (Bottom Center) */}
      <footer className="footer-github">
        <span>K-Means 3D Simulator</span>
        <span className="footer-divider">•</span>
        <a 
          href="https://github.com/gabykap29/k-means.git" 
          target="_blank" 
          rel="noopener noreferrer"
        >
          GitHub Repository
        </a>
      </footer>

      <style>{`
        .app-container {
          position: relative;
          width: 100vw;
          height: 100vh;
          overflow: hidden;
          background: radial-gradient(circle at center, #0f172a 0%, #020617 100%);
        }

        .footer-github {
          position: absolute;
          bottom: 20px;
          left: 50%;
          transform: translateX(-50%);
          z-index: 10;
          font-size: 0.8rem;
          color: var(--text-secondary);
          background: rgba(18, 24, 41, 0.65);
          backdrop-filter: blur(8px);
          -webkit-backdrop-filter: blur(8px);
          padding: 6px 16px;
          border-radius: 20px;
          border: 1px solid var(--border-color);
          display: flex;
          align-items: center;
          gap: 8px;
          box-shadow: 0 4px 20px 0 rgba(0, 0, 0, 0.3);
        }

        .footer-divider {
          color: var(--text-muted);
        }

        .footer-github a {
          color: var(--accent-cyan);
          text-decoration: none;
          font-weight: 500;
          transition: all 0.2s ease;
        }

        .footer-github a:hover {
          color: #ffffff;
          text-shadow: 0 0 8px var(--accent-cyan);
        }
      `}</style>
    </div>
  );
}
