import { FilesetResolver, PoseLandmarker } from '@mediapipe/tasks-vision';
import { PoseLandmark, PostureMetrics } from '../types';

const POSE_MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/1/pose_landmarker_full.task';
const WASM_ROOT = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21/wasm';

// MediaPipe Pose landmark indices
export const LM = {
  NOSE: 0,
  LEFT_EYE: 2,
  RIGHT_EYE: 5,
  LEFT_EAR: 7,
  RIGHT_EAR: 8,
  LEFT_SHOULDER: 11,
  RIGHT_SHOULDER: 12,
  LEFT_ELBOW: 13,
  RIGHT_ELBOW: 14,
  LEFT_WRIST: 15,
  RIGHT_WRIST: 16,
  LEFT_HIP: 23,
  RIGHT_HIP: 24,
  LEFT_KNEE: 25,
  RIGHT_KNEE: 26,
  LEFT_ANKLE: 27,
  RIGHT_ANKLE: 28,
} as const;

const CONNECTIONS: Array<[number, number]> = [
  [LM.LEFT_SHOULDER, LM.RIGHT_SHOULDER],
  [LM.LEFT_SHOULDER, LM.LEFT_ELBOW],
  [LM.LEFT_ELBOW, LM.LEFT_WRIST],
  [LM.RIGHT_SHOULDER, LM.RIGHT_ELBOW],
  [LM.RIGHT_ELBOW, LM.RIGHT_WRIST],
  [LM.LEFT_SHOULDER, LM.LEFT_HIP],
  [LM.RIGHT_SHOULDER, LM.RIGHT_HIP],
  [LM.LEFT_HIP, LM.RIGHT_HIP],
  [LM.LEFT_HIP, LM.LEFT_KNEE],
  [LM.LEFT_KNEE, LM.LEFT_ANKLE],
  [LM.RIGHT_HIP, LM.RIGHT_KNEE],
  [LM.RIGHT_KNEE, LM.RIGHT_ANKLE],
  [LM.NOSE, LM.LEFT_SHOULDER],
  [LM.NOSE, LM.RIGHT_SHOULDER],
];

let landmarker: PoseLandmarker | null = null;
let initPromise: Promise<PoseLandmarker> | null = null;

export async function getPoseLandmarker(): Promise<PoseLandmarker> {
  if (landmarker) return landmarker;
  if (!initPromise) {
    initPromise = (async () => {
      const vision = await FilesetResolver.forVisionTasks(WASM_ROOT);
      landmarker = await PoseLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: POSE_MODEL_URL,
          delegate: 'GPU',
        },
        runningMode: 'VIDEO',
        numPoses: 1,
        minPoseDetectionConfidence: 0.55,
        minPosePresenceConfidence: 0.55,
        minTrackingConfidence: 0.55,
      });
      return landmarker;
    })().catch((err) => {
      initPromise = null;
      throw err;
    });
  }
  return initPromise;
}

/** Exponential moving average for landmark jitter reduction */
export class LandmarkSmoother {
  private prev: PoseLandmark[] | null = null;
  constructor(private alpha = 0.35) {}

  reset() {
    this.prev = null;
  }

  smooth(points: PoseLandmark[]): PoseLandmark[] {
    if (!this.prev || this.prev.length !== points.length) {
      this.prev = points.map((p) => ({ ...p }));
      return points;
    }
    const next = points.map((p, i) => {
      const q = this.prev![i];
      const a = this.alpha;
      return {
        x: a * p.x + (1 - a) * q.x,
        y: a * p.y + (1 - a) * q.y,
        z: a * p.z + (1 - a) * q.z,
        visibility: p.visibility,
      };
    });
    this.prev = next;
    return next;
  }
}

function mid(a: PoseLandmark, b: PoseLandmark): PoseLandmark {
  return {
    x: (a.x + b.x) / 2,
    y: (a.y + b.y) / 2,
    z: (a.z + b.z) / 2,
    visibility: Math.min(a.visibility ?? 1, b.visibility ?? 1),
  };
}

function angleDeg(a: PoseLandmark, b: PoseLandmark, c: PoseLandmark): number {
  const ab = { x: a.x - b.x, y: a.y - b.y };
  const cb = { x: c.x - b.x, y: c.y - b.y };
  const dot = ab.x * cb.x + ab.y * cb.y;
  const mag = Math.hypot(ab.x, ab.y) * Math.hypot(cb.x, cb.y);
  if (mag < 1e-6) return 0;
  return (Math.acos(Math.min(1, Math.max(-1, dot / mag))) * 180) / Math.PI;
}

