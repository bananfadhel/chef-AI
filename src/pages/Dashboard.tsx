import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { ProgressRing } from "@/components/ProgressRing";
import { MealCard } from "@/components/MealCard";
import { BottomNav } from "@/components/BottomNav";
import { ThemeToggle } from "@/components/ThemeToggle";
import { WaterTracker } from "@/components/WaterTracker";
import { StreakBadge } from "@/components/StreakBadge";
import { DashboardSkeleton } from "@/components/DashboardSkeleton";
import { Sparkles, Quote, Plus, Flame, Beef, Wheat, Droplets } from "lucide-react";
import { touchStreak } from "@/lib/streak";
import { quoteOfTheDay } from "@/lib/quotes";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface Profile {
  name: string;
  daily_calories: number;
  protein_goal: number;
  carbs_goal: number;
  fat_goal: number;
  goal: string;
  water_goal_ml: number;
}

interface MealLog {
  id: string;
  meal_name: string;
  meal_type: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  logged_at: string;
}

interface FavoriteMeal {
  id: string;
  name: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  image_url?: string;
}

const motivations: Record<string, string[]> = {
  lose: [
    "Every healthy meal is a step closer to your goal! 🔥",
    "Progress, not perfection. Keep going! 💪",
  ],
  maintain: [
    "Balance is the key to lasting health! ⚖️",
    "Consistency makes champions! 🏆",
  ],
  gain: [
    "Fuel your growth with every bite! 💪",
    "Strong body, strong mind! 🧠",
  ],
};

