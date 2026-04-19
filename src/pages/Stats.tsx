import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { BottomNav } from "@/components/BottomNav";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Loader2, Activity, BarChart3, HeartPulse, Sparkles } from "lucide-react";

interface MealSummary {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  mealCount: number;
}

interface DayStats {
  date: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  meals: number;
}

const summaryCards = [
  { label: "Meals", key: "mealCount", icon: Activity },
  { label: "Calories", key: "calories", icon: BarChart3 },
  { label: "Protein", key: "protein", icon: HeartPulse },
  { label: "Carbs", key: "carbs", icon: Sparkles },
  { label: "Fat", key: "fat", icon: Sparkles },
];

export default function Stats() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState<MealSummary>({
    calories: 0,
    protein: 0,
    carbs: 0,
    fat: 0,
    mealCount: 0,
  });
  const [recentDays, setRecentDays] = useState<DayStats[]>([]);
  const [lastWeight, setLastWeight] = useState<number | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (user) loadStats();
  }, [user]);

  const loadStats = async () => {
    setLoading(true);
    setError("");

    const mealPromise = supabase
      .from("meal_logs")
      .select("calories, protein, carbs, fat, logged_at")
      .eq("user_id", user?.id)
      .order("logged_at", { ascending: false })
      .limit(100);

    const weightPromise = supabase
      .from("weight_logs")
      .select("weight, logged_at")
      .eq("user_id", user?.id)
      .order("logged_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    const [mealResult, weightResult] = await Promise.all([mealPromise, weightPromise]);

    if (mealResult.error) {
      setError(mealResult.error.message || "Failed to load stats.");
      setLoading(false);
      return;
    }

    if (weightResult.error) {
      setError(weightResult.error.message || "Failed to load weight data.");
      setLoading(false);
      return;
    }

    const meals = (mealResult.data as any[]) || [];
    const totals = meals.reduce(
      (acc, meal) => ({
        calories: acc.calories + (meal.calories || 0),
        protein: acc.protein + (meal.protein || 0),
        carbs: acc.carbs + (meal.carbs || 0),
        fat: acc.fat + (meal.fat || 0),
        mealCount: acc.mealCount + 1,
      }),
      { calories: 0, protein: 0, carbs: 0, fat: 0, mealCount: 0 }
    );

    const daily = meals.reduce<Record<string, DayStats>>((acc, meal) => {
      const date = new Date(meal.logged_at).toLocaleDateString("en-US", {
        weekday: "short",
        month: "short",
        day: "numeric",
      });

      if (!acc[date]) {
        acc[date] = { date, calories: 0, protein: 0, carbs: 0, fat: 0, meals: 0 };
      }

      acc[date].calories += meal.calories || 0;
      acc[date].protein += meal.protein || 0;
      acc[date].carbs += meal.carbs || 0;
      acc[date].fat += meal.fat || 0;
      acc[date].meals += 1;
      return acc;
    }, {});

    setSummary(totals);
    setRecentDays(Object.values(daily).slice(0, 5));
    setLastWeight(weightResult.data?.weight ?? null);
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-background pb-24">
      <div className="max-w-md mx-auto px-4 py-6">
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-6"
        >
          <p className="text-sm text-muted-foreground">Insights</p>
          <h1 className="text-3xl font-bold text-foreground">Stats</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Track your nutrition trends and progress from logged meals.
          </p>
        </motion.div>

        {loading ? (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center justify-center rounded-3xl border border-border/50 bg-card p-12 shadow-sm"
          >
            <Loader2 className="animate-spin text-primary" size={28} />
          </motion.div>
        ) : error ? (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-3xl border border-destructive/50 bg-destructive/10 p-6 text-destructive shadow-sm"
          >
            {error}
          </motion.div>
        ) : summary.mealCount === 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass-card rounded-3xl p-6 shadow-sm"
          >
            <div className="space-y-3 text-center">
              <p className="text-2xl font-semibold text-foreground">No stats yet</p>
              <p className="text-sm text-muted-foreground">
                Log your first meal to start tracking calories and macros.
              </p>
              <button
                onClick={() => navigate("/meal-log")}
                className="inline-flex items-center justify-center rounded-2xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition hover:opacity-90"
              >
                Go to Meal Log
              </button>
            </div>
          </motion.div>
        ) : (
          <>
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.05 }}
              className="grid gap-4 md:grid-cols-2"
            >
              {summaryCards.map((card) => {
                const Icon = card.icon;
                const value = card.key === "mealCount" ? summary.mealCount : summary[card.key as keyof MealSummary];
                const suffix = card.key === "protein" || card.key === "carbs" || card.key === "fat" ? "g" : "";
                return (
                  <div key={card.label} className="glass-card rounded-3xl border border-border/50 p-5 shadow-sm">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">{card.label}</p>
                        <p className="mt-3 text-3xl font-semibold text-foreground">
                          {value}
                          {suffix}
                        </p>
                      </div>
                      <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                        <Icon size={18} />
                      </div>
                    </div>
                  </div>
                );
              })}
              <div className="glass-card rounded-3xl border border-border/50 p-5 shadow-sm">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Latest weight</p>
                    <p className="mt-3 text-3xl font-semibold text-foreground">
                      {lastWeight !== null ? `${lastWeight.toFixed(1)} kg` : "No weight"}
                    </p>
                  </div>
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-secondary/10 text-secondary">
                    <HeartPulse size={18} />
                  </div>
                </div>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="mt-6 glass-card rounded-3xl border border-border/50 p-6 shadow-sm"
            >
              <div className="flex items-center justify-between gap-3 mb-4">
                <div>
                  <p className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Recent daily totals</p>
                  <p className="text-xs text-muted-foreground">Latest five recorded days</p>
                </div>
                <BarChart3 className="text-primary" size={20} />
              </div>

              <div className="space-y-3">
                {recentDays.map((day) => (
                  <div key={day.date} className="rounded-3xl border border-border/50 bg-background p-4">
                    <div className="flex items-center justify-between gap-4">
                      <div>
                        <p className="text-sm font-medium text-foreground">{day.date}</p>
                        <p className="text-xs text-muted-foreground">{day.meals} meals</p>
                      </div>
                      <p className="text-sm font-semibold text-foreground">{day.calories} kcal</p>
                    </div>
                    <div className="mt-3 grid grid-cols-3 gap-3 text-xs font-medium text-muted-foreground">
                      <span className="rounded-2xl bg-muted/10 px-2 py-1">P {day.protein}g</span>
                      <span className="rounded-2xl bg-muted/10 px-2 py-1">C {day.carbs}g</span>
                      <span className="rounded-2xl bg-muted/10 px-2 py-1">F {day.fat}g</span>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          </>
        )}
      </div>
      <BottomNav />
    </div>
  );
}
