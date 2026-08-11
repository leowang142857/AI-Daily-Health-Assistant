export enum ViewState {
  DASHBOARD = 'DASHBOARD',
  POSTURE = 'POSTURE',
  WORKOUT = 'WORKOUT',
  DIET = 'DIET'
}

export interface FoodItem {
  name: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  healthScore: number; // 1-10
  advice: string;
  servingSize?: string;
  confidence?: number;
  source?: 'vision' | 'database' | 'web' | 'merged';
  imageUrl?: string;
}

export interface FoodDatabaseEntry {
  id: string;
  name: string;
  nameAliases?: string[];
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  servingSize: string;
  source: 'seed' | 'web' | 'user';
  updatedAt: number;
}

export interface WorkoutPlan {
  day: string;
  focus: string;
  exercises: { name: string; sets: string; reps: string; note: string }[];
}

export interface PostureReport {
  status: 'GOOD' | 'BAD';
  issues: string[];
  correction: string;
  metrics?: PostureMetrics;
}

export interface PostureMetrics {
  neckAngle: number;
  shoulderTilt: number;
  spineLean: number;
  hipTilt: number;
  visibility: number;
  score: number;
}

export type FeedbackType = 'useful' | 'useless' | null;

export interface PoseLandmark {
  x: number;
  y: number;
  z: number;
  visibility?: number;
}
