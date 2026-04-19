import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { BottomNav } from "@/components/BottomNav";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { MealCard } from "@/components/MealCard";
import { ClipboardList, Plus } from "lucide-react";
import { toast } from "sonner";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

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

export default function MealLogPage() {
  const [meals, setMeals] = useState<MealLog[]>([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    meal_name: "",
    meal_type: "lunch",
    calories: "",
    protein: "",
    carbs: "",
    fat: "",
  });
  const { user } = useAuth();

  useEffect(() => {
    if (user) loadMeals();
  }, [user]);

  const loadMeals = async () => {
    if (!user) return;
    const { data } = await supabase
      .from("meal_logs")
      .select("*")
      .eq("user_id", user.id)
      .order("logged_at", { ascending: false })
      .limit(50);
    setMeals((data as any[]) || []);
  };

  const handleSubmit = async () => {
    if (!form.meal_name || !form.calories || !user) return;
    await supabase.from("meal_logs").insert({
      user_id: user.id,
      meal_name: form.meal_name,
      meal_type: form.meal_type,
      calories: +form.calories,
      protein: +(form.protein || 0),
      carbs: +(form.carbs || 0),
      fat: +(form.fat || 0),
    } as any);
    toast.success("Meal logged!");
    setForm({ meal_name: "", meal_type: "lunch", calories: "", protein: "", carbs: "", fat: "" });
    setOpen(false);
    loadMeals();
  };

  const handleDelete = async (id: string) => {
    await supabase.from("meal_logs").delete().eq("id", id);
    toast.success("Meal removed");
    loadMeals();
  };

  // Group meals by date
  const grouped = meals.reduce<Record<string, MealLog[]>>((acc, m) => {
    const date = new Date(m.logged_at).toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
    });
    if (!acc[date]) acc[date] = [];
    acc[date].push(m);
    return acc;
  }, {});

  return (
    <div className="min-h-screen bg-background pb-24">
      <div className="max-w-md mx-auto px-4 py-6">
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full gradient-green flex items-center justify-center">
              <ClipboardList size={20} className="text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-foreground">Meal Log</h1>
              <p className="text-sm text-muted-foreground">Track what you eat</p>
            </div>
          </div>

          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button size="sm" className="gradient-green text-primary-foreground hover:opacity-90">
                <Plus size={16} className="mr-1" /> Add
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-sm">
              <DialogHeader>
                <DialogTitle>Log a Meal</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 mt-2">
                <div>
                  <Label>Meal Name</Label>
                  <Input placeholder="e.g. Grilled Chicken Salad" value={form.meal_name} onChange={(e) => setForm({ ...form, meal_name: e.target.value })} className="mt-1" />
                </div>
                <div>
                  <Label>Type</Label>
                  <Select value={form.meal_type} onValueChange={(v) => setForm({ ...form, meal_type: v })}>
                    <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="breakfast">Breakfast</SelectItem>
                      <SelectItem value="lunch">Lunch</SelectItem>
                      <SelectItem value="dinner">Dinner</SelectItem>
                      <SelectItem value="snack">Snack</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label>Calories</Label>
                    <Input type="number" placeholder="300" value={form.calories} onChange={(e) => setForm({ ...form, calories: e.target.value })} className="mt-1" />
                  </div>
                  <div>
                    <Label>Protein (g)</Label>
                    <Input type="number" placeholder="25" value={form.protein} onChange={(e) => setForm({ ...form, protein: e.target.value })} className="mt-1" />
                  </div>
                  <div>
                    <Label>Carbs (g)</Label>
                    <Input type="number" placeholder="30" value={form.carbs} onChange={(e) => setForm({ ...form, carbs: e.target.value })} className="mt-1" />
                  </div>
                  <div>
                    <Label>Fat (g)</Label>
                    <Input type="number" placeholder="10" value={form.fat} onChange={(e) => setForm({ ...form, fat: e.target.value })} className="mt-1" />
                  </div>
                </div>
                <Button onClick={handleSubmit} className="w-full gradient-green text-primary-foreground hover:opacity-90">
                  Log Meal
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </motion.div>

        {Object.keys(grouped).length === 0 ? (
          <div className="glass-card rounded-2xl p-8 text-center">
            <p className="text-4xl mb-3">🍽️</p>
            <p className="text-muted-foreground text-sm">No meals logged yet</p>
            <p className="text-muted-foreground text-xs mt-1">Tap "Add" to log your first meal</p>
          </div>
        ) : (
          Object.entries(grouped).map(([date, dateMeals]) => (
            <div key={date} className="mb-6">
              <h3 className="text-sm font-semibold text-muted-foreground mb-3">{date}</h3>
              <div className="space-y-3">
                {dateMeals.map((m) => (
                  <MealCard
                    key={m.id}
                    name={m.meal_name}
                    type={m.meal_type}
                    calories={m.calories}
                    protein={m.protein}
                    carbs={m.carbs}
                    fat={m.fat}
                    onDelete={() => handleDelete(m.id)}
                  />
                ))}
              </div>
            </div>
          ))
        )}
      </div>
      <BottomNav />
    </div>
  );
}
