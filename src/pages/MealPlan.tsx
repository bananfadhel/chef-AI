import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { BottomNav } from "@/components/BottomNav";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { CalendarDays, Loader2, Sparkles, Plus } from "lucide-react";
import { MealCard } from "@/components/MealCard";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";

interface PlannedMeal {
  name: string;
  type: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

export default function MealPlan() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [meals, setMeals] = useState<PlannedMeal[]>([]);
  const [remainingCals, setRemainingCals] = useState(0);
  const [profileGoal, setProfileGoal] = useState("maintain");
  const { user } = useAuth();

  useEffect(() => {
    if (user) loadRemaining();
  }, [user]);

  const loadRemaining = async () => {
    if (!user) return;
    const { data: p } = await supabase.from("profiles").select("*").eq("user_id", user.id).maybeSingle();
    if (!p || !(p as any).daily_calories) { navigate("/"); return; }
    setProfileGoal((p as any).goal);

    const today = new Date().toISOString().split("T")[0];
    const { data: logs } = await supabase.from("meal_logs").select("calories").eq("user_id", user.id).gte("logged_at", today);
    const consumed = (logs as any[] || []).reduce((s: number, m: any) => s + m.calories, 0);
    setRemainingCals(Math.max(0, (p as any).daily_calories - consumed));
  };

  const generatePlan = async () => {
    setLoading(true);
    setMeals([]);
    try {
      const { data, error } = await supabase.functions.invoke("ai-chef", {
        body: {
          type: "meal-plan",
          remainingCalories: remainingCals,
          goal: profileGoal,
        },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      setMeals(data.meals || []);
    } catch (e: any) {
      toast.error(e.message || "Failed to generate meal plan");
    } finally {
      setLoading(false);
    }
  };

  const addToLog = async (meal: PlannedMeal) => {
    if (!user) return;
    await supabase.from("meal_logs").insert({
      user_id: user.id,
      meal_name: meal.name,
      meal_type: meal.type,
      calories: meal.calories,
      protein: meal.protein,
      carbs: meal.carbs,
      fat: meal.fat,
    } as any);
    toast.success(`${meal.name} added to meal log!`);
    loadRemaining();
  };

  return (
    <div className="min-h-screen bg-background pb-24">
      <div className="max-w-md mx-auto px-4 py-6">
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-full gradient-green flex items-center justify-center">
              <CalendarDays size={20} className="text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-foreground">Meal Plan</h1>
              <p className="text-sm text-muted-foreground">{remainingCals} calories remaining today</p>
            </div>
          </div>
        </motion.div>

        <Button
          onClick={generatePlan}
          disabled={loading}
          className="w-full mt-6 gradient-green text-primary-foreground hover:opacity-90"
        >
          {loading ? (
            <><Loader2 size={16} className="mr-2 animate-spin" />Planning your day...</>
          ) : (
            <><Sparkles size={16} className="mr-2" />Generate Day Plan</>
          )}
        </Button>

        <AnimatePresence>
          {meals.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-6 space-y-3"
            >
              {meals.map((meal, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.1 }}
                >
                  <div className="relative">
                    <MealCard
                      name={meal.name}
                      type={meal.type}
                      calories={meal.calories}
                      protein={meal.protein}
                      carbs={meal.carbs}
                      fat={meal.fat}
                    />
                    <button
                      onClick={() => addToLog(meal)}
                      className="absolute top-3 right-3 w-7 h-7 rounded-full gradient-green flex items-center justify-center hover:opacity-80 transition-opacity"
                    >
                      <Plus size={14} className="text-primary-foreground" />
                    </button>
                  </div>
                </motion.div>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <BottomNav />
    </div>
  );
}
