// Shared helpers for estimating daily nutrition targets from body weight/height + a goal.
// Used by both the coach's "Create Nutrition Plan" form and the client's personal training page.

export const NUTRITION_GOALS = [
  { value: "lose",     label: "Lose Weight",     calorieAdjust: -500, proteinPerKg: 2.2 },
  { value: "maintain", label: "Maintain Weight", calorieAdjust: 0,    proteinPerKg: 1.8 },
  { value: "gain",     label: "Gain Weight",     calorieAdjust: 400,  proteinPerKg: 2.0 },
] as const;

export type NutritionGoalValue = typeof NUTRITION_GOALS[number]["value"];

export interface NutritionTargets {
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
}

// Estimates daily targets from body weight/height + goal using Mifflin-St Jeor.
// Age and sex aren't tracked on the profile, so a gender-neutral 30-year-old
// baseline and a moderate-activity multiplier are assumed — treat the result
// as a starting point to adjust to taste, not a medical prescription.
export function calcNutritionTargets(weightKg: number, heightCm: number, goalValue: string): NutritionTargets {
  const goal = NUTRITION_GOALS.find(g => g.value === goalValue) ?? NUTRITION_GOALS[1];
  const bmr = 10 * weightKg + 6.25 * heightCm - 228;
  const calories = Math.max(1200, Math.round((bmr * 1.55 + goal.calorieAdjust) / 10) * 10);
  const protein  = Math.round(weightKg * goal.proteinPerKg);
  const fats     = Math.round((calories * 0.25) / 9);
  const carbs    = Math.max(0, Math.round((calories - protein * 4 - fats * 9) / 4));
  return { calories, protein, carbs, fats };
}
