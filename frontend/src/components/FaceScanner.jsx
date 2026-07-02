import React, { useRef, useState, useEffect, useCallback } from 'react';
import * as faceapi from 'face-api.js';

const FaceScanner = ({ onFaceScanned, buttonText, scanningText }) => {
  const videoRef = useRef(null);
  const [isModelsLoaded, setIsModelsLoaded] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [statusText, setStatusText] = useState('Loading AI Models...');
  const streamRef = useRef(null);

  useEffect(() => {
    const loadModels = async () => {
      try {
        setStatusText('Loading AI Models, please wait...');
        const MODEL_URL = `${window.location.origin}/models`;
        await Promise.all([
          faceapi.nets.ssdMobilenetv1.loadFromUri(MODEL_URL),
          faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
          faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL),
        ]);
        setIsModelsLoaded(true);
        setStatusText('Models loaded. Click the button to start.');
      } catch (err) {
        console.error('Error loading face-api models:', err);
        setStatusText('❌ Failed to load AI models. Refresh the page.');
      }
    };
    loadModels();
    return () => stopCamera();
  }, []);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    setIsScanning(false);
  };

  const startCamera = async () => {
    if (!isModelsLoaded) return;
    setIsScanning(true);
    setStatusText('Starting camera...');
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } });
      streamRef.current = mediaStream;
      // Wait for the video element to be rendered
      await new Promise(res => setTimeout(res, 300));
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
        await videoRef.current.play();
        setStatusText('Camera started. Detecting face in 2 seconds...');
        setTimeout(() => captureDescriptor(), 2000);
      }
    } catch (err) {
      console.error('Error accessing camera:', err);
      setStatusText('❌ Could not access camera. Please allow camera permissions.');
      setIsScanning(false);
    }
  };

  const captureDescriptor = async () => {
    if (!videoRef.current) {
      setStatusText('❌ Video not ready. Please try again.');
      setIsScanning(false);
      return;
    }
    setStatusText('🔍 Analyzing face...');
    try {
      const detection = await faceapi
        .detectSingleFace(videoRef.current)
        .withFaceLandmarks()
        .withFaceDescriptor();

      if (detection) {
        const descriptor = Array.from(detection.descriptor);
        setStatusText('✅ Face detected! Processing...');
        stopCamera();
        onFaceScanned(descriptor);
      } else {
        setStatusText('❌ No face detected. Try again in better lighting.');
        stopCamera();
      }
    } catch (err) {
      console.error('Face capture error:', err);
      setStatusText('❌ Error capturing face. Please try again.');
      stopCamera();
    }
  };

  return (
    <div className="face-scanner-wrapper text-center">
      <div className="status-text mb-3 p-2 rounded" style={{ background: '#f0f4ff', color: '#4f46e5', fontWeight: 600 }}>
        {statusText}
      </div>

      {isScanning && (
        <div className="video-box mb-3 position-relative">
          <video
            ref={videoRef}
            muted
            playsInline
            style={{ width: '100%', maxWidth: 380, borderRadius: 12, border: '3px solid #4f46e5' }}
          />
          <div className="scanning-overlay">
            <div className="scanning-line"></div>
          </div>
        </div>
      )}

      {!isScanning && (
        <button
          className="btn btn-primary-custom px-4 py-2"
          onClick={startCamera}
          disabled={!isModelsLoaded}
        >
          {!isModelsLoaded ? '⏳ Loading Models...' : (buttonText || '📷 Start Camera')}
        </button>
      )}

      {isScanning && (
        <button className="btn btn-danger px-4 py-2 ms-2" onClick={stopCamera}>
          ✋ Cancel
        </button>
      )}
    </div>
  );
};

export default FaceScanner;
