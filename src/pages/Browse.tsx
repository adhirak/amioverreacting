import { Navigation } from "@/components/Navigation";
import { SubmissionCard } from "@/components/SubmissionCard";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Loader2 } from "lucide-react";

export default function Browse() {
  const { data: submissions = [], isLoading } = useQuery({
    queryKey: ["public-submissions"],
    queryFn: async () => {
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
        .eq("is_published", true)
        .order("created_at", { ascending: false });

      if (error) throw error;

      return data.map((submission) => ({
        ...submission,
        tags: submission.submission_tags
          .map((st: any) => st.tag)
          .filter(Boolean),
      }));
    },
  });

  return (
    <div className="min-h-screen bg-gradient-hero">
      <Navigation />

      <main className="container mx-auto px-4 pt-24 pb-12">
        <div className="max-w-3xl mx-auto">
          <div className="mb-8 animate-fade-in-up">
            <h1 className="text-4xl font-bold mb-3 bg-gradient-primary bg-clip-text text-transparent">
              Community Feed
            </h1>
            <p className="text-muted-foreground text-lg">
              See what others are going through and vote on their situations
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
                    No submissions yet. Be the first to share!
                  </p>
                </div>
              ) : (
                submissions.map((submission) => (
                  <SubmissionCard
                    key={submission.id}
                    submission={submission}
                    showVoting={true}
                  />
                ))
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
