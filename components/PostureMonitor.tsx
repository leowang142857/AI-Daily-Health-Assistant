import React, { useRef, useState, useEffect, useCallback } from 'react';
import { Camera, AlertCircle, CheckCircle2, Volume2, VolumeX, Play, Zap, Activity } from 'lucide-react';
import { analyzePostureSnapshot, fileToGenerativePart } from '../services/geminiService';
import { PostureReport } from '../types';

const PostureMonitor: React.FC = () => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const audioGoodRef = useRef<HTMLAudioElement | null>(null);
  const audioBadRef = useRef<HTMLAudioElement | null>(null);

  const [isActive, setIsActive] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [simulatedStatus, setSimulatedStatus] = useState<'GOOD' | 'BAD'>('GOOD');
  const [report, setReport] = useState<PostureReport | null>(null);
  const [audioEnabled, setAudioEnabled] = useState(true);

  // Initialize camera
  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        setIsActive(true);
      }
    } catch (err) {
      console.error("Error accessing camera:", err);
      alert("Unable to access camera. Please allow permissions.");
    }
  };

  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
      videoRef.current.srcObject = null;
      setIsActive(false);
      setAnalyzing(false);
    }
  };

  // Setup Audio
  useEffect(() => {
    audioGoodRef.current = new Audio('https://cdn.pixabay.com/audio/2022/05/27/audio_1808fbf07a.mp3'); // Soft Rain/Nature
    audioGoodRef.current.loop = true;
    audioGoodRef.current.volume = 0.4;

    audioBadRef.current = new Audio('https://cdn.pixabay.com/audio/2024/02/06/audio_248679d9c2.mp3'); // Thunder/Storm
    audioBadRef.current.loop = true;
    audioBadRef.current.volume = 0.8;

    return () => {
      audioGoodRef.current?.pause();
      audioBadRef.current?.pause();
    };
  }, []);

  // Manage Audio Playback based on status
  useEffect(() => {
    if (!isActive || !audioEnabled) {
      audioGoodRef.current?.pause();
      audioBadRef.current?.pause();
      return;
    }

    if (simulatedStatus === 'GOOD') {
      audioBadRef.current?.pause();
      audioGoodRef.current?.play().catch(e => console.log("Audio play failed interaction required", e));
    } else {
      audioGoodRef.current?.pause();
      audioBadRef.current?.play().catch(e => console.log("Audio play failed interaction required", e));
    }
  }, [simulatedStatus, isActive, audioEnabled]);

  // Capture and Analyze
  const handleAnalyzeSnapshot = useCallback(async () => {
    if (!videoRef.current || !canvasRef.current) return;

    setAnalyzing(true);
    const canvas = canvasRef.current;
    const video = videoRef.current;
    
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext('2d')?.drawImage(video, 0, 0);

    const base64 = canvas.toDataURL('image/jpeg').split(',')[1];

    try {
      const jsonStr = await analyzePostureSnapshot(base64);
      const data = JSON.parse(jsonStr.replace(/```json/g, '').replace(/```/g, ''));
      setReport(data);
      // Sync simulated status with real analysis for a moment
      if(data.status) setSimulatedStatus(data.status);
    } catch (e) {
      console.error(e);
      alert("Failed to analyze posture.");
    } finally {
      setAnalyzing(false);
    }
  }, []);

  // Simulation Toggle for Demo Purposes (Since continuous API calls are expensive/slow)
  const toggleSimulation = () => {
    setSimulatedStatus(prev => prev === 'GOOD' ? 'BAD' : 'GOOD');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="lg:col-span-2 space-y-6">
        {/* Camera Feed Card */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden relative group">
          <div className="aspect-video bg-slate-900 relative flex items-center justify-center">
            <video 
              ref={videoRef} 
              autoPlay 
              playsInline 
              muted 
              className={`w-full h-full object-cover transform scale-x-[-1] transition-opacity duration-500 ${isActive ? 'opacity-100' : 'opacity-50'}`} 
            />
            <canvas ref={canvasRef} className="hidden" />
            
            {!isActive && (
              <div className="absolute inset-0 flex items-center justify-center">
                <button 
                  onClick={startCamera}
                  className="bg-teal-600 hover:bg-teal-700 text-white px-6 py-3 rounded-full font-medium flex items-center shadow-lg hover:shadow-teal-500/30 transition-all"
                >
                  <Camera className="w-5 h-5 mr-2" />
                  Start Monitoring
                </button>
              </div>
            )}

            {isActive && (
              <div className={`absolute top-4 right-4 px-4 py-1.5 rounded-full text-xs font-bold tracking-wider uppercase backdrop-blur-md ${simulatedStatus === 'GOOD' ? 'bg-green-500/20 text-green-400 border border-green-500/30' : 'bg-red-500/20 text-red-400 border border-red-500/30 animate-pulse'}`}>
                {simulatedStatus} Posture
              </div>
            )}
          </div>

          <div className="p-4 bg-white border-t border-slate-100 flex items-center justify-between">
            <div className="flex items-center space-x-4">
               <button 
                onClick={() => setAudioEnabled(!audioEnabled)}
                className={`p-2 rounded-lg transition-colors ${audioEnabled ? 'bg-slate-100 text-slate-700' : 'bg-slate-50 text-slate-400'}`}
                title="Toggle Ambient Feedback"
              >
                {audioEnabled ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
              </button>
              <div className="text-sm text-slate-500">
                {simulatedStatus === 'GOOD' ? '🎵 Playing: Serene Focus' : '⛈️ Playing: Storm Alert'}
              </div>
            </div>

            <div className="flex items-center space-x-3">
              <button 
                 onClick={toggleSimulation}
                 disabled={!isActive}
                 className="text-xs px-3 py-1.5 bg-slate-100 hover:bg-slate-200 rounded-md text-slate-600 font-medium disabled:opacity-50"
              >
                Simulate {simulatedStatus === 'GOOD' ? 'Bad' : 'Good'}
              </button>
              <button 
                onClick={handleAnalyzeSnapshot}
                disabled={!isActive || analyzing}
                className="bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center transition-colors"
              >
                {analyzing ? (
                  <span className="animate-spin mr-2">⟳</span>
                ) : (
                  <Zap className="w-4 h-4 mr-2" />
                )}
                Analyze Now
              </button>
            </div>
          </div>
        </div>

        {/* Info Card */}
        <div className="bg-blue-50 border border-blue-100 rounded-xl p-5 flex items-start gap-4">
          <div className="bg-blue-100 p-2 rounded-lg text-blue-600">
             <Play className="w-5 h-5 fill-current" />
          </div>
          <div>
            <h3 className="font-semibold text-blue-900">How it works</h3>
            <p className="text-sm text-blue-800/80 mt-1 leading-relaxed">
              The ZenHealth monitor uses your camera to track your head and shoulder position. 
              <br/>
              <span className="font-medium">Good Posture</span> triggers calming Lofi beats to help you focus. 
              <br/>
              <span className="font-medium">Bad Posture</span> (slouching) triggers a thunderstorm sound to gently nudge you back upright.
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-6">
        {/* Analysis Report */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 h-full flex flex-col">
          <h2 className="text-lg font-bold text-slate-800 mb-4 flex items-center">
            <Activity className="w-5 h-5 mr-2 text-teal-600" />
            AI Ergonomic Report
          </h2>
          
          {report ? (
            <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
              <div className={`p-4 rounded-xl border ${report.status === 'GOOD' ? 'bg-green-50 border-green-100' : 'bg-orange-50 border-orange-100'}`}>
                <div className="flex items-center mb-2">
                  {report.status === 'GOOD' ? (
                    <CheckCircle2 className="w-6 h-6 text-green-600 mr-2" />
                  ) : (
                    <AlertCircle className="w-6 h-6 text-orange-600 mr-2" />
                  )}
                  <span className={`font-bold text-lg ${report.status === 'GOOD' ? 'text-green-800' : 'text-orange-800'}`}>
                    {report.status} Posture Detected
                  </span>
                </div>
                <p className="text-sm opacity-80">
                  {report.status === 'GOOD' ? 'Great spinal alignment. Keep it up!' : 'Correction needed to avoid strain.'}
                </p>
              </div>

              <div>
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Detected Issues</h4>
                <div className="space-y-2">
                  {report.issues.map((issue, idx) => (
                    <div key={idx} className="flex items-start text-sm text-slate-700">
                      <span className="w-1.5 h-1.5 bg-red-400 rounded-full mt-1.5 mr-2 shrink-0" />
                      {issue}
                    </div>
                  ))}
                  {report.issues.length === 0 && (
                    <p className="text-sm text-slate-500 italic">No significant issues detected.</p>
                  )}
                </div>
              </div>

              <div>
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">AI Correction Plan</h4>
                <div className="bg-slate-50 p-4 rounded-lg text-sm text-slate-700 leading-relaxed">
                  {report.correction}
                </div>
              </div>
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center text-slate-400 p-8 border-2 border-dashed border-slate-100 rounded-xl">
              <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mb-4">
                <Camera className="w-8 h-8 text-slate-300" />
              </div>
              <p className="text-sm">Start the camera and click "Analyze Now" to get a detailed ergonomic assessment from Gemini.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default PostureMonitor;