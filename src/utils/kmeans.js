// Core K-Means math and 3D data generation utilities

// Generate 3D Gaussian Blobs
export function generateGaussianBlobs(numPoints, numClusters = 3) {
  const points = [];
  const pointsPerCluster = Math.ceil(numPoints / numClusters);
  
  // Define cluster centers
  const centers = [];
  for (let i = 0; i < numClusters; i++) {
    centers.push({
      x: (Math.random() - 0.5) * 12,
      y: (Math.random() - 0.5) * 12,
      z: (Math.random() - 0.5) * 12
    });
  }

  let id = 0;
  for (let c = 0; c < numClusters; c++) {
    const center = centers[c];
    const stdDev = 1.0 + Math.random() * 0.8; // Spread of the cluster
    
    const count = Math.min(pointsPerCluster, numPoints - points.length);
    for (let p = 0; p < count; p++) {
      // Box-Muller transform for normal distribution
      const u1 = Math.random() || 0.0001;
      const u2 = Math.random() || 0.0001;
      const u3 = Math.random() || 0.0001;
      const u4 = Math.random() || 0.0001;
      
      const randStdNormal1 = Math.sqrt(-2.0 * Math.log(u1)) * Math.cos(2.0 * Math.PI * u2);
      const randStdNormal2 = Math.sqrt(-2.0 * Math.log(u1)) * Math.sin(2.0 * Math.PI * u2);
      const randStdNormal3 = Math.sqrt(-2.0 * Math.log(u3)) * Math.cos(2.0 * Math.PI * u4);

      points.push({
        id: id++,
        x: center.x + randStdNormal1 * stdDev,
        y: center.y + randStdNormal2 * stdDev,
        z: center.z + randStdNormal3 * stdDev,
      });
    }
  }

  return points;
}

// Generate Concentric Spheres
export function generateConcentricSpheres(numPoints, numClusters = 2) {
  const points = [];
  let id = 0;
  
  // Distribute points among spheres
  const pointsPerSphere = Math.ceil(numPoints / numClusters);
  
  for (let c = 0; c < numClusters; c++) {
    // Radius of sphere
    const radius = (c + 1) * 3.5;
    const thickness = 0.5;
    
    const count = Math.min(pointsPerSphere, numPoints - points.length);
    for (let p = 0; p < count; p++) {
      // Uniform distribution on sphere
      const u = Math.random();
      const v = Math.random();
      const theta = u * 2.0 * Math.PI;
      const phi = Math.acos(2.0 * v - 1.0);
      
      const r = radius + (Math.random() - 0.5) * thickness;
      
      points.push({
        id: id++,
        x: r * Math.sin(phi) * Math.cos(theta),
        y: r * Math.sin(phi) * Math.sin(theta),
        z: r * Math.cos(phi),
      });
    }
  }
  return points;
}

// Generate Double Helix / Spiral
export function generateHelix(numPoints, numClusters = 2) {
  const points = [];
  let id = 0;
  const pointsPerHelix = Math.ceil(numPoints / numClusters);
  
  for (let c = 0; c < numClusters; c++) {
    // Angle offset for each spiral branch
    const angleOffset = (c * 2 * Math.PI) / numClusters;
    
    const count = Math.min(pointsPerHelix, numPoints - points.length);
    for (let p = 0; p < count; p++) {
      const t = (p / count) * 4 * Math.PI; // spiral loops
      const radius = 3.0 + t * 0.2; // widening spiral
      const height = (t - 2 * Math.PI) * 1.5; // vertical spread
      
      const noise = 0.3;
      
      points.push({
        id: id++,
        x: radius * Math.cos(t + angleOffset) + (Math.random() - 0.5) * noise,
        y: radius * Math.sin(t + angleOffset) + (Math.random() - 0.5) * noise,
        z: height + (Math.random() - 0.5) * noise,
      });
    }
  }
  return points;
}

// Generate Uniform Noise
export function generateUniformNoise(numPoints) {
  const points = [];
  for (let i = 0; i < numPoints; i++) {
    points.push({
      id: i,
      x: (Math.random() - 0.5) * 16,
      y: (Math.random() - 0.5) * 16,
      z: (Math.random() - 0.5) * 16,
    });
  }
  return points;
}

