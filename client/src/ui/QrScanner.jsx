import React, { useEffect, useRef, useState } from 'react';
import './QrScanner.css';

export function QrScanner({ onScan, onClose }) {
  const videoRef=useRef(null), controlsRef=useRef(null), scannedRef=useRef(false), aliveRef=useRef(true);
  const [starting,setStarting]=useState(false),[cameraReady,setCameraReady]=useState(false),[error,setError]=useState('');
  useEffect(()=>()=>{aliveRef.current=false;controlsRef.current?.stop();controlsRef.current=null;},[]);
  async function startCamera(){
    setError('');setStarting(true);scannedRef.current=false;aliveRef.current=true;
    if(!window.isSecureContext||!navigator.mediaDevices?.getUserMedia){setStarting(false);setError('Camera access needs HTTPS or localhost. Open NexusWork using its secure address and try again.');return;}
    try{
      const {BrowserQRCodeReader}=await import('@zxing/browser');
      const reader=new BrowserQRCodeReader();
      const controls=await reader.decodeFromConstraints({video:{facingMode:{ideal:'environment'}},audio:false},videoRef.current,(result,_decodeError)=>{
        if(!result||scannedRef.current||!aliveRef.current)return;
        try{
          const url=new URL(result.getText()),token=url.searchParams.get('attendance'),direction=url.searchParams.get('direction');
          if(url.origin!==window.location.origin||!token||!['check_in','check_out'].includes(direction)){setError('That QR is not the current NexusWork attendance code.');return;}
          scannedRef.current=true;controlsRef.current?.stop();onScan({token,direction});
        }catch{setError('The QR could not be read. Keep the camera open and try again.');}
      });
      if(!aliveRef.current||scannedRef.current){controls.stop();return;}
      controlsRef.current=controls;setStarting(false);setCameraReady(true);
    }catch(e){
      setStarting(false);const reasons={NotAllowedError:'Camera permission is blocked. Enable Camera for this site in the browser address-bar settings, then tap Start camera again.',NotFoundError:'No camera was found on this phone.',NotReadableError:'Another app is using the camera. Close that app, then try again.',OverconstrainedError:'The selected camera is unavailable. Check the phone camera and try again.',SecurityError:'Camera access requires HTTPS or localhost.'};
      setError(reasons[e?.name]||`Camera did not start (${e?.name||'unknown error'}). Close other camera apps, check site permission, and retry.`);
    }
  }
  return <div className="scanner-backdrop" role="presentation" onClick={onClose}><section className="scanner-dialog" role="dialog" aria-modal="true" aria-labelledby="scanner-title" onClick={e=>e.stopPropagation()}>
    <button className="scanner-close" onClick={onClose} aria-label="Close camera">×</button><h2 id="scanner-title">Scan attendance QR</h2><p>Tap Start camera, then point the phone at the current register code.</p>
    <div className="scanner-video-wrap"><video ref={videoRef} muted playsInline autoPlay/><span className="scanner-frame"/>{!cameraReady&&!error&&<span className="scanner-camera-status">{starting?'Requesting camera…':'Camera is off'}</span>}</div>
    {error&&<p className="scanner-error" role="alert">{error}</p>}
    {!cameraReady?<button className="button primary" onClick={startCamera} disabled={starting}>{starting?'Starting camera…':'Start camera'}</button>:<button className="button secondary" onClick={()=>{aliveRef.current=false;controlsRef.current?.stop();controlsRef.current=null;setCameraReady(false);setError('');}}>Restart camera</button>}
    <button className="button secondary" onClick={onClose}>Close</button>
  </section></div>;
}
