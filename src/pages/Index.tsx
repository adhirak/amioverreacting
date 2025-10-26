import { Navigation } from "@/components/Navigation";
import { SubmissionForm } from "@/components/SubmissionForm";
import { SubmissionCard } from "@/components/SubmissionCard";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Brain, Sparkles, Users, TrendingUp } from "lucide-react";

export default function Index() {
  const [refreshKey, setRefreshKey] = useState(0);

  const { data: latestSubmission } = useQuery({
    queryKey: ["latest-submission", refreshKey],
    queryFn: async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) return null;

      const { data, error } = await supabase
        .from("submissions")
        .select(
          `
          *,
          submission_tags (
            tag:tags (
              id,
              name,
              color
            )
          )
        `
        )
        .eq("user_id", session.user.id)
        .order("created_at", { ascending: false })
        .limit(1)
        .single();

      if (error) return null;

      return {
        ...data,
        tags: data.submission_tags.map((st: any) => st.tag).filter(Boolean),
      };
    },
  });

  const handleSubmissionComplete = () => {
    setRefreshKey((prev) => prev + 1);
  };

  return (
    <div className="min-h-screen bg-gradient-hero">
      <Navigation />

      <main className="container mx-auto px-4 pt-24 pb-12">
        <div className="max-w-3xl mx-auto">
          {/* Hero Section */}
          <div className="text-center mb-12 animate-fade-in-up">
            <div className="flex items-center justify-center gap-3 mb-4">
              <div className="p-4 rounded-2xl bg-gradient-primary shadow-glow-primary animate-float">
                <Brain className="w-12 h-12 text-primary-foreground" />
              </div>
            </div>
            <h1 className="text-5xl md:text-6xl font-bold mb-4 bg-gradient-primary bg-clip-text text-transparent">
              Am I Overreacting?
            </h1>
            <p className="text-xl text-muted-foreground mb-8">
              Get instant feedback on your emotional reactions. Our AI analyzes your
              situation and tells you if you're being dramatic... or totally
              justified! 🎭
            </p>

            {/* Stats */}
            <div className="grid grid-cols-3 gap-4 max-w-2xl mx-auto mb-8">
              <div className="p-4 rounded-lg bg-card/50 border border-border/30">
                <Sparkles className="w-6 h-6 text-primary mx-auto mb-2" />
                <p className="text-2xl font-bold">AI Powered</p>
                <p className="text-sm text-muted-foreground">Instant Analysis</p>
              </div>
              <div className="p-4 rounded-lg bg-card/50 border border-border/30">
                <Users className="w-6 h-6 text-accent mx-auto mb-2" />
                <p className="text-2xl font-bold">Anonymous</p>
                <p className="text-sm text-muted-foreground">Safe Space</p>
              </div>
              <div className="p-4 rounded-lg bg-card/50 border border-border/30">
                <TrendingUp className="w-6 h-6 text-success mx-auto mb-2" />
                <p className="text-2xl font-bold">Honest</p>
                <p className="text-sm text-muted-foreground">Real Feedback</p>
              </div>
            </div>
          </div>

          {/* Submission Form */}
          <SubmissionForm onSubmissionComplete={handleSubmissionComplete} />

          {/* Latest Result */}
          {latestSubmission && (
            <div className="mt-8">
              <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
                <Sparkles className="w-6 h-6 text-primary" />
                Your Latest Result
              </h2>
              <SubmissionCard submission={latestSubmission} />
            </div>
          )}

          {/* How It Works */}
          <div className="mt-16 p-8 rounded-2xl bg-card/30 border border-border/30">
            <h2 className="text-2xl font-bold mb-6 text-center">How It Works</h2>
            <div className="grid md:grid-cols-3 gap-6">
              <div className="text-center">
                <div className="w-12 h-12 rounded-full bg-primary/20 flex items-center justify-center mx-auto mb-3">
                  <span className="text-2xl font-bold text-primary">1</span>
                </div>
                <h3 className="font-semibold mb-2">Describe Your Situation</h3>
                <p className="text-sm text-muted-foreground">
                  Tell us what happened. Be as detailed (or dramatic) as you want!
                </p>
              </div>
              <div className="text-center">
                <div className="w-12 h-12 rounded-full bg-primary/20 flex items-center justify-center mx-auto mb-3">
                  <span className="text-2xl font-bold text-primary">2</span>
                </div>
                <h3 className="font-semibold mb-2">Tag Your Emotions</h3>
                <p className="text-sm text-muted-foreground">
                  Select tags that match how you're feeling about the situation
                </p>
              </div>
              <div className="text-center">
                <div className="w-12 h-12 rounded-full bg-primary/20 flex items-center justify-center mx-auto mb-3">
                  <span className="text-2xl font-bold text-primary">3</span>
                </div>
                <h3 className="font-semibold mb-2">Get Instant Feedback</h3>
                <p className="text-sm text-muted-foreground">
                  Our AI analyzes and gives you an honest verdict on your reaction
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