// Euclidean distance in 3D
export function getDistance3D(p1, p2) {
  const dx = p1.x - p2.x;
  const dy = p1.y - p2.y;
  const dz = p1.z - p2.z;
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

// Initialize Random Centroids (selected from data points to ensure active placement)
export function initializeRandomCentroids(points, k) {
  if (points.length === 0) return [];
  const centroids = [];
  const selectedIndices = new Set();
  
  // Try to pick k distinct points
  const limit = Math.min(k, points.length);
  while (centroids.length < limit) {
    const idx = Math.floor(Math.random() * points.length);
    if (!selectedIndices.has(idx)) {
      selectedIndices.add(idx);
      centroids.push({
        id: centroids.length,
        x: points[idx].x,
        y: points[idx].y,
        z: points[idx].z,
        prevX: points[idx].x,
        prevY: points[idx].y,
        prevZ: points[idx].z
      });
    }
  }
  return centroids;
}

// Initialize Centroids with K-Means++
export function initializeKMeansPlusPlus(points, k) {
  if (points.length === 0) return [];
  const centroids = [];
  
  // 1. Choose first centroid uniformly at random from data points
  const firstIdx = Math.floor(Math.random() * points.length);
  centroids.push({
    id: 0,
    x: points[firstIdx].x,
    y: points[firstIdx].y,
    z: points[firstIdx].z,
    prevX: points[firstIdx].x,
    prevY: points[firstIdx].y,
    prevZ: points[firstIdx].z
  });

  // 2. For each remaining centroid
  for (let c = 1; c < k; c++) {
    const distancesSq = [];
    let sumDistSq = 0;

    // For each point, calculate the squared distance to the nearest centroid already chosen
    for (let i = 0; i < points.length; i++) {
      const p = points[i];
      let minDist = Infinity;
      
      for (let j = 0; j < centroids.length; j++) {
        const dist = getDistance3D(p, centroids[j]);
        if (dist < minDist) {
          minDist = dist;
        }
      }
      
      const distSq = minDist * minDist;
      distancesSq.push(distSq);
      sumDistSq += distSq;
    }

    // Choose next centroid with probability proportional to D(x)^2
    let threshold = Math.random() * sumDistSq;
    let cumulativeSum = 0;
    let nextCentroidIdx = 0;

    for (let i = 0; i < points.length; i++) {
      cumulativeSum += distancesSq[i];
      if (cumulativeSum >= threshold) {
        nextCentroidIdx = i;
        break;
      }
    }

    centroids.push({
      id: c,
      x: points[nextCentroidIdx].x,
      y: points[nextCentroidIdx].y,
      z: points[nextCentroidIdx].z,
      prevX: points[nextCentroidIdx].x,
      prevY: points[nextCentroidIdx].y,
      prevZ: points[nextCentroidIdx].z
    });
  }

  return centroids;
}

// Assignment Step: Assign points to nearest centroid and return assignments & WCSS
export function assignPointsToCentroids(points, centroids) {
  const assignments = new Array(points.length).fill(-1);
  let wcss = 0;

  for (let i = 0; i < points.length; i++) {
    const p = points[i];
    let minDist = Infinity;
    let bestCentroidIdx = -1;

    for (let j = 0; j < centroids.length; j++) {
      const dist = getDistance3D(p, centroids[j]);
      if (dist < minDist) {
        minDist = dist;
        bestCentroidIdx = j;
      }
    }

    assignments[i] = bestCentroidIdx;
    wcss += minDist * minDist;
  }

  return { assignments, wcss };
}

// Update Step: Compute new centroid positions based on point assignments
// Returns { centroids: newCentroids, converged: boolean }
export function updateCentroids(points, assignments, centroids, k) {
  const sums = Array.from({ length: k }, () => ({ x: 0, y: 0, z: 0, count: 0 }));
  
  // Accumulate coordinate sums
  for (let i = 0; i < points.length; i++) {
    const clusterIdx = assignments[i];
    if (clusterIdx !== -1 && clusterIdx < k) {
      sums[clusterIdx].x += points[i].x;
      sums[clusterIdx].y += points[i].y;
      sums[clusterIdx].z += points[i].z;
      sums[clusterIdx].count++;
    }
  }

  let converged = true;
  const tolerance = 1e-5;
  
  const newCentroids = centroids.map((c, idx) => {
    const sum = sums[idx];
    let newX = c.x;
    let newY = c.y;
    let newZ = c.z;

    if (sum.count > 0) {
      newX = sum.x / sum.count;
      newY = sum.y / sum.count;
      newZ = sum.z / sum.count;
    } else {
      // If cluster is empty, reinitialize centroid to a random point from the dataset
      const randomPoint = points[Math.floor(Math.random() * points.length)];
      newX = randomPoint.x;
      newY = randomPoint.y;
      newZ = randomPoint.z;
    }

    // Check convergence
    const shift = Math.sqrt(
      Math.pow(newX - c.x, 2) +
      Math.pow(newY - c.y, 2) +
      Math.pow(newZ - c.z, 2)
    );
    if (shift > tolerance) {
      converged = false;
    }

    return {
      id: c.id,
      x: newX,
      y: newY,
      z: newZ,
      prevX: c.x,
      prevY: c.y,
      prevZ: c.z
    };
  });

  return { centroids: newCentroids, converged };
}
