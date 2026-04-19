import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useTheme } from "@/hooks/useTheme";
import { BottomNav } from "@/components/BottomNav";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import { calculateBmi } from "@/lib/bmi";
import { calculateDailyCalories, calculateMacros } from "@/lib/calories";
import type { Goal, ActivityLevel } from "@/lib/calories";
import { LogOut, User as UserIcon, Moon, Bell, Activity } from "lucide-react";
import { toast } from "sonner";

const goals: { value: Goal; label: string; emoji: string }[] = [
  { value: "lose", label: "Lose Weight", emoji: "🔥" },
  { value: "maintain", label: "Maintain", emoji: "⚖️" },
  { value: "gain", label: "Gain Muscle", emoji: "💪" },
];

const activities: { value: ActivityLevel; label: string }[] = [
  { value: "sedentary", label: "Sedentary" },
  { value: "light", label: "Lightly active" },
  { value: "moderate", label: "Moderately active" },
  { value: "active", label: "Very active" },
  { value: "very_active", label: "Extremely active" },
];

export default function Settings() {
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: "",
    age: "",
    weight: "",
    height: "",
    goal: "maintain" as Goal,
    activity_level: "moderate" as ActivityLevel,
    daily_calories: "",
    notifications_enabled: true,
    autoCalories: true,
  });

  useEffect(() => {
    if (!user) return;
    (async () => {
      const { data } = await supabase
        .from("profiles")
        .select("*")
        .eq("user_id", user.id)
        .maybeSingle();
      if (data) {
        setForm({
          name: data.name || "",
          age: data.age?.toString() || "",
          weight: data.weight?.toString() || "",
          height: data.height?.toString() || "",
          goal: (data.goal as Goal) || "maintain",
          activity_level: (data.activity_level as ActivityLevel) || "moderate",
          daily_calories: data.daily_calories?.toString() || "",
          notifications_enabled: data.notifications_enabled ?? true,
          autoCalories: true,
        });
      }
      setLoading(false);
    })();
  }, [user]);

  const bmi = calculateBmi(+form.weight, +form.height);

  const handleSave = async () => {
    if (!user) return;
    setSaving(true);

    const weight = +form.weight;
    const height = +form.height;
    const age = +form.age;
    let calories = +form.daily_calories;
    if (form.autoCalories && weight && height && age) {
      calories = calculateDailyCalories(weight, height, age, form.activity_level, form.goal);
    }
    const macros = calculateMacros(calories, form.goal);

    // Log weight history if it changed
    const { data: existing } = await supabase
      .from("profiles")
      .select("weight")
      .eq("user_id", user.id)
      .maybeSingle();

    const { error } = await supabase
      .from("profiles")
      .update({
        name: form.name,
        age,
        weight,
        height,
        goal: form.goal,
        activity_level: form.activity_level,
        daily_calories: calories,
        protein_goal: macros.protein,
        carbs_goal: macros.carbs,
        fat_goal: macros.fat,
        notifications_enabled: form.notifications_enabled,
        updated_at: new Date().toISOString(),
      })
      .eq("user_id", user.id);

    if (!error && existing && existing.weight !== weight && weight > 0) {
      await supabase.from("weight_logs").insert({ user_id: user.id, weight });
    }

    setSaving(false);
    if (error) {
      toast.error("Failed to save");
    } else {
      toast.success("Profile updated");
    }
  };

  const handleLogout = async () => {
    await signOut();
    toast.success("Logged out");
    navigate("/auth", { replace: true });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background pb-24">
        <div className="max-w-md mx-auto px-4 py-6 space-y-4">
          <Skeleton className="h-8 w-40" />
          <Skeleton className="h-40 w-full rounded-2xl" />
          <Skeleton className="h-60 w-full rounded-2xl" />
          <Skeleton className="h-40 w-full rounded-2xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-24">
      <div className="max-w-md mx-auto px-4 py-6">
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-3 mb-6"
        >
          <div className="w-10 h-10 rounded-full gradient-green flex items-center justify-center">
            <UserIcon size={20} className="text-primary-foreground" />
          </div>
          <h1 className="text-2xl font-bold text-foreground">Profile & Settings</h1>
        </motion.div>

        {/* BMI card */}
        {bmi && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass-card rounded-2xl p-5 mb-5"
          >
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                Body Mass Index
              </h3>
              <Activity size={16} className="text-primary" />
            </div>
            <div className="flex items-baseline gap-3 mb-3">
              <span className="text-4xl font-bold text-foreground">{bmi.value}</span>
              <span className={`text-sm font-semibold ${bmi.color}`}>{bmi.label}</span>
            </div>
            {/* BMI scale */}
            <div className="relative h-2 rounded-full overflow-hidden flex">
              <div className="flex-1" style={{ background: "hsl(var(--info))" }} />
              <div className="flex-1" style={{ background: "hsl(var(--success))" }} />
              <div className="flex-1" style={{ background: "hsl(var(--warning))" }} />
              <div className="flex-1" style={{ background: "hsl(var(--destructive))" }} />
              <motion.div
                className="absolute top-1/2 -translate-y-1/2 w-1 h-4 bg-foreground rounded-full"
                initial={{ left: "0%" }}
                animate={{
                  left: `${Math.min(Math.max((bmi.value - 15) / 25, 0), 1) * 100}%`,
                }}
                transition={{ duration: 0.6 }}
              />
            </div>
            <div className="flex justify-between text-[10px] text-muted-foreground mt-1.5">
              <span>15</span><span>18.5</span><span>25</span><span>30</span><span>40</span>
            </div>
          </motion.div>
        )}

        {/* Personal info */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="glass-card rounded-2xl p-5 mb-5 space-y-4"
        >
          <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
            Personal Info
          </h3>
          <div className="space-y-3">
            <div>
              <Label htmlFor="name">Name</Label>
              <Input
                id="name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <Label htmlFor="age">Age</Label>
                <Input
                  id="age"
                  type="number"
                  value={form.age}
                  onChange={(e) => setForm({ ...form, age: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="weight">Weight (kg)</Label>
                <Input
                  id="weight"
                  type="number"
                  value={form.weight}
                  onChange={(e) => setForm({ ...form, weight: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="height">Height (cm)</Label>
                <Input
                  id="height"
                  type="number"
                  value={form.height}
                  onChange={(e) => setForm({ ...form, height: e.target.value })}
                />
              </div>
            </div>

            <div>
              <Label>Goal</Label>
              <div className="grid grid-cols-3 gap-2 mt-1">
                {goals.map((g) => (
                  <button
                    key={g.value}
                    onClick={() => setForm({ ...form, goal: g.value })}
                    className={`p-2.5 rounded-xl border-2 transition-all text-xs font-medium ${
                      form.goal === g.value
                        ? "border-primary bg-primary/10"
                        : "border-border bg-background"
                    }`}
                  >
                    <div className="text-lg mb-0.5">{g.emoji}</div>
                    {g.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <Label>Activity Level</Label>
              <select
                value={form.activity_level}
                onChange={(e) =>
                  setForm({ ...form, activity_level: e.target.value as ActivityLevel })
                }
                className="w-full mt-1 h-10 px-3 rounded-md border border-input bg-background text-foreground text-sm"
              >
                {activities.map((a) => (
                  <option key={a.value} value={a.value}>
                    {a.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <Label>Daily Calorie Goal</Label>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground">Auto</span>
                  <Switch
                    checked={form.autoCalories}
                    onCheckedChange={(v) => setForm({ ...form, autoCalories: v })}
                  />
                </div>
              </div>
              <Input
                type="number"
                disabled={form.autoCalories}
                value={form.daily_calories}
                onChange={(e) => setForm({ ...form, daily_calories: e.target.value })}
                placeholder={form.autoCalories ? "Calculated automatically" : "e.g. 2000"}
              />
            </div>
          </div>
        </motion.div>

        {/* Preferences */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="glass-card rounded-2xl p-5 mb-5"
        >
          <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-4">
            Preferences
          </h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Moon size={18} className="text-foreground" />
                <span className="text-sm font-medium text-foreground">Dark mode</span>
              </div>
              <Switch checked={theme === "dark"} onCheckedChange={toggleTheme} />
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Bell size={18} className="text-foreground" />
                <span className="text-sm font-medium text-foreground">Notifications</span>
              </div>
              <Switch
                checked={form.notifications_enabled}
                onCheckedChange={(v) => setForm({ ...form, notifications_enabled: v })}
              />
            </div>
          </div>
        </motion.div>

        <Button onClick={handleSave} disabled={saving} className="w-full mb-3">
          {saving ? "Saving..." : "Save Changes"}
        </Button>

        <Button onClick={handleLogout} variant="outline" className="w-full">
          <LogOut size={16} />
          Log Out
        </Button>
      </div>
      <BottomNav />
    </div>
  );
}
