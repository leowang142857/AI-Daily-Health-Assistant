import React, { useRef, useState, useEffect, useCallback } from 'react';
import { Camera, AlertCircle, CheckCircle2, Volume2, VolumeX, Activity, ScanLine } from 'lucide-react';
import { analyzePostureSnapshot } from '../services/geminiService';
import {
  LandmarkSmoother,
  classifyPosture,
  computePostureMetrics,
  deriveIssues,
  detectPoseFromVideo,
  drawPoseOverlay,
  getPoseLandmarker,
} from '../services/poseService';
import { PostureMetrics, PostureReport } from '../types';

const PostureMonitor: React.FC = () => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const overlayRef = useRef<HTMLCanvasElement>(null);
  const audioGoodRef = useRef<HTMLAudioElement | null>(null);
  const audioBadRef = useRef<HTMLAudioElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const smootherRef = useRef(new LandmarkSmoother(0.32));
  const lastTsRef = useRef(0);
  const metricsRef = useRef<PostureMetrics | null>(null);

  const [isActive, setIsActive] = useState(false);
  const [modelReady, setModelReady] = useState(false);
  const [modelError, setModelError] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [status, setStatus] = useState<'GOOD' | 'BAD'>('GOOD');
  const [metrics, setMetrics] = useState<PostureMetrics | null>(null);
  const [report, setReport] = useState<PostureReport | null>(null);
  const [audioEnabled, setAudioEnabled] = useState(true);
  const [trackingLabel, setTrackingLabel] = useState('等待摄像头');

  useEffect(() => {
    let cancelled = false;
    getPoseLandmarker()
      .then(() => {
        if (!cancelled) setModelReady(true);
      })
      .catch((err) => {
        console.error(err);
        if (!cancelled) setModelError('姿态模型加载失败，可仍使用截图分析');
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const stopLoop = () => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  };

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'user',
          width: { ideal: 1280 },
          height: { ideal: 720 },
          frameRate: { ideal: 30, max: 30 },
        },
        audio: false,
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
        setIsActive(true);
        setTrackingLabel(modelReady ? '骨骼追踪中' : '摄像头已开启');
        smootherRef.current.reset();
      }
    } catch (err) {
      console.error('Error accessing camera:', err);
      alert('无法访问摄像头，请检查权限设置。');
    }
  };

  const stopCamera = () => {
    stopLoop();
    if (videoRef.current?.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach((track) => track.stop());
      videoRef.current.srcObject = null;
    }
    setIsActive(false);
    setAnalyzing(false);
    setMetrics(null);
    metricsRef.current = null;
    setTrackingLabel('已停止');
    const overlay = overlayRef.current;
    if (overlay) overlay.getContext('2d')?.clearRect(0, 0, overlay.width, overlay.height);
  };

  useEffect(() => {
    audioGoodRef.current = new Audio('https://cdn.pixabay.com/audio/2022/05/27/audio_1808fbf07a.mp3');
    audioGoodRef.current.loop = true;
    audioGoodRef.current.volume = 0.35;

    audioBadRef.current = new Audio('https://cdn.pixabay.com/audio/2024/02/06/audio_248679d9c2.mp3');
    audioBadRef.current.loop = true;
    audioBadRef.current.volume = 0.7;

    return () => {
      audioGoodRef.current?.pause();
      audioBadRef.current?.pause();
      stopCamera();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!isActive || !audioEnabled) {
      audioGoodRef.current?.pause();
      audioBadRef.current?.pause();
      return;
    }
    if (status === 'GOOD') {
      audioBadRef.current?.pause();
      audioGoodRef.current?.play().catch(() => undefined);
    } else {
      audioGoodRef.current?.pause();
      audioBadRef.current?.play().catch(() => undefined);
    }
  }, [status, isActive, audioEnabled]);

  const poseLoop = useCallback(async () => {
    const video = videoRef.current;
    const overlay = overlayRef.current;
    if (!video || !overlay || video.readyState < 2) {
      rafRef.current = requestAnimationFrame(poseLoop);
      return;
    }

    try {
      const pose = await getPoseLandmarker();
      const now = performance.now();
      // Cap detection ~24fps for stability
      if (now - lastTsRef.current > 40) {
        lastTsRef.current = now;
        const raw = detectPoseFromVideo(pose, video, now);
        if (raw) {
          const smoothed = smootherRef.current.smooth(raw);
          const m = computePostureMetrics(smoothed);
          if (m) {
            metricsRef.current = m;
            setMetrics(m);
            const nextStatus = classifyPosture(m);
            setStatus(nextStatus);
            setTrackingLabel(m.visibility < 0.45 ? '可见度偏低' : '骨骼追踪中');

            if (overlay.width !== video.videoWidth || overlay.height !== video.videoHeight) {
              overlay.width = video.videoWidth;
              overlay.height = video.videoHeight;
            }
            const ctx = overlay.getContext('2d');
            if (ctx) drawPoseOverlay(ctx, smoothed, overlay.width, overlay.height, nextStatus);
          }
        } else {
          setTrackingLabel('未检测到人体');
        }
      }
    } catch (err) {
      console.warn('Pose loop error', err);
    }

    rafRef.current = requestAnimationFrame(poseLoop);
  }, []);

  useEffect(() => {
    if (isActive && modelReady) {
      stopLoop();
      rafRef.current = requestAnimationFrame(poseLoop);
    } else {
      stopLoop();
    }
    return stopLoop;
  }, [isActive, modelReady, poseLoop]);

  const handleAnalyzeSnapshot = useCallback(async () => {
    if (!videoRef.current || !canvasRef.current) return;

    setAnalyzing(true);
    const canvas = canvasRef.current;
    const video = videoRef.current;

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext('2d')?.drawImage(video, 0, 0);

    const base64 = canvas.toDataURL('image/jpeg', 0.92).split(',')[1];
    const live = metricsRef.current;

    try {
      if (live && live.visibility >= 0.45) {
        const issues = deriveIssues(live);
        const localReport: PostureReport = {
          status: classifyPosture(live),
          issues,
          correction:
            issues.length === 0
              ? '肩髋对齐良好。继续保持耳、肩、髋在一条竖直线上，每 30 分钟起身活动。'
              : '收下巴微微内收，肩膀向后向下沉，核心轻收，让肋骨回到骨盆正上方。',
          metrics: live,
        };
        setReport(localReport);
        setStatus(localReport.status);
      }

      const jsonStr = await analyzePostureSnapshot(base64, live || undefined);
      const data = JSON.parse(jsonStr.replace(/```json/g, '').replace(/```/g, '')) as PostureReport;
      setReport({ ...data, metrics: live || data.metrics });
      if (data.status) setStatus(data.status);
    } catch (e) {
      console.error(e);
      if (!live) alert('姿态分析失败，请稍后重试。');
    } finally {
      setAnalyzing(false);
    }
  }, []);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <div className="space-y-5 lg:col-span-2">
        <div className="overflow-hidden border border-[var(--line)] bg-ink animate-rise">
          <div className="relative aspect-video bg-ink">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className={`h-full w-full object-cover transition-opacity duration-500 ${isActive ? 'opacity-100' : 'opacity-40'}`}
              style={{ transform: 'scaleX(-1)' }}
            />
            <canvas ref={overlayRef} className="pose-canvas" />
            <canvas ref={canvasRef} className="hidden" />

            {!isActive && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-ink/40 px-6 text-center">
                <p className="font-display text-2xl font-bold text-paper">开启摄像头，校准身体线条</p>
                <p className="max-w-md text-sm text-white/60">
                  使用 MediaPipe 全身关键点追踪，配合平滑滤波与关节角度评分，比单次截图更稳。
                </p>
                <button
                  onClick={startCamera}
                  className="flex items-center bg-ember px-5 py-3 text-sm font-semibold text-white transition hover:brightness-110"
                >
                  <Camera className="mr-2 h-4 w-4" />
                  开始监测
                </button>
              </div>
            )}

            {isActive && (
              <div className="absolute left-4 top-4 flex flex-wrap gap-2">
                <span
                  className={`border px-3 py-1.5 text-xs font-semibold uppercase tracking-wider backdrop-blur-md ${
                    status === 'GOOD'
                      ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200'
                      : 'border-red-400/40 bg-red-500/20 text-red-200'
                  }`}
                >
                  {status === 'GOOD' ? '姿态良好' : '需要矫正'}
                </span>
                <span className="border border-white/15 bg-black/35 px-3 py-1.5 text-xs font-medium text-white/80 backdrop-blur-md">
                  <span className="mr-2 inline-block h-1.5 w-1.5 animate-pulse-soft rounded-full bg-ember" />
                  {trackingLabel}
                </span>
              </div>
            )}

            {isActive && metrics && (
              <div className="absolute bottom-4 left-4 right-4 grid grid-cols-2 gap-2 md:grid-cols-4">
                {[
                  { label: '综合分', value: metrics.score },
                  { label: '颈前倾°', value: metrics.neckAngle },
                  { label: '肩倾°', value: metrics.shoulderTilt },
                  { label: '脊倾°', value: metrics.spineLean },
                ].map((item) => (
                  <div key={item.label} className="border border-white/10 bg-black/45 px-3 py-2 backdrop-blur-md">
                    <p className="text-[10px] uppercase tracking-wider text-white/50">{item.label}</p>
                    <p className="font-display text-lg font-bold text-white">{item.value}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 bg-moss-deep px-4 py-3">
            <div className="flex items-center gap-3 text-sm text-white/70">
              <button
                onClick={() => setAudioEnabled(!audioEnabled)}
                className="border border-white/15 bg-white/5 p-2 text-white/80 transition hover:bg-white/10"
                title="切换环境音反馈"
              >
                {audioEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
              </button>
              <span>{status === 'GOOD' ? '环境音：专注静场' : '环境音：提醒风暴'}</span>
              {modelError && <span className="text-ember-soft">{modelError}</span>}
            </div>

            <div className="flex items-center gap-2">
              {isActive ? (
                <button
                  onClick={stopCamera}
                  className="border border-white/20 px-3 py-2 text-xs font-semibold text-white/80 transition hover:bg-white/10"
                >
                  停止
                </button>
              ) : null}
              <button
                onClick={handleAnalyzeSnapshot}
                disabled={!isActive || analyzing}
                className="flex items-center bg-paper px-4 py-2 text-sm font-semibold text-ink transition hover:bg-mist disabled:cursor-not-allowed disabled:opacity-40"
              >
                {analyzing ? (
                  <span className="mr-2 inline-block h-4 w-4 animate-spin border-2 border-ink/20 border-t-ink" />
                ) : (
                  <ScanLine className="mr-2 h-4 w-4" />
                )}
                深度分析
              </button>
            </div>
          </div>
        </div>

        <div className="border border-[var(--line)] bg-mist/70 p-5 animate-rise" style={{ animationDelay: '100ms' }}>
          <h3 className="font-display text-lg font-bold text-ink">更精确的捕捉方式</h3>
          <ul className="mt-3 space-y-2 text-sm leading-relaxed text-[var(--muted)]">
            <li>· 全身 Pose Landmarker（full 模型）实时追踪 33 个关键点</li>
            <li>· EMA 平滑减少抖动，关节角度用于颈、肩、脊、髋评分</li>
            <li>· 建议上半身完整入镜、正面或 30° 侧前方、光线均匀</li>
          </ul>
        </div>
      </div>

      <div className="border border-[var(--line)] bg-paper/85 p-5 animate-rise" style={{ animationDelay: '140ms' }}>
        <h2 className="mb-4 flex items-center font-display text-xl font-bold text-ink">
          <Activity className="mr-2 h-5 w-5 text-moss" />
          人体工学报告
        </h2>

        {report ? (
          <div className="space-y-5">
            <div className={`border p-4 ${report.status === 'GOOD' ? 'border-moss/30 bg-moss-soft' : 'border-ember/30 bg-ember-soft'}`}>
              <div className="mb-2 flex items-center">
                {report.status === 'GOOD' ? (
                  <CheckCircle2 className="mr-2 h-5 w-5 text-moss" />
                ) : (
                  <AlertCircle className="mr-2 h-5 w-5 text-ember" />
                )}
                <span className="font-display text-lg font-bold text-ink">
                  {report.status === 'GOOD' ? '姿态良好' : '需要矫正'}
                </span>
              </div>
              <p className="text-sm text-[var(--muted)]">
                {report.status === 'GOOD' ? '脊柱对齐稳定，继续保持。' : '存在可改善的体态偏差。'}
              </p>
            </div>

            {report.metrics && (
              <div>
                <h4 className="mb-2 text-xs font-bold uppercase tracking-[0.16em] text-[var(--muted)]">实时指标</h4>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div className="bg-mist px-3 py-2">评分 {report.metrics.score}</div>
                  <div className="bg-mist px-3 py-2">可见度 {(report.metrics.visibility * 100).toFixed(0)}%</div>
                  <div className="bg-mist px-3 py-2">颈前倾 {report.metrics.neckAngle}°</div>
                  <div className="bg-mist px-3 py-2">肩倾 {report.metrics.shoulderTilt}°</div>
                </div>
              </div>
            )}

            <div>
              <h4 className="mb-2 text-xs font-bold uppercase tracking-[0.16em] text-[var(--muted)]">检测到的问题</h4>
              <div className="space-y-2">
                {report.issues.length === 0 ? (
                  <p className="text-sm italic text-[var(--muted)]">无明显问题</p>
                ) : (
                  report.issues.map((issue, idx) => (
                    <div key={idx} className="flex items-start text-sm text-ink">
                      <span className="mr-2 mt-1.5 h-1.5 w-1.5 shrink-0 bg-ember" />
                      {issue}
                    </div>
                  ))
                )}
              </div>
            </div>

            <div>
              <h4 className="mb-2 text-xs font-bold uppercase tracking-[0.16em] text-[var(--muted)]">矫正建议</h4>
              <div className="bg-mist p-4 text-sm leading-relaxed text-ink">{report.correction}</div>
            </div>
          </div>
        ) : (
          <div className="flex min-h-[320px] flex-col items-center justify-center border border-dashed border-[var(--line)] px-6 text-center text-[var(--muted)]">
            <Camera className="mb-3 h-8 w-8 opacity-40" />
            <p className="text-sm leading-relaxed">
              开启监测后即可看到实时骨骼与角度。点击「深度分析」可结合画面给出详细矫正建议。
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default PostureMonitor;
