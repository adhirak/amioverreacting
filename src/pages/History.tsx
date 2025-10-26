import { Navigation } from "@/components/Navigation";
import { SubmissionCard } from "@/components/SubmissionCard";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Loader2 } from "lucide-react";

export default function History() {
  const navigate = useNavigate();
  const [userId, setUserId] = useState<string | null>(null);

  useEffect(() => {
    const checkAuth = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        navigate("/auth");
      } else {
        setUserId(session.user.id);
      }
    };

    checkAuth();
  }, [navigate]);

  const { data: submissions = [], isLoading } = useQuery({
    queryKey: ["user-submissions", userId],
    queryFn: async () => {
      if (!userId) return [];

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
        .eq("user_id", userId)
        .order("created_at", { ascending: false });

      if (error) throw error;

      return data.map((submission) => ({
        ...submission,
        tags: submission.submission_tags
          .map((st: any) => st.tag)
          .filter(Boolean),
      }));
    },
    enabled: !!userId,
  });

  return (
    <div className="min-h-screen bg-gradient-hero">
      <Navigation />

      <main className="container mx-auto px-4 pt-24 pb-12">
        <div className="max-w-3xl mx-auto">
          <div className="mb-8 animate-fade-in-up">
            <h1 className="text-4xl font-bold mb-3 bg-gradient-primary bg-clip-text text-transparent">
              Your History
            </h1>
            <p className="text-muted-foreground text-lg">
              Review your past submissions and the bot's feedback
            </p>
          </div>

          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
          ) : (
            <div className="space-y-6">
              {submissions.length === 0 ? (
                <div className="text-center py-12">
                  <p className="text-muted-foreground">
                    No submissions yet. Start sharing your situations!
                  </p>
                </div>
              ) : (
                submissions.map((submission) => (
                  <SubmissionCard key={submission.id} submission={submission} />
                ))
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
