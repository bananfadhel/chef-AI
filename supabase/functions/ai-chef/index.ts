import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { prompt, type, remainingCalories, goal } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY not configured");

    let systemPrompt = "";
    let userPrompt = "";

    if (type === "recipe") {
      systemPrompt = `You are a professional nutritionist and chef. Generate a recipe based on the user's request. You MUST respond with a tool call using the provide_recipe function.`;
      userPrompt = prompt;
    } else if (type === "meal-plan") {
      systemPrompt = `You are a professional nutritionist. Generate a full day meal plan (breakfast, lunch, dinner, 1-2 snacks) that fits within the remaining calories. You MUST respond with a tool call using the provide_meal_plan function. Goal: ${goal}. Each meal should be realistic and balanced.`;
      userPrompt = `Generate a meal plan for today. I have ${remainingCalories} calories remaining. My goal is to ${goal === "lose" ? "lose weight" : goal === "gain" ? "gain muscle" : "maintain weight"}.`;
    }

    const tools = type === "recipe"
      ? [
          {
            type: "function",
            function: {
              name: "provide_recipe",
              description: "Return a recipe with macros and instructions",
              parameters: {
                type: "object",
                properties: {
                  recipe: {
                    type: "object",
                    properties: {
                      name: { type: "string" },
                      calories: { type: "number" },
                      protein: { type: "number" },
                      carbs: { type: "number" },
                      fat: { type: "number" },
                      ingredients: { type: "array", items: { type: "string" } },
                      instructions: { type: "array", items: { type: "string" } },
                    },
                    required: ["name", "calories", "protein", "carbs", "fat", "ingredients", "instructions"],
                  },
                },
                required: ["recipe"],
              },
            },
          },
        ]
      : [
          {
            type: "function",
            function: {
              name: "provide_meal_plan",
              description: "Return a day meal plan",
              parameters: {
                type: "object",
                properties: {
                  meals: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        name: { type: "string" },
                        type: { type: "string", enum: ["breakfast", "lunch", "dinner", "snack"] },
                        calories: { type: "number" },
                        protein: { type: "number" },
                        carbs: { type: "number" },
                        fat: { type: "number" },
                      },
                      required: ["name", "type", "calories", "protein", "carbs", "fat"],
                    },
                  },
                },
                required: ["meals"],
              },
            },
          },
        ];

    const toolChoice = type === "recipe"
      ? { type: "function", function: { name: "provide_recipe" } }
      : { type: "function", function: { name: "provide_meal_plan" } };

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        tools,
        tool_choice: toolChoice,
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limited. Please try again in a moment." }), {
          status: 429,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "AI credits exhausted. Please add credits." }), {
          status: 402,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const t = await response.text();
      console.error("AI error:", response.status, t);
      throw new Error("AI gateway error");
    }

    const data = await response.json();
    const toolCall = data.choices?.[0]?.message?.tool_calls?.[0];
    if (!toolCall) throw new Error("No tool call in response");

    const parsed = JSON.parse(toolCall.function.arguments);

    // Fetch Unsplash image for recipe
    if (type === "recipe" && parsed.recipe?.name) {
      const UNSPLASH_KEY = Deno.env.get("UNSPLASH_ACCESS_KEY");
      if (UNSPLASH_KEY) {
        try {
          const query = encodeURIComponent(parsed.recipe.name + " food");
          const uRes = await fetch(
            `https://api.unsplash.com/search/photos?query=${query}&per_page=1&orientation=landscape`,
            { headers: { Authorization: `Client-ID ${UNSPLASH_KEY}` } }
          );
          if (uRes.ok) {
            const uData = await uRes.json();
            const photo = uData.results?.[0];
            if (photo) {
              parsed.recipe.image = photo.urls?.regular || photo.urls?.small;
              parsed.recipe.imageCredit = {
                name: photo.user?.name,
                link: photo.user?.links?.html,
              };
            }
          }
        } catch (e) {
          console.error("Unsplash fetch failed:", e);
        }
      }
    }

    return new Response(JSON.stringify(parsed), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("ai-chef error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
