import * as faceapi from 'face-api.js';

let modelsPromise;

export function loadFaceCaptureModels() {
  modelsPromise ??= Promise.all([
    faceapi.nets.tinyFaceDetector.loadFromUri('/models'),
    faceapi.nets.ssdMobilenetv1.loadFromUri('/models'),
    faceapi.nets.faceLandmark68Net.loadFromUri('/models'),
    faceapi.nets.faceRecognitionNet.loadFromUri('/models'),
  ]).catch(error => {
    modelsPromise = null;
    throw error;
  });
  return modelsPromise;
}

// Use the lightweight detector for blink tracking and SSD when acquisition fails.
export async function detectCaptureFace(frame, missedFrames = 0) {
  const options = missedFrames >= 3
    ? new faceapi.SsdMobilenetv1Options({ minConfidence: 0.5, maxResults: 1 })
    : new faceapi.TinyFaceDetectorOptions({ inputSize: 416, scoreThreshold: 0.5 });
  // Avoid the chained task wrappers: some wrap inference in resolve-only Promises.
  const detections = await faceapi.detectAllFaces(frame, options).run();
  const detection = detections.reduce((best, current) => !best || current.score > best.score ? current : best, null);
  if (!detection) return undefined;
  return new faceapi.DetectSingleFaceLandmarksTask(Promise.resolve({ detection }), frame, false).run();
}

export async function captureFaceDescriptor(frame, detected) {
  // The library's then() ignores the rejection callback. Await the real Promise
  // returned by run() so inference errors reach the scanner instead of hanging.
  const result = await new faceapi.ComputeSingleFaceDescriptorTask(Promise.resolve(detected), frame).run();
  if (!result) throw new Error('Face capture failed. Keep your face in the frame and retry.');
  const descriptor = Array.from(result.descriptor);
  if (descriptor.length !== 128 || !descriptor.every(Number.isFinite)) {
    throw new Error('Face capture was unclear. Please retry in good lighting.');
  }
  return descriptor;
}
