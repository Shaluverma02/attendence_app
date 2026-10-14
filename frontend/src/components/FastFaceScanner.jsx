import { useEffect, useRef, useState } from 'react';
import * as faceapi from 'face-api.js';
import { createBlinkDetector } from './blinkDetection';

let modelsPromise;
const loadModels = () => {
  if (!modelsPromise) modelsPromise = Promise.all([
    faceapi.nets.tinyFaceDetector.loadFromUri('/models'),
    faceapi.nets.faceLandmark68Net.loadFromUri('/models'),
    faceapi.nets.faceRecognitionNet.loadFromUri('/models'),
  ]).catch(error => { modelsPromise = null; throw error; });
  return modelsPromise;
};
const distance = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
const ear = points => (distance(points[1],points[5])+distance(points[2],points[4])) / (2*distance(points[0],points[3]));

export default function FastFaceScanner({ onFaceScanned, buttonText, scanningText, checkLiveness = true }) {
  const video = useRef(null);
  const stream = useRef(null);
  const run = useRef(0);
  const mounted = useRef(false);
  const timer = useRef(null);
  const [ready,setReady] = useState(false);
  const [modelError,setModelError] = useState(false);
  const [scanning,setScanning] = useState(false);
  const [status,setStatus] = useState('Loading face models…');
  const stop = () => {
    run.current++;
    clearTimeout(timer.current);
    stream.current?.getTracks().forEach(track=>track.stop()); stream.current=null;
    if (mounted.current) setScanning(false);
  };
  const initialize = async () => {
    setModelError(false); setStatus('Loading face models…');
    try { await loadModels(); if(mounted.current) { setReady(true);setStatus('Ready. Start your camera to continue.'); } }
    catch { if(mounted.current) {setModelError(true);setStatus('Could not load face models. Please retry.');} }
  };
  useEffect(()=>{
    mounted.current=true; initialize();
    return ()=>{mounted.current=false;stop();};
  },[]);
  const start = async () => {
    if(!ready || scanning) return;
    const session = ++run.current;
    const active = () => mounted.current && run.current === session;
    setScanning(true);setStatus('Starting camera…');
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('Camera access requires HTTPS or localhost and a supported browser.');
      const media = await navigator.mediaDevices.getUserMedia({audio:false,video:{width:{ideal:640},height:{ideal:480},frameRate:{ideal:30},facingMode:'user'}});
      if(!active()) {media.getTracks().forEach(track=>track.stop());return;}
      stream.current=media;
      if(!video.current) throw new Error('Camera view unavailable');
      video.current.srcObject=media;await video.current.play();
      if(!active()) return;
      const frame = document.createElement('canvas');
      frame.width=video.current.videoWidth || 640;frame.height=video.current.videoHeight || 480;
      const context=frame.getContext('2d');
      const deadline=performance.now()+35000;
      timer.current=setTimeout(()=>{if(active()){setStatus('Scan timed out. Try again with better lighting.');stop();}},35000);
      const blink = createBlinkDetector();let verified=!checkLiveness;
      const fastOptions=new faceapi.TinyFaceDetectorOptions({inputSize:224,scoreThreshold:0.5});
      const largerOptions=new faceapi.TinyFaceDetectorOptions({inputSize:320,scoreThreshold:0.5});
      let misses=0;
      setStatus(checkLiveness?'Look at the camera and blink naturally.':scanningText || 'Looking for your face…');
      while(active() && performance.now()<deadline) {
        if(video.current.readyState<2) {await new Promise(resolve=>setTimeout(resolve,50));continue;}
        // Freeze one frame so landmarks and recognition use the same image.
        context.drawImage(video.current,0,0,frame.width,frame.height);
        const task=faceapi.detectSingleFace(frame,misses>=5?largerOptions:fastOptions).withFaceLandmarks();
        const detected=await task;
        if(!active()) return;
        if(!detected) {misses++;blink.reset();setStatus('Move your face into the frame and keep the lighting clear.');}
        else {
          misses=0;
          if(!verified) {
            const value=(ear(detected.landmarks.getLeftEye())+ear(detected.landmarks.getRightEye()))/2;
            verified = blink.update(value, performance.now());
            setStatus(verified?'Blink verified. Capturing face…':blink.calibrated?'Close your eyes for a moment, then open them.':'Keep your eyes open and look at the camera…');
          }
          if(verified) {
            // Descriptor calculation runs only once, after the blink check.
            const result=await new faceapi.ComputeSingleFaceDescriptorTask(Promise.resolve(detected), frame);
            if(!active()) return;
            if(result) {
              const descriptor=Array.from(result.descriptor);
              setStatus('Face captured. Processing…');stop();
              await onFaceScanned(descriptor,{livenessVerified:checkLiveness});return;
            }
          }
        }
        // Await each scan; never overlap inference calls.
        await new Promise(resolve=>setTimeout(resolve,40));
      }
    } catch(error) {
      if(active()){setStatus(error.name==='NotAllowedError'?'Allow camera access in your browser, then retry.':error.name==='NotFoundError'?'No camera found. Connect a camera and retry.':error.message || 'Camera or scan failed. Please retry.');stop();}
    }
  };
  return <div className="face-scanner-wrapper text-center"><div role="status" aria-live="polite" className="status-text mb-3 p-3 rounded" style={{background:'#eef2ff',color:'#4f46e5',fontSize:13}}>{status}</div>
    <div className="video-box mb-3" style={{display:scanning?'block':'none'}}><video ref={video} muted playsInline style={{width:'100%',maxWidth:480,borderRadius:16,border:'2px solid #818cf8'}} /></div>
    {scanning?<button className="btn btn-outline-danger" onClick={()=>{stop();setStatus('Scan cancelled. Start again when you’re ready.');}}>Cancel scan</button>:modelError?<button className="btn-primary-custom" onClick={initialize}>Retry model loading</button>:<button className="btn-primary-custom" disabled={!ready} onClick={start}>{ready?buttonText || 'Start camera':'Loading models…'}</button>}
  </div>;
}
