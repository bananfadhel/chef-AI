export interface BmiResult {
  value: number;
  category: "underweight" | "normal" | "overweight" | "obese";
  label: string;
  color: string; // tailwind text class
}

export function calculateBmi(weightKg: number, heightCm: number): BmiResult | null {
  if (!weightKg || !heightCm) return null;
  const m = heightCm / 100;
  const value = weightKg / (m * m);
  let category: BmiResult["category"] = "normal";
  let label = "Normal weight";
  let color = "text-success";
  if (value < 18.5) {
    category = "underweight";
    label = "Underweight";
    color = "text-info";
  } else if (value < 25) {
    category = "normal";
  } else if (value < 30) {
    category = "overweight";
    label = "Overweight";
    color = "text-warning";
  } else {
    category = "obese";
    label = "Obese";
    color = "text-destructive";
  }
  return { value: Math.round(value * 10) / 10, category, label, color };
}
