import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { calculateDailyCalories, calculateMacros } from "@/lib/calories";
import type { Goal, ActivityLevel } from "@/lib/calories";
import { useAuth } from "@/hooks/useAuth";
import { ArrowRight, Leaf } from "lucide-react";
import heroFood from "@/assets/hero-food.jpg";
import { toast } from "sonner";

const goals: { value: Goal; label: string; emoji: string }[] = [
  { value: "lose", label: "Lose Weight", emoji: "🔥" },
  { value: "maintain", label: "Maintain", emoji: "⚖️" },
  { value: "gain", label: "Gain Muscle", emoji: "💪" },
];

const activities: { value: ActivityLevel; label: string }[] = [
  { value: "sedentary", label: "Sedentary (office job)" },
  { value: "light", label: "Lightly active (1-3 days/week)" },
  { value: "moderate", label: "Moderately active (3-5 days/week)" },
  { value: "active", label: "Very active (6-7 days/week)" },
  { value: "very_active", label: "Extremely active (athlete)" },
];

export default function Onboarding() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    age: "",
    weight: "",
    height: "",
    goal: "maintain" as Goal,
    activity_level: "moderate" as ActivityLevel,
  });

  const update = (key: string, value: string) =>
    setForm((f) => ({ ...f, [key]: value }));

  const canProceed = () => {
    if (step === 0) return +form.age > 0 && +form.weight > 0 && +form.height > 0;
    return true;
  };

  const handleFinish = async () => {
    if (!user) return;
    setLoading(true);
    const calories = calculateDailyCalories(
      +form.weight, +form.height, +form.age, form.activity_level, form.goal
    );
    const macros = calculateMacros(calories, form.goal);

    const { error } = await supabase.from("profiles").upsert({
      user_id: user.id,
      name: (user.user_metadata?.username as string) || "Friend",
      age: +form.age,
      weight: +form.weight,
      height: +form.height,
      goal: form.goal,
      activity_level: form.activity_level,
      daily_calories: calories,
      protein_goal: macros.protein,
      carbs_goal: macros.carbs,
      fat_goal: macros.fat,
    } as any, { onConflict: "user_id" });

    setLoading(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    navigate("/dashboard", { replace: true });
  };

  const steps = [
    // Step 0: Body stats
    <motion.div key="s0" initial={{ opacity: 0, x: 50 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -50 }} className="space-y-6">
      <div className="relative h-40 rounded-2xl overflow-hidden">
        <img src={heroFood} alt="Healthy food" className="w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-background/90 to-transparent" />
        <div className="absolute bottom-4 left-4 flex items-center gap-2">
          <Leaf className="text-primary" size={24} />
          <h1 className="text-xl font-bold text-foreground">NutriAI</h1>
        </div>
      </div>
      <div>
        <h2 className="text-xl font-bold text-foreground">Your body stats</h2>
        <p className="text-sm text-muted-foreground">We'll calculate your ideal daily intake</p>
      </div>
      <div className="space-y-4">
        <div>
          <Label htmlFor="age">Age</Label>
          <Input id="age" type="number" placeholder="25" value={form.age} onChange={(e) => update("age", e.target.value)} className="mt-1" />
        </div>
        <div>
          <Label htmlFor="weight">Weight (kg)</Label>
          <Input id="weight" type="number" placeholder="70" value={form.weight} onChange={(e) => update("weight", e.target.value)} className="mt-1" />
        </div>
        <div>
          <Label htmlFor="height">Height (cm)</Label>
          <Input id="height" type="number" placeholder="175" value={form.height} onChange={(e) => update("height", e.target.value)} className="mt-1" />
        </div>
      </div>
    </motion.div>,

    // Step 1: Goal
    <motion.div key="s1" initial={{ opacity: 0, x: 50 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -50 }} className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-foreground">What's your goal?</h2>
        <p className="text-sm text-muted-foreground">This affects your calorie and macro targets</p>
      </div>
      <div className="space-y-3">
        {goals.map((g) => (
          <button
            key={g.value}
            onClick={() => update("goal", g.value)}
            className={`w-full flex items-center gap-4 p-4 rounded-xl border transition-all ${
              form.goal === g.value
                ? "border-primary bg-accent"
                : "border-border bg-card hover:border-primary/50"
            }`}
          >
            <span className="text-2xl">{g.emoji}</span>
            <span className="font-medium text-foreground">{g.label}</span>
          </button>
        ))}
      </div>
    </motion.div>,

    // Step 2: Activity
    <motion.div key="s2" initial={{ opacity: 0, x: 50 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -50 }} className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-foreground">Activity level</h2>
        <p className="text-sm text-muted-foreground">How active are you on a typical week?</p>
      </div>
      <div className="space-y-2">
        {activities.map((a) => (
          <button
            key={a.value}
            onClick={() => update("activity_level", a.value)}
            className={`w-full text-left p-3 rounded-xl border transition-all text-sm ${
              form.activity_level === a.value
                ? "border-primary bg-accent"
                : "border-border bg-card hover:border-primary/50"
            }`}
          >
            <span className="font-medium text-foreground">{a.label}</span>
          </button>
        ))}
      </div>
    </motion.div>,
  ];

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <div className="flex-1 max-w-md mx-auto w-full px-4 py-8">
        <div className="flex gap-2 mb-8">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className={`h-1.5 flex-1 rounded-full transition-colors ${
                i <= step ? "gradient-green" : "bg-muted"
              }`}
            />
          ))}
        </div>

        <AnimatePresence mode="wait">{steps[step]}</AnimatePresence>

        <div className="mt-8 flex gap-3">
          {step > 0 && (
            <Button variant="outline" onClick={() => setStep(step - 1)} className="flex-1">
              Back
            </Button>
          )}
          {step < 2 ? (
            <Button
              onClick={() => setStep(step + 1)}
              disabled={!canProceed()}
              className="flex-1 gradient-green text-primary-foreground hover:opacity-90"
            >
              Continue <ArrowRight size={16} className="ml-2" />
            </Button>
          ) : (
            <Button
              onClick={handleFinish}
              disabled={loading}
              className="flex-1 gradient-green text-primary-foreground hover:opacity-90"
            >
              {loading ? "Setting up..." : "Get Started 🎉"}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
