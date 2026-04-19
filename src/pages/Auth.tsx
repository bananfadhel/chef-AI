import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Leaf, Loader2 } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import heroFood from "@/assets/hero-food.jpg";

export default function Auth() {
  const navigate = useNavigate();
  const { signIn, signUp } = useAuth();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const isValidEmail = (value: string) => /\S+@\S+\.\S+/.test(value);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (mode === "signup") {
      if (!name.trim() || !email.trim() || !password) {
        setError("Please enter a name, email, and password");
        return;
      }
      if (!isValidEmail(email)) {
        setError("Please enter a valid email address");
        return;
      }
    } else {
      if (!email.trim() || !password) {
        setError("Please enter an email and password");
        return;
      }
      if (!isValidEmail(email)) {
        setError("Please enter a valid email address");
        return;
      }
    }

    if (mode === "signup" && password.length < 6) {
      setError("Password must be at least 6 characters");
      return;
    }

    setLoading(true);
    const { error: err } = mode === "signup"
      ? await signUp(email.trim().toLowerCase(), name.trim(), password)
      : await signIn(email.trim().toLowerCase(), password);
    setLoading(false);

    if (err) {
      setError(err);
      return;
    }

    navigate("/", { replace: true });
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <div className="flex-1 max-w-md mx-auto w-full px-4 py-8">
        <div className="relative h-44 rounded-2xl overflow-hidden mb-6">
          <img src={heroFood} alt="Healthy food" className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-background/95 to-transparent" />
          <div className="absolute bottom-4 left-4 flex items-center gap-2">
            <Leaf className="text-primary" size={28} />
            <h1 className="text-2xl font-bold text-foreground">NutriAI</h1>
          </div>
        </div>

        <Tabs value={mode} onValueChange={(v) => { setMode(v as any); setError(""); }} className="w-full">
          <TabsList className="grid w-full grid-cols-2 mb-6">
            <TabsTrigger value="login">Log In</TabsTrigger>
            <TabsTrigger value="signup">Sign Up</TabsTrigger>
          </TabsList>

          {(["login", "signup"] as const).map((m) => (
            <TabsContent key={m} value={m}>
              <motion.form
                key={m}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                onSubmit={handleSubmit}
                className="space-y-4"
              >
                <div>
                  <h2 className="text-xl font-bold text-foreground">
                    {m === "login" ? "Welcome back" : "Create your account"}
                  </h2>
                  <p className="text-sm text-muted-foreground">
                    {m === "login"
                      ? "Log in with your email and password"
                      : "Sign up with your name, email, and password"}
                  </p>
                </div>

                {m === "signup" && (
                  <div>
                    <Label htmlFor="name">Name</Label>
                    <Input
                      id="name"
                      autoComplete="name"
                      placeholder="Your full name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="mt-1"
                    />
                  </div>
                )}

                <div>
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="mt-1"
                  />
                </div>

                <div>
                  <Label htmlFor="password">Password</Label>
                  <Input
                    id="password"
                    type="password"
                    autoComplete={m === "login" ? "current-password" : "new-password"}
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="mt-1"
                  />
                </div>

                {error && (
                  <div className="p-3 rounded-lg bg-destructive/10 text-destructive text-sm">
                    {error}
                  </div>
                )}

                <Button
                  type="submit"
                  disabled={loading}
                  className="w-full gradient-green text-primary-foreground hover:opacity-90"
                >
                  {loading ? (
                    <><Loader2 size={16} className="mr-2 animate-spin" />Please wait...</>
                  ) : m === "login" ? "Log In" : "Create Account"}
                </Button>
              </motion.form>
            </TabsContent>
          ))}
        </Tabs>
      </div>
    </div>
  );
}
