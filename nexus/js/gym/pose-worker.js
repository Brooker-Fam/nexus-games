const VISION_ROOT = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.32';
// The full model tracks limbs far more reliably than lite (fewer lost wrists
// and ankles, better at a distance); lite is the fallback if it cannot load.
const MODEL_ROOT = 'https://storage.googleapis.com/mediapipe-models/pose_landmarker';
const MODELS = [
  `${MODEL_ROOT}/pose_landmarker_full/float16/1/pose_landmarker_full.task`,
  `${MODEL_ROOT}/pose_landmarker_lite/float16/1/pose_landmarker_lite.task`,
];

let landmarker;

async function initialize() {
  const { FilesetResolver, PoseLandmarker } = await import(`${VISION_ROOT}/vision_bundle.mjs`);
  const vision = await FilesetResolver.forVisionTasks(`${VISION_ROOT}/wasm`);
  const options = {
    runningMode: 'VIDEO',
    numPoses: 1,
    minPoseDetectionConfidence: 0.5,
    minPosePresenceConfidence: 0.5,
    minTrackingConfidence: 0.5,
    outputSegmentationMasks: false,
  };
  let lastError;
  for (const modelAssetPath of MODELS) {
    for (const delegate of ['GPU', 'CPU']) {
      try {
        landmarker = await PoseLandmarker.createFromOptions(vision, {
          ...options,
          canvas: new OffscreenCanvas(1, 1),
          baseOptions: { modelAssetPath, delegate },
        });
        self.postMessage({ type: 'ready' });
        return;
      } catch (error) {
        lastError = error;
      }
    }
  }
  throw lastError;
}

self.onmessage = async ({ data }) => {
  try {
    if (data.type === 'initialize') await initialize();
    if (data.type === 'frame') {
      try {
        const result = landmarker.detectForVideo(data.bitmap, data.timestamp);
        self.postMessage({
          type: 'pose',
          frameId: data.frameId,
          timestamp: data.timestamp,
          landmarks: result.landmarks[0] || [],
        });
      } finally {
        data.bitmap.close();
      }
    }
  } catch (error) {
    self.postMessage({ type: 'error', message: error?.message || 'Body tracking could not start.' });
  }
};

//# sourceMappingURL=pose-worker.js.map
