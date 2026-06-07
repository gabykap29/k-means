import React, { useRef, useEffect } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

// HSL Cluster Colors translated to Hex values for Three.js
const CLUSTER_COLORS = [
  new THREE.Color(0x00f2fe), // Cyan
  new THREE.Color(0xf355ff), // Magenta
  new THREE.Color(0x39ff14), // Neon Green
  new THREE.Color(0xff6b00), // Bright Orange
  new THREE.Color(0x4d7cff), // Electric Blue
  new THREE.Color(0xffd700), // Yellow
  new THREE.Color(0xff2e63), // Crimson Red
  new THREE.Color(0x00adb5), // Teal
];

// Pure white for maximum visibility on dark backgrounds (unassigned state)
const UNASSIGNED_COLOR = new THREE.Color(0xffffff); 

export default function ThreeCanvas({
  points,
  centroids,
  assignments,
  showLines,
  isAnimating
}) {
  const containerRef = useRef(null);
  const requestRef = useRef(null);
  
  // Refs to hold Three.js objects for manipulation
  const sceneRef = useRef(null);
  const cameraRef = useRef(null);
  const rendererRef = useRef(null);
  const controlsRef = useRef(null);
  
  // Refs for scene meshes
  const pointMeshesRef = useRef([]);
  const centroidMeshesRef = useRef([]);
  const centroidWireframesRef = useRef([]);
  const centroidPathsRef = useRef([]); 
  const voronoiLinesRef = useRef(null);

  // Keep track of centroid target positions for smooth interpolation (lerping)
  const centroidTargetsRef = useRef([]);

  // Store history of centroid positions
  const centroidHistoryRef = useRef({});

  // Reset centroid history when centroids are initialized or reset
  useEffect(() => {
    centroidHistoryRef.current = {};
    if (centroids) {
      centroids.forEach(c => {
        centroidHistoryRef.current[c.id] = [{ x: c.x, y: c.y, z: c.z }];
      });
    }
  }, [centroids?.length, points]);

  // Update history paths when centroids move
  useEffect(() => {
    if (!centroids) return;
    
    centroids.forEach(c => {
      const history = centroidHistoryRef.current[c.id] || [];
      const lastPos = history[history.length - 1];
      
      if (!lastPos || Math.abs(lastPos.x - c.x) > 0.01 || Math.abs(lastPos.y - c.y) > 0.01 || Math.abs(lastPos.z - c.z) > 0.01) {
        const newHistory = [...history, { x: c.x, y: c.y, z: c.z }].slice(-15);
        centroidHistoryRef.current[c.id] = newHistory;
      }
    });
  }, [centroids]);

  // Handle initialization of the 3D Scene
  useEffect(() => {
    if (!containerRef.current) return;

    // 1. Scene setup
    const scene = new THREE.Scene();
    scene.background = null; 
    sceneRef.current = scene;

    // 2. Camera setup - initial 0.1 ratio, will be updated by ResizeObserver
    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
    camera.position.set(15, 12, 20);
    cameraRef.current = camera;

    // 3. Renderer setup
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    containerRef.current.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // 4. Controls setup
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.maxDistance = 50;
    controls.minDistance = 5;
    controlsRef.current = controls;

    // 5. Lights
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
    scene.add(ambientLight);

    const dirLight1 = new THREE.DirectionalLight(0xffffff, 0.9);
    dirLight1.position.set(10, 20, 15);
    scene.add(dirLight1);

    const dirLight2 = new THREE.DirectionalLight(0x00f2fe, 0.4);
    dirLight2.position.set(-10, -20, -15);
    scene.add(dirLight2);

    // 6. Grid and Box Helper
    const gridHelper = new THREE.GridHelper(20, 20, 0x00f2fe, 0x334155);
    gridHelper.position.y = -10;
    gridHelper.material.opacity = 0.2;
    gridHelper.material.transparent = true;
    scene.add(gridHelper);

    const boxGeometry = new THREE.BoxGeometry(20, 20, 20);
    const boxEdges = new THREE.EdgesGeometry(boxGeometry);
    const boxMaterial = new THREE.LineBasicMaterial({
      color: 0x334155,
      transparent: true,
      opacity: 0.4
    });
    const boundingBox = new THREE.LineSegments(boxEdges, boxMaterial);
    scene.add(boundingBox);

    // Clean up on unmount
    return () => {
      if (rendererRef.current && containerRef.current) {
        // eslint-disable-next-line react-hooks/exhaustive-deps
        containerRef.current.removeChild(renderer.domElement);
      }
      renderer.dispose();
      cancelAnimationFrame(requestRef.current);
    };
  }, []);

  // Handle Container Element Resizing with ResizeObserver
  useEffect(() => {
    if (!containerRef.current || !cameraRef.current || !rendererRef.current) return;

    const resizeObserver = new ResizeObserver((entries) => {
      for (let entry of entries) {
        const { width, height } = entry.contentRect;
        if (width === 0 || height === 0) continue;

        cameraRef.current.aspect = width / height;
        cameraRef.current.updateProjectionMatrix();

        rendererRef.current.setSize(width, height);
      }
    });

    resizeObserver.observe(containerRef.current);
    return () => resizeObserver.disconnect();
  }, []);

  // Re-create Data Points meshes when points list changes
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene || !points) return;

    // Clear old points
    pointMeshesRef.current.forEach(mesh => {
      if (mesh) {
        scene.remove(mesh);
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
    });
    pointMeshesRef.current = [];

    // Create point geometry (increased radius to 0.16 for better visibility)
    const sphereGeometry = new THREE.SphereGeometry(0.16, 8, 8);

    points.forEach(p => {
      const clusterIdx = assignments ? assignments[p.id] : -1;
      const color = (clusterIdx !== undefined && clusterIdx !== -1)
        ? CLUSTER_COLORS[clusterIdx % CLUSTER_COLORS.length]
        : UNASSIGNED_COLOR;

      const material = new THREE.MeshPhongMaterial({
        color: color,
        emissive: color,
        emissiveIntensity: 0.25, // Slightly higher glow emissive intensity
        shininess: 30
      });

      const mesh = new THREE.Mesh(sphereGeometry, material);
      mesh.position.set(p.x, p.y, p.z);
      scene.add(mesh);
      pointMeshesRef.current[p.id] = mesh;
    });
  }, [points]);

  // Update Data Point colors when assignments change
  useEffect(() => {
    if (!points || !assignments) return;

    points.forEach(p => {
      const mesh = pointMeshesRef.current[p.id];
      if (mesh) {
        const clusterIdx = assignments[p.id];
        const color = (clusterIdx !== undefined && clusterIdx !== -1)
          ? CLUSTER_COLORS[clusterIdx % CLUSTER_COLORS.length]
          : UNASSIGNED_COLOR;
        
        mesh.material.color.copy(color);
        mesh.material.emissive.copy(color);
      }
    });
  }, [assignments, points]);

  // Re-create/Update Centroid meshes when centroids list changes
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene || !centroids) return;

    // Set new target positions
    centroidTargetsRef.current = centroids.map(c => new THREE.Vector3(c.x, c.y, c.z));

    // If counts differ, recreate meshes
    if (centroidMeshesRef.current.length !== centroids.length) {
      centroidMeshesRef.current.forEach(mesh => {
        if (mesh) scene.remove(mesh);
      });
      centroidWireframesRef.current.forEach(mesh => {
        if (mesh) scene.remove(mesh);
      });
      
      centroidMeshesRef.current = [];
      centroidWireframesRef.current = [];

      const octaGeometry = new THREE.OctahedronGeometry(0.4); // slightly larger core
      const wireGeometry = new THREE.IcosahedronGeometry(0.65, 1); // slightly larger wireframe

      centroids.forEach((c, idx) => {
        const color = CLUSTER_COLORS[idx % CLUSTER_COLORS.length];

        const coreMat = new THREE.MeshPhongMaterial({
          color: color,
          emissive: color,
          emissiveIntensity: 0.8,
          shininess: 100,
          flatShading: true
        });
        const coreMesh = new THREE.Mesh(octaGeometry, coreMat);
        coreMesh.position.set(c.x, c.y, c.z);
        scene.add(coreMesh);
        centroidMeshesRef.current[c.id] = coreMesh;

        const wireMat = new THREE.MeshBasicMaterial({
          color: color,
          wireframe: true,
          transparent: true,
          opacity: 0.3
        });
        const wireMesh = new THREE.Mesh(wireGeometry, wireMat);
        wireMesh.position.set(c.x, c.y, c.z);
        scene.add(wireMesh);
        centroidWireframesRef.current[c.id] = wireMesh;
      });
    } else {
      centroids.forEach((c, idx) => {
        const core = centroidMeshesRef.current[c.id];
        const wire = centroidWireframesRef.current[c.id];
        const color = CLUSTER_COLORS[idx % CLUSTER_COLORS.length];
        if (core && wire) {
          core.material.color.copy(color);
          core.material.emissive.copy(color);
          wire.material.color.copy(color);
        }
      });
    }
  }, [centroids]);

  // Update Voronoi connecting lines (from points to centroids)
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;

    if (voronoiLinesRef.current) {
      scene.remove(voronoiLinesRef.current);
      voronoiLinesRef.current.geometry.dispose();
      voronoiLinesRef.current.material.dispose();
      voronoiLinesRef.current = null;
    }

    if (!showLines || !points || !centroids || !assignments) return;

    const linePositions = [];
    const lineColors = [];

    points.forEach(p => {
      const clusterIdx = assignments[p.id];
      if (clusterIdx !== undefined && clusterIdx !== -1 && clusterIdx < centroids.length) {
        const centroid = centroids[clusterIdx];
        
        linePositions.push(p.x, p.y, p.z);
        linePositions.push(centroid.x, centroid.y, centroid.z);

        const col = CLUSTER_COLORS[clusterIdx % CLUSTER_COLORS.length];
        lineColors.push(col.r, col.g, col.b);
        lineColors.push(col.r, col.g, col.b);
      }
    });

    if (linePositions.length > 0) {
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(linePositions, 3));
      geometry.setAttribute('color', new THREE.Float32BufferAttribute(lineColors, 3));

      const material = new THREE.LineBasicMaterial({
        vertexColors: true,
        transparent: true,
        opacity: 0.12,
        blending: THREE.AdditiveBlending
      });

      const lineSegments = new THREE.LineSegments(geometry, material);
      scene.add(lineSegments);
      voronoiLinesRef.current = lineSegments;
    }
  }, [showLines, points, centroids, assignments]);

  // Re-create Historical Path lines for centroids
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;

    centroidPathsRef.current.forEach(line => scene.remove(line));
    centroidPathsRef.current = [];

    if (!centroids) return;

    centroids.forEach(c => {
      const history = centroidHistoryRef.current[c.id] || [];
      if (history.length < 2) return;

      const pathPositions = [];
      history.forEach(pos => {
        pathPositions.push(pos.x, pos.y, pos.z);
      });

      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(pathPositions, 3));

      const col = CLUSTER_COLORS[c.id % CLUSTER_COLORS.length];
      const material = new THREE.LineBasicMaterial({
        color: col,
        transparent: true,
        opacity: 0.4,
        linewidth: 1.5
      });

      const line = new THREE.Line(geometry, material);
      scene.add(line);
      centroidPathsRef.current.push(line);
    });
  }, [centroids, isAnimating]);

  // Rendering and Animation Loop
  useEffect(() => {
    const animate = () => {
      requestRef.current = requestAnimationFrame(animate);

      if (controlsRef.current) {
        controlsRef.current.update();
      }

      if (centroids && centroidMeshesRef.current.length > 0) {
        centroids.forEach((c) => {
          const coreMesh = centroidMeshesRef.current[c.id];
          const wireMesh = centroidWireframesRef.current[c.id];
          const targetPos = centroidTargetsRef.current.find((_, i) => centroids[i].id === c.id);

          if (coreMesh && targetPos) {
            coreMesh.position.lerp(targetPos, 0.08);
            
            if (wireMesh) {
              wireMesh.position.copy(coreMesh.position);
              wireMesh.rotation.x += 0.005;
              wireMesh.rotation.y += 0.01;
            }
          }
        });
      }

      if (rendererRef.current && sceneRef.current && cameraRef.current) {
        rendererRef.current.render(sceneRef.current, cameraRef.current);
      }
    };

    animate();

    return () => {
      cancelAnimationFrame(requestRef.current);
    };
  }, [centroids]);

  return (
    <div
      ref={containerRef}
      style={{
        width: '100%',
        height: '100%',
        position: 'absolute',
        top: 0,
        left: 0,
        zIndex: 1,
      }}
    />
  );
}
