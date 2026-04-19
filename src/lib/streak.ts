import { supabase } from "@/integrations/supabase/client";

/** Update the daily login streak. Call on app load when a user is authenticated. */
export async function touchStreak(userId: string): Promise<{ current: number; longest: number }> {
  const today = new Date();
  const todayStr = today.toISOString().split("T")[0];

  const { data: existing } = await supabase
    .from("user_streaks")
    .select("*")
    .eq("user_id", userId)
    .maybeSingle();

  if (!existing) {
    await supabase.from("user_streaks").insert({
      user_id: userId,
      current_streak: 1,
      longest_streak: 1,
      last_active_date: todayStr,
    });
    return { current: 1, longest: 1 };
  }

  if (existing.last_active_date === todayStr) {
    return { current: existing.current_streak, longest: existing.longest_streak };
  }

  const last = existing.last_active_date ? new Date(existing.last_active_date) : null;
  let next = 1;
  if (last) {
    const diff = Math.floor((today.getTime() - last.getTime()) / 86_400_000);
    next = diff === 1 ? existing.current_streak + 1 : 1;
  }
  const longest = Math.max(existing.longest_streak, next);

  await supabase
    .from("user_streaks")
    .update({
      current_streak: next,
      longest_streak: longest,
      last_active_date: todayStr,
      updated_at: new Date().toISOString(),
    })
    .eq("user_id", userId);

  return { current: next, longest };
}

export async function getStreak(userId: string): Promise<{ current: number; longest: number }> {
  const { data } = await supabase
    .from("user_streaks")
    .select("current_streak, longest_streak")
    .eq("user_id", userId)
    .maybeSingle();
  return {
    current: data?.current_streak ?? 0,
    longest: data?.longest_streak ?? 0,
  };
}
