export type Goal = 'lose' | 'maintain' | 'gain';
export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'active' | 'very_active';

const activityMultipliers: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
  very_active: 1.9,
};

const goalAdjustments: Record<Goal, number> = {
  lose: -500,
  maintain: 0,
  gain: 300,
};

export function calculateDailyCalories(
  weight: number,
  height: number,
  age: number,
  activityLevel: ActivityLevel,
  goal: Goal,
  gender: 'male' | 'female' = 'male'
): number {
  // Mifflin-St Jeor
  const bmr = gender === 'male'
    ? 10 * weight + 6.25 * height - 5 * age + 5
    : 10 * weight + 6.25 * height - 5 * age - 161;

  const tdee = bmr * activityMultipliers[activityLevel];
  return Math.round(tdee + goalAdjustments[goal]);
}

export function calculateMacros(calories: number, goal: Goal) {
  const ratios = {
    lose: { protein: 0.35, carbs: 0.35, fat: 0.30 },
    maintain: { protein: 0.30, carbs: 0.45, fat: 0.25 },
    gain: { protein: 0.30, carbs: 0.45, fat: 0.25 },
  };

  const r = ratios[goal];
  return {
    protein: Math.round((calories * r.protein) / 4),
    carbs: Math.round((calories * r.carbs) / 4),
    fat: Math.round((calories * r.fat) / 9),
  };
}

export function getUserId(): string {
  let id = localStorage.getItem('nutri_user_id');
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem('nutri_user_id', id);
  }
  return id;
}
