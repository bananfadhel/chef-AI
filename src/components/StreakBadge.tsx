import { Flame } from "lucide-react";
import { motion } from "framer-motion";

interface Props {
  current: number;
}

export function StreakBadge({ current }: Props) {
  return (
    <motion.div
      initial={{ scale: 0.9, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-warning/10 border border-warning/30"
    >
      <Flame size={14} className="text-warning" />
      <span className="text-xs font-semibold text-warning">
        {current} day{current === 1 ? "" : "s"}
      </span>
    </motion.div>
  );
}
