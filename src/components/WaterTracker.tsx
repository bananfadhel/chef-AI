import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Droplets, Plus } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";

interface Props {
  goalMl: number;
  compact?: boolean;
}

export function WaterTracker({ goalMl, compact = false }: Props) {
  const { user } = useAuth();
  const [consumed, setConsumed] = useState(0);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    if (!user) return;
    const today = new Date().toISOString().split("T")[0];
    const { data } = await supabase
      .from("water_logs")
      .select("amount_ml")
      .eq("user_id", user.id)
      .gte("logged_at", today);
    setConsumed((data || []).reduce((s, r) => s + r.amount_ml, 0));
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, [user]);

  const addWater = async (ml: number) => {
    if (!user) return;
    const { error } = await supabase
      .from("water_logs")
      .insert({ user_id: user.id, amount_ml: ml });
    if (error) {
      toast.error("Couldn't log water");
      return;
    }
    setConsumed((c) => c + ml);
    toast.success(`+${ml}ml logged`);
  };

  const pct = Math.min(consumed / goalMl, 1);
  const remaining = Math.max(0, goalMl - consumed);

  return (
    <div className="glass-card rounded-2xl p-5">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Droplets size={18} className="text-info" />
          <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
            Water
          </h3>
        </div>
        <span className="text-xs text-muted-foreground">
          {consumed} / {goalMl}ml
        </span>
      </div>

      <div className="relative h-3 bg-muted rounded-full overflow-hidden mb-4">
        <motion.div
          className="absolute inset-y-0 left-0 rounded-full"
          style={{ background: "hsl(var(--info))" }}
          initial={{ width: 0 }}
          animate={{ width: `${pct * 100}%` }}
          transition={{ duration: 0.6, ease: "easeOut" }}
        />
      </div>

      {!compact && remaining > 0 && consumed < goalMl * 0.5 && (
        <p className="text-xs text-muted-foreground mb-3">
          💧 Stay hydrated — {remaining}ml to go
        </p>
      )}

      <div className="flex gap-2">
        {[250, 500, 1000].map((ml) => (
          <button
            key={ml}
            onClick={() => addWater(ml)}
            disabled={loading}
            className="flex-1 flex items-center justify-center gap-1 py-2 rounded-xl bg-secondary hover:bg-accent transition-colors text-sm font-medium text-foreground"
          >
            <Plus size={14} />
            {ml >= 1000 ? `${ml / 1000}L` : `${ml}ml`}
          </button>
        ))}
      </div>
    </div>
  );
}