export default function Dashboard() {
  const navigate = useNavigate();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [meals, setMeals] = useState<MealLog[]>([]);
  const [favoriteMeals, setFavoriteMeals] = useState<FavoriteMeal[]>([]);
  const [streak, setStreak] = useState(0);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();

  useEffect(() => {
    if (user) loadData();
  }, [user]);

  const loadData = async () => {
    if (!user) return;
    setLoading(true);
    const { data: p } = await supabase
      .from("profiles")
      .select("*")
      .eq("user_id", user.id)
      .maybeSingle();

    if (!p || !(p as any).daily_calories) {
      navigate("/");
      return;
    }
    setProfile(p as any);

    const today = new Date().toISOString().split("T")[0];
    const { data: m } = await supabase
      .from("meal_logs")
      .select("*")
      .eq("user_id", user.id)
      .gte("logged_at", today)
      .order("logged_at", { ascending: true });
    setMeals((m as any[]) || []);

    const { data: f } = await supabase
      .from("favorite_recipes")
      .select("id, name, calories, protein, carbs, fat, image_url")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(5);
    setFavoriteMeals((f as any[]) || []);

    const s = await touchStreak(user.id);
    setStreak(s.current);

    setLoading(false);
  };

  if (loading || !profile) return <DashboardSkeleton />;

  const consumed = {
    calories: meals.reduce((s, m) => s + m.calories, 0),
    protein: meals.reduce((s, m) => s + m.protein, 0),
    carbs: meals.reduce((s, m) => s + m.carbs, 0),
    fat: meals.reduce((s, m) => s + m.fat, 0),
  };

  const remaining = Math.max(0, profile.daily_calories - consumed.calories);
  const msgs = motivations[profile.goal] || motivations.maintain;
  const motivation = msgs[Math.floor(Math.random() * msgs.length)];
  const quote = quoteOfTheDay();

  return (
    <div className="min-h-screen bg-background pb-24">
      <div className="max-w-md mx-auto px-4 py-6">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-between mb-6"
        >
          <div>
            <p className="text-sm text-muted-foreground">Welcome back,</p>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold text-foreground">{profile.name} 👋</h1>
              {streak > 0 && <StreakBadge current={streak} />}
            </div>
          </div>
          <ThemeToggle />
        </motion.div>

        {/* Calorie Summary */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="glass-card rounded-2xl p-6 mb-5"
        >
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Today's Calories</h3>
            <span className="text-xs text-primary font-medium">{remaining} remaining</span>
          </div>
          <div className="flex justify-center">
            <ProgressRing
              value={consumed.calories}
              max={profile.daily_calories}
              size={160}
              strokeWidth={14}
              label={`of ${profile.daily_calories}`}
              unit="kcal"
            />
          </div>
        </motion.div>

        {/* Macros */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="glass-card rounded-2xl p-6 mb-5"
        >
          <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-4">Macros</h3>
          <div className="flex justify-around">
            <ProgressRing value={consumed.protein} max={profile.protein_goal} size={90} strokeWidth={8} color="hsl(0, 70%, 55%)" label="Protein" unit="g" />
            <ProgressRing value={consumed.carbs} max={profile.carbs_goal} size={90} strokeWidth={8} color="hsl(38, 92%, 50%)" label="Carbs" unit="g" />
            <ProgressRing value={consumed.fat} max={profile.fat_goal} size={90} strokeWidth={8} color="hsl(210, 80%, 55%)" label="Fat" unit="g" />
          </div>
        </motion.div>

        {/* Water */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="mb-5"
        >
          <WaterTracker goalMl={profile.water_goal_ml || 2000} />
        </motion.div>

        {/* Quote of the day */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25 }}
          className="glass-card rounded-2xl p-4 mb-5 flex items-start gap-3"
        >
          <Quote size={18} className="text-primary shrink-0 mt-0.5" />
          <p className="text-sm text-foreground italic">{quote}</p>
        </motion.div>

        {/* Motivation */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="glass-card rounded-2xl p-4 mb-5 flex items-center gap-3"
        >
          <Sparkles className="text-primary shrink-0" size={20} />
          <p className="text-sm text-foreground">{motivation}</p>
        </motion.div>

        {/* Favorite Meals */}
        {favoriteMeals.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.32 }}
            className="mb-5"
          >
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Favorite Meals</h3>
              <button
                onClick={() => navigate("/ai-chef")}
                className="flex items-center gap-1 text-xs font-medium text-primary"
              >
                <Plus size={14} /> More
              </button>
            </div>
            <div className="space-y-3">
              {favoriteMeals.map((meal) => (
                <div key={meal.id} className="glass-card rounded-2xl p-4 flex items-center gap-4">
                  {meal.image_url ? (
                    <img
                      src={meal.image_url}
                      alt={meal.name}
                      className="w-12 h-12 rounded-lg object-cover"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-lg gradient-green flex items-center justify-center">
                      <span className="text-lg">🍽️</span>
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <h4 className="text-sm font-semibold text-foreground truncate">{meal.name}</h4>
                    <p className="text-xs text-muted-foreground">
                      {meal.calories} cal • {meal.protein}g protein
                    </p>
                  </div>
                  <button
                    onClick={() => navigate("/ai-chef")}
                    className="text-primary text-xs font-medium hover:underline"
                  >
                    View
                  </button>
                </div>
              ))}
            </div>
          </motion.div>
        )}

        {/* Today's Meals */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35 }}
        >
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Today's Meals</h3>
            <button
              onClick={() => navigate("/meal-log")}
              className="flex items-center gap-1 text-xs font-medium text-primary"
            >
              <Plus size={14} /> Add
            </button>
          </div>
          {meals.length === 0 ? (
            <div className="glass-card rounded-2xl p-8 text-center">
              <p className="text-muted-foreground text-sm">No meals logged yet today</p>
              <button onClick={() => navigate("/meal-log")} className="text-primary text-sm font-medium mt-2 hover:underline">
                Log your first meal →
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {meals.map((m) => (
                <MealCard key={m.id} name={m.meal_name} type={m.meal_type} calories={m.calories} protein={m.protein} carbs={m.carbs} fat={m.fat} />
              ))}
            </div>
          )}
        </motion.div>
      </div>
      <BottomNav />
    </div>
  );
}