function lineAngleFromHorizontal(a: PoseLandmark, b: PoseLandmark): number {
  return (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
}

function avgVisibility(points: PoseLandmark[], indices: number[]): number {
  const vals = indices.map((i) => points[i]?.visibility ?? 0);
  return vals.reduce((s, v) => s + v, 0) / Math.max(vals.length, 1);
}

export function computePostureMetrics(landmarks: PoseLandmark[]): PostureMetrics | null {
  if (!landmarks || landmarks.length < 29) return null;

  const nose = landmarks[LM.NOSE];
  const lShoulder = landmarks[LM.LEFT_SHOULDER];
  const rShoulder = landmarks[LM.RIGHT_SHOULDER];
  const lHip = landmarks[LM.LEFT_HIP];
  const rHip = landmarks[LM.RIGHT_HIP];
  const lEar = landmarks[LM.LEFT_EAR];
  const rEar = landmarks[LM.RIGHT_EAR];

  const visibility = avgVisibility(landmarks, [
    LM.NOSE,
    LM.LEFT_SHOULDER,
    LM.RIGHT_SHOULDER,
    LM.LEFT_HIP,
    LM.RIGHT_HIP,
  ]);

  if (visibility < 0.45) {
    return {
      neckAngle: 0,
      shoulderTilt: 0,
      spineLean: 0,
      hipTilt: 0,
      visibility,
      score: 0,
    };
  }

  const shoulderMid = mid(lShoulder, rShoulder);
  const hipMid = mid(lHip, rHip);
  const earMid = mid(lEar, rEar);

  // Forward head: ear/nose offset relative to shoulder midline (normalized by torso length)
  const torsoLen = Math.hypot(shoulderMid.x - hipMid.x, shoulderMid.y - hipMid.y) || 0.001;
  const headOffset = Math.abs(earMid.x - shoulderMid.x) / torsoLen;
  const neckAngle = Math.min(60, headOffset * 90);

  // Shoulder / hip tilt from horizontal (degrees absolute)
  const shoulderTilt = Math.abs(lineAngleFromHorizontal(lShoulder, rShoulder));
  const hipTilt = Math.abs(lineAngleFromHorizontal(lHip, rHip));

  // Spine lean: deviation of shoulder-hip line from vertical
  const spineAngle = Math.abs(
    (Math.atan2(shoulderMid.x - hipMid.x, hipMid.y - shoulderMid.y) * 180) / Math.PI
  );
  const spineLean = Math.min(45, spineAngle);

  // Also include neck bend angle when visible
  const neckBend = 180 - angleDeg(earMid, shoulderMid, hipMid);
  const neckComposite = Math.max(neckAngle, Math.max(0, neckBend - 12) * 0.6);

  let score = 100;
  score -= Math.min(35, neckComposite * 1.1);
  score -= Math.min(20, Math.max(0, shoulderTilt - 3) * 2.2);
  score -= Math.min(25, Math.max(0, spineLean - 4) * 1.8);
  score -= Math.min(15, Math.max(0, hipTilt - 3) * 1.5);
  score = Math.max(0, Math.round(score));

  return {
    neckAngle: Math.round(neckComposite * 10) / 10,
    shoulderTilt: Math.round(shoulderTilt * 10) / 10,
    spineLean: Math.round(spineLean * 10) / 10,
    hipTilt: Math.round(hipTilt * 10) / 10,
    visibility: Math.round(visibility * 100) / 100,
    score,
  };
}

export function classifyPosture(metrics: PostureMetrics): 'GOOD' | 'BAD' {
  if (metrics.visibility < 0.45) return 'BAD';
  if (metrics.score >= 72 && metrics.neckAngle < 18 && metrics.spineLean < 12) return 'GOOD';
  return 'BAD';
}

export function deriveIssues(metrics: PostureMetrics): string[] {
  const issues: string[] = [];
  if (metrics.visibility < 0.45) {
    issues.push('人体关键点可见度不足，请让上半身完整入镜并改善光线');
    return issues;
  }
  if (metrics.neckAngle >= 18) issues.push('头部前倾（颈椎前伸）');
  if (metrics.shoulderTilt >= 8) issues.push('双肩高低不平');
  if (metrics.spineLean >= 12) issues.push('躯干过度前倾/侧倾');
  if (metrics.hipTilt >= 8) issues.push('骨盆倾斜');
  return issues;
}

export function drawPoseOverlay(
  ctx: CanvasRenderingContext2D,
  landmarks: PoseLandmark[],
  width: number,
  height: number,
  status: 'GOOD' | 'BAD'
) {
  ctx.clearRect(0, 0, width, height);
  if (!landmarks.length) return;

  const stroke = status === 'GOOD' ? 'rgba(63, 122, 90, 0.95)' : 'rgba(185, 28, 28, 0.95)';
  const fill = status === 'GOOD' ? 'rgba(47, 93, 80, 0.9)' : 'rgba(194, 65, 12, 0.9)';

  ctx.lineWidth = Math.max(2, width * 0.004);
  ctx.lineCap = 'round';
  ctx.strokeStyle = stroke;

  for (const [a, b] of CONNECTIONS) {
    const p1 = landmarks[a];
    const p2 = landmarks[b];
    if (!p1 || !p2) continue;
    if ((p1.visibility ?? 1) < 0.4 || (p2.visibility ?? 1) < 0.4) continue;
    ctx.beginPath();
    ctx.moveTo(p1.x * width, p1.y * height);
    ctx.lineTo(p2.x * width, p2.y * height);
    ctx.stroke();
  }

  for (const idx of Object.values(LM)) {
    const p = landmarks[idx];
    if (!p || (p.visibility ?? 1) < 0.4) continue;
    ctx.beginPath();
    ctx.fillStyle = fill;
    ctx.arc(p.x * width, p.y * height, Math.max(3, width * 0.006), 0, Math.PI * 2);
    ctx.fill();
  }
}

export function detectPoseFromVideo(
  pose: PoseLandmarker,
  video: HTMLVideoElement,
  timestampMs: number
): PoseLandmark[] | null {
  const result = pose.detectForVideo(video, timestampMs);
  const world = result.landmarks?.[0];
  if (!world || world.length === 0) return null;
  return world.map((p) => ({
    x: p.x,
    y: p.y,
    z: p.z,
    visibility: p.visibility,
  }));
}
