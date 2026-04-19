import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { BottomNav } from "@/components/BottomNav";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { ChefHat, Flame, Beef, Wheat, Droplets, Loader2, Sparkles, Heart } from "lucide-react";
import { toast } from "sonner";

interface Recipe {
  name: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  ingredients: string[];
  instructions: string[];
  image?: string;
  imageCredit?: { name?: string; link?: string };
}

export default function AIChef() {
  const { user } = useAuth();
  const [prompt, setPrompt] = useState("");
  const [loading, setLoading] = useState(false);
  const [recipe, setRecipe] = useState<Recipe | null>(null);
  const [error, setError] = useState("");
  const [isFavorite, setIsFavorite] = useState(false);

  const handleGenerate = async () => {
    if (!prompt.trim()) return;
    setLoading(true);
    setError("");
    setRecipe(null);

    try {
      const { data, error: fnError } = await supabase.functions.invoke("ai-chef", {
        body: { prompt: prompt.trim(), type: "recipe" },
      });

      if (fnError) throw fnError;
      if (data?.error) throw new Error(data.error);
      setRecipe(data.recipe);
      await checkIfFavorite(data.recipe.name);
    } catch (e: any) {
      setError(e.message || "Failed to generate recipe. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const checkIfFavorite = async (recipeName: string) => {
    if (!user) return;
    const { data } = await supabase
      .from("favorite_recipes")
      .select("id")
      .eq("user_id", user.id)
      .eq("name", recipeName)
      .maybeSingle();
    setIsFavorite(!!data);
  };

  const toggleFavorite = async () => {
    if (!user || !recipe) return;

    if (isFavorite) {
      // Remove from favorites
      const { error } = await supabase
        .from("favorite_recipes")
        .delete()
        .eq("user_id", user.id)
        .eq("name", recipe.name);
      if (!error) {
        setIsFavorite(false);
        toast.success("Removed from favorites");
      }
    } else {
      // Add to favorites
      const { error } = await supabase
        .from("favorite_recipes")
        .insert({
          user_id: user.id,
          name: recipe.name,
          calories: recipe.calories,
          protein: recipe.protein,
          carbs: recipe.carbs,
          fat: recipe.fat,
          ingredients: recipe.ingredients,
          instructions: recipe.instructions,
          prep_time: null,
          image_url: recipe.image,
          image_credit: recipe.imageCredit,
        });
      if (!error) {
        setIsFavorite(true);
        toast.success("Added to favorites");
      }
    }
  };

  const suggestions = [
    "A sweet snack around 200 calories",
    "Lunch with rice and chicken, 400 cal",
    "High protein breakfast under 300 cal",
    "Quick dinner with pasta, 500 cal",
  ];

  return (
    <div className="min-h-screen bg-background pb-24">
      <div className="max-w-md mx-auto px-4 py-6">
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-full gradient-green flex items-center justify-center">
              <ChefHat size={20} className="text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-foreground">AI Chef</h1>
              <p className="text-sm text-muted-foreground">Describe your craving, get a recipe</p>
            </div>
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="mt-6">
          <Textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="e.g. A sweet snack around 200 calories..."
            className="min-h-[100px] resize-none"
          />
          <div className="flex flex-wrap gap-2 mt-3">
            {suggestions.map((s) => (
              <button
                key={s}
                onClick={() => setPrompt(s)}
                className="text-xs bg-accent text-accent-foreground rounded-full px-3 py-1.5 hover:bg-primary/10 transition-colors"
              >
                {s}
              </button>
            ))}
          </div>
          <Button
            onClick={handleGenerate}
            disabled={loading || !prompt.trim()}
            className="w-full mt-4 gradient-green text-primary-foreground hover:opacity-90"
          >
            {loading ? (
              <>
                <Loader2 size={16} className="mr-2 animate-spin" />
                Cooking up something...
              </>
            ) : (
              <>
                <Sparkles size={16} className="mr-2" />
                Generate Recipe
              </>
            )}
          </Button>
        </motion.div>

        {error && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-4 p-4 rounded-xl bg-destructive/10 text-destructive text-sm">
            {error}
          </motion.div>
        )}

        <AnimatePresence>
          {recipe && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="mt-6 space-y-4"
            >
              {/* Recipe Card */}
              <div className="glass-card rounded-2xl overflow-hidden">
                {recipe.image ? (
                  <div className="relative h-48 w-full overflow-hidden">
                    <img
                      src={recipe.image}
                      alt={recipe.name}
                      className="w-full h-full object-cover"
                      loading="lazy"
                    />
                    {recipe.imageCredit?.name && (
                      <a
                        href={recipe.imageCredit.link ?? "#"}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="absolute bottom-2 right-2 text-[10px] bg-background/70 text-foreground px-2 py-0.5 rounded-full backdrop-blur-sm"
                      >
                        📷 {recipe.imageCredit.name} / Unsplash
                      </a>
                    )}
                  </div>
                ) : (
                  <div className="h-40 gradient-green flex items-center justify-center">
                    <span className="text-6xl">🍽️</span>
                  </div>
                )}
                <div className="p-5">
                  <div className="flex items-center justify-between mb-3">
                    <h2 className="text-xl font-bold text-foreground">{recipe.name}</h2>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={toggleFavorite}
                      className="p-2 h-auto"
                    >
                      <Heart
                        size={20}
                        className={isFavorite ? "fill-red-500 text-red-500" : "text-muted-foreground"}
                      />
                    </Button>
                  </div>
                  <div className="flex items-center gap-4 mb-4">
                    <div className="flex items-center gap-1">
                      <Flame size={16} className="text-warning" />
                      <span className="text-sm font-semibold text-foreground">{recipe.calories} cal</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Beef size={14} className="text-destructive" />
                      <span className="text-xs text-muted-foreground">{recipe.protein}g protein</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Wheat size={14} className="text-warning" />
                      <span className="text-xs text-muted-foreground">{recipe.carbs}g carbs</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Droplets size={14} className="text-info" />
                      <span className="text-xs text-muted-foreground">{recipe.fat}g fat</span>
                    </div>
                  </div>

                  <h3 className="text-sm font-semibold text-foreground mb-2">Ingredients</h3>
                  <ul className="space-y-1 mb-4">
                    {recipe.ingredients.map((ing, i) => (
                      <li key={i} className="text-sm text-muted-foreground flex items-start gap-2">
                        <span className="text-primary mt-0.5">•</span> {ing}
                      </li>
                    ))}
                  </ul>

                  <h3 className="text-sm font-semibold text-foreground mb-2">Instructions</h3>
                  <ol className="space-y-2">
                    {recipe.instructions.map((step, i) => (
                      <li key={i} className="text-sm text-muted-foreground flex gap-3">
                        <span className="w-6 h-6 rounded-full gradient-green text-primary-foreground flex items-center justify-center text-xs font-bold shrink-0">
                          {i + 1}
                        </span>
                        <span>{step}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <BottomNav />
    </div>
  );
}
