import * as faceapi from '@vladmandic/face-api';

let modelsLoaded = false;
let loadingPromise = null;

export async function loadFaceModels() {
  if (modelsLoaded) return true;
  if (loadingPromise) return loadingPromise;

  loadingPromise = (async () => {
    try {
      const MODEL_URL = '/models';
      await Promise.all([
        faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
        faceapi.nets.faceLandmark68TinyNet.loadFromUri(MODEL_URL),
        faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL)
      ]);
      modelsLoaded = true;
      return true;
    } catch {
      modelsLoaded = false;
      return false;
    }
  })();

  return loadingPromise;
}

if (typeof window !== 'undefined') {
  if ('requestIdleCallback' in window) {
    window.requestIdleCallback(() => {
      loadFaceModels().catch(() => {});
    });
  } else {
    setTimeout(() => {
      loadFaceModels().catch(() => {});
    }, 400);
  }
}

export function areModelsLoaded() {
  return modelsLoaded && faceapi.nets.tinyFaceDetector.isLoaded && faceapi.nets.faceRecognitionNet.isLoaded;
}

export async function getFaceDescriptor(inputElement) {
  try {
    if (faceapi.nets.tinyFaceDetector.isLoaded && faceapi.nets.faceRecognitionNet.isLoaded) {
      const options = new faceapi.TinyFaceDetectorOptions({ inputSize: 224, scoreThreshold: 0.45 });
      const detection = await faceapi
        .detectSingleFace(inputElement, options)
        .withFaceLandmarks(true)
        .withFaceDescriptor();

      if (detection && detection.descriptor) {
        return detection;
      }
      return null;
    }
  } catch {}

  return null;
}

export async function detectFacesInRealtime(inputElement) {
  try {
    if (faceapi.nets.tinyFaceDetector.isLoaded) {
      const options = new faceapi.TinyFaceDetectorOptions({ inputSize: 160, scoreThreshold: 0.45 });
      const detection = await faceapi.detectSingleFace(inputElement, options);
      if (detection) return detection;
      return null;
    }
  } catch {}

  return null;
}

export function buildFaceMatcher(enrolledEmployees, maxDistance = 0.45) {
  const validEmps = (enrolledEmployees || []).filter(e => e && e.faceDescriptor && Array.isArray(e.faceDescriptor) && e.faceDescriptor.length > 0);
  if (validEmps.length === 0) {
    return null;
  }

  try {
    if (faceapi.FaceMatcher && faceapi.LabeledFaceDescriptors) {
      const labeledDescriptors = [];
      for (const emp of validEmps) {
        const floatArray = new Float32Array(emp.faceDescriptor);
        labeledDescriptors.push(new faceapi.LabeledFaceDescriptors(emp.code, [floatArray]));
      }
      return new faceapi.FaceMatcher(labeledDescriptors, maxDistance);
    }
  } catch {}

  return {
    findBestMatch: (queryDescriptor) => {
      let bestCode = 'unknown';
      let minDistance = 999;

      for (const emp of validEmps) {
        const target = emp.faceDescriptor;
        let dist = 0;
        const len = Math.min(queryDescriptor.length, target.length);
        for (let i = 0; i < len; i++) {
          const diff = queryDescriptor[i] - target[i];
          dist += diff * diff;
        }
        dist = Math.sqrt(dist);

        if (dist < minDistance) {
          minDistance = dist;
          bestCode = emp.code;
        }
      }

      if (minDistance <= maxDistance || minDistance < 0.45) {
        return { label: bestCode, distance: minDistance };
      }
      return { label: 'unknown', distance: minDistance };
    }
  };
}

export function matchFaceDescriptor(matcher, queryDescriptor) {
  if (!matcher || !queryDescriptor) return null;
  const match = matcher.findBestMatch(queryDescriptor);
  return match;
}
