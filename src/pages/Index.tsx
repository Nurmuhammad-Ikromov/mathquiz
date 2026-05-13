import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import {
  GraduationCap,
  Users,
  Plus,
  Folder,
  BookOpen,
} from "lucide-react";
import { toast } from "sonner";

// 🔥 ADD THIS
import { signInWithPopup } from "firebase/auth";
import { auth, googleProvider } from "../firebase";

const Index = () => {
  const navigate = useNavigate();

  const [pin, setPin] = useState("");
  const [activeTab, setActiveTab] = useState("join");
  const [loggedIn, setLoggedIn] = useState(false);

  // 🔥 MODAL STATE
  const [showModal, setShowModal] = useState(false);

  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault();

    const cleaned = pin.trim();

    if (!/^\d{6}$/.test(cleaned)) {
      toast.error("PIN must be 6 digits");
      return;
    }

    navigate(`/play/${cleaned}`);
  };

  // 🔥 REAL GOOGLE LOGIN
  const handleGoogleLogin = async () => {
    if (!auth) {
      toast.error("Google login is not configured");
      return;
    }

    try {
      const result = await signInWithPopup(auth, googleProvider);

      console.log("User:", result.user);

      setLoggedIn(true);
      setShowModal(false);

      toast.success("Welcome " + result.user.displayName);
    } catch (err) {
      console.log(err);
      toast.error("Login failed");
    }
  };

  // LOGIN SCREEN
  if (!loggedIn) {
    return (
      <main className="min-h-screen bg-[image:var(--gradient-hero)] flex items-center justify-center p-6">

        {/* 🔥 MODAL */}
        {showModal && (
          <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
            <Card className="w-full max-w-sm p-6">

              <h2 className="text-xl font-bold mb-4">
                Sign in
              </h2>

              <Button
                onClick={handleGoogleLogin}
                className="w-full h-12 flex items-center gap-3"
              >
                <img src="https://www.svgrepo.com/show/475656/google-color.svg" className="w-5 h-5" />
                Continue with Google
              </Button>

              <Button
                variant="ghost"
                className="w-full mt-3"
                onClick={() => setShowModal(false)}
              >
                Cancel
              </Button>

            </Card>
          </div>
        )}

        <Card className="w-full max-w-md p-8 shadow-[var(--shadow-soft)] border-border/60">

          <div className="text-center mb-8">
            <h1 className="text-4xl font-bold mb-2">MathRush</h1>

            <p className="text-muted-foreground">
              Sign in with Google to continue
            </p>
          </div>

          {/* 🔥 OPEN MODAL INSTEAD OF DIRECT LOGIN */}
          <Button
            onClick={() => setShowModal(true)}
            className="w-full h-14 text-base flex items-center gap-3"
            size="lg"
          >
            <img
              src="https://www.svgrepo.com/show/475656/google-color.svg"
              alt="google"
              className="w-6 h-6"
            />

            Sign up with Google
          </Button>

          <div className="mt-6 text-center">
            <Button
              variant="ghost"
              onClick={() => setLoggedIn(true)}
            >
              Continue without account
            </Button>
          </div>

        </Card>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[image:var(--gradient-hero)] flex">

      {/* Sidebar */}
      <aside className="w-72 border-r border-border/50 bg-background/80 backdrop-blur p-6 flex flex-col">

        <div className="mb-10">
          <h1 className="text-3xl font-bold">MathRush</h1>

          <p className="text-sm text-muted-foreground mt-2">
            Live multiplayer math quiz
          </p>
        </div>

        <div className="space-y-3">

          <Button
            variant={activeTab === "join" ? "default" : "outline"}
            className="w-full justify-start h-12"
            onClick={() => setActiveTab("join")}
          >
            <Users className="mr-2 size-5" />
            Join
          </Button>

          <Button
            variant={activeTab === "tests" ? "default" : "outline"}
            className="w-full justify-start h-12"
            onClick={() => setActiveTab("tests")}
          >
            <GraduationCap className="mr-2 size-5" />
            My Tests
          </Button>

          <Button
            variant={activeTab === "prepare" ? "default" : "outline"}
            className="w-full justify-start h-12"
            onClick={() => setActiveTab("prepare")}
          >
            <BookOpen className="mr-2 size-5" />
            Prepare
          </Button>

        </div>

      </aside>

      {/* Main Content */}
      <section className="flex-1 px-6 py-12">

        <div className="max-w-4xl mx-auto">

          {/* JOIN */}
          {activeTab === "join" && (
            <Card className="p-8 shadow-[var(--shadow-soft)] border-border/60">

              <h2 className="text-3xl font-bold mb-6">
                Join Quiz
              </h2>

              <form onSubmit={handleJoin} className="space-y-4">

                <label className="text-sm font-medium">
                  Join with a PIN
                </label>

                <div className="flex gap-3">

                  <Input
                    inputMode="numeric"
                    maxLength={6}
                    placeholder="123456"
                    value={pin}
                    onChange={(e) =>
                      setPin(e.target.value.replace(/\D/g, ""))
                    }
                    className="h-14 text-2xl tracking-[0.4em] text-center font-mono"
                  />

                  <Button type="submit" size="lg" className="h-14 px-8">
                    <Users className="mr-1" /> Join
                  </Button>

                </div>

              </form>

            </Card>
          )}

          {/* TESTS */}
          {activeTab === "tests" && (
            <div className="grid md:grid-cols-2 gap-4">

              <Card
                onClick={() => navigate("/host/new")}
                className="p-6 cursor-pointer hover:border-foreground/30 transition-colors group"
              >
                <div className="flex items-start gap-4">

                  <div className="rounded-lg bg-secondary p-3 group-hover:bg-foreground group-hover:text-background transition-colors">
                    <Plus className="size-5" />
                  </div>

                  <div>
                    <h3 className="font-semibold text-lg">
                      Create Quiz
                    </h3>

                    <p className="text-sm text-muted-foreground mt-1">
                      Build a new math quiz.
                    </p>
                  </div>

                </div>
              </Card>

            </div>
          )}

          {/* PREPARE */}
          {activeTab === "prepare" && (
            <Card className="p-8 border-dashed border-2">

              <div className="flex flex-col items-center justify-center text-center py-10">

                <Folder className="size-16 mb-4 text-muted-foreground" />

                <h2 className="text-2xl font-bold">
                  Prepare Folder
                </h2>

                <p className="text-muted-foreground mt-2 max-w-md">
                  Papka tashlaganingizdan keyin shu yerga prepare section qo‘shiladi.
                </p>

              </div>

            </Card>
          )}

        </div>

      </section>

    </main>
  );
};

export default Index;
