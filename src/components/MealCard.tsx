import { motion } from "framer-motion";
import { Flame, Beef, Wheat, Droplets } from "lucide-react";

interface MealCardProps {
  name: string;
  type: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  time?: string;
  onDelete?: () => void;
}

export function MealCard({ name, type, calories, protein, carbs, fat, time, onDelete }: MealCardProps) {
  const typeEmoji: Record<string, string> = {
    breakfast: "🌅",
    lunch: "☀️",
    dinner: "🌙",
    snack: "🍿",
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass-card rounded-xl p-4"
    >
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <span className="text-2xl">{typeEmoji[type] || "🍽️"}</span>
          <div>
            <h4 className="font-semibold text-foreground">{name}</h4>
            <p className="text-xs text-muted-foreground capitalize">{type}{time ? ` • ${time}` : ""}</p>
          </div>
        </div>
        {onDelete && (
          <button onClick={onDelete} className="text-muted-foreground hover:text-destructive transition-colors text-xs">
            ✕
          </button>
        )}
      </div>
      <div className="flex items-center gap-4 mt-3">
        <div className="flex items-center gap-1">
          <Flame size={14} className="text-warning" />
          <span className="text-xs font-medium text-foreground">{calories} cal</span>
        </div>
        <div className="flex items-center gap-1">
          <Beef size={14} className="text-destructive" />
          <span className="text-xs text-muted-foreground">{protein}g</span>
        </div>
        <div className="flex items-center gap-1">
          <Wheat size={14} className="text-warning" />
          <span className="text-xs text-muted-foreground">{carbs}g</span>
        </div>
        <div className="flex items-center gap-1">
          <Droplets size={14} className="text-info" />
          <span className="text-xs text-muted-foreground">{fat}g</span>
        </div>
      </div>
    </motion.div>
  );
}
