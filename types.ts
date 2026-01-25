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
}

export type FeedbackType = 'useful' | 'useless' | null;
