import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import Onboarding from "./Onboarding";
import { Loader2 } from "lucide-react";

export default function Index() {
  const navigate = useNavigate();
  const { user, loading } = useAuth();
  const [checking, setChecking] = useState(true);
  const [needsOnboarding, setNeedsOnboarding] = useState(false);

  useEffect(() => {
    if (loading) return;
    if (!user) {
      navigate("/auth", { replace: true });
      return;
    }
    checkProfile();
  }, [user, loading]);

  const checkProfile = async () => {
    if (!user) return;
    const { data } = await supabase
      .from("profiles")
      .select("daily_calories")
      .eq("user_id", user.id)
      .maybeSingle();

    if (data?.daily_calories) {
      navigate("/dashboard", { replace: true });
    } else {
      setNeedsOnboarding(true);
      setChecking(false);
    }
  };

  if (loading || checking) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="animate-spin text-primary" size={32} />
      </div>
    );
  }

  return needsOnboarding ? <Onboarding /> : null;
}
