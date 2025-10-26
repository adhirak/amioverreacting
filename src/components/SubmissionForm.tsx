import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Sparkles, Send, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useQuery } from "@tanstack/react-query";

interface Tag {
  id: string;
  name: string;
  category: string;
  color: string | null;
}

interface SubmissionFormProps {
  onSubmissionComplete?: () => void;
}

export const SubmissionForm = ({ onSubmissionComplete }: SubmissionFormProps) => {
  const [situation, setSituation] = useState("");
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { data: tags = [] } = useQuery({
    queryKey: ["tags"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("tags")
        .select("*")
        .order("category", { ascending: true });

      if (error) throw error;
      return data as Tag[];
    },
  });

  const toggleTag = (tagId: string) => {
    setSelectedTags((prev) =>
      prev.includes(tagId) ? prev.filter((id) => id !== tagId) : [...prev, tagId]
    );
  };

  const handleSubmit = async () => {
    if (!situation.trim()) {
      toast.error("Please describe your situation");
      return;
    }

    setIsSubmitting(true);

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      // Create submission
      const { data: submission, error: submissionError } = await supabase
        .from("submissions")
        .insert({
          situation_text: situation,
          user_id: session?.user?.id || null,
          is_anonymous: !session?.user?.id,
          status: "submitted",
        })
        .select()
        .single();

      if (submissionError) throw submissionError;

      // Add tags
      if (selectedTags.length > 0) {
        const tagInserts = selectedTags.map((tagId) => ({
          submission_id: submission.id,
          tag_id: tagId,
        }));

        const { error: tagsError } = await supabase
          .from("submission_tags")
          .insert(tagInserts);

        if (tagsError) throw tagsError;
      }

      // Simulate bot response
      const botCategory = getBotCategory(situation);
      const botResponse = generateBotResponse(situation, botCategory);

      const { error: updateError } = await supabase
        .from("submissions")
        .update({
          bot_response: botResponse,
          bot_category: botCategory,
          status: "analyzed",
          is_published: true,
          allow_voting: true,
        })
        .eq("id", submission.id);

      if (updateError) throw updateError;

      toast.success("Submission analyzed!");
      setSituation("");
      setSelectedTags([]);
      onSubmissionComplete?.();
    } catch (error: any) {
      toast.error(error.message || "Failed to submit");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Card className="p-6 bg-gradient-card border-border/50 shadow-glow-primary animate-fade-in-up">
      <div className="space-y-4">
        <div className="flex items-center gap-2 mb-4">
          <Sparkles className="w-5 h-5 text-primary animate-glow-pulse" />
          <h2 className="text-2xl font-bold">What happened?</h2>
        </div>

        <Textarea
          placeholder="Describe your situation... Be honest, we won't judge (that's the bot's job 😉)"
          value={situation}
          onChange={(e) => setSituation(e.target.value)}
          className="min-h-[150px] resize-none bg-secondary/50 border-border/50 focus:border-primary transition-colors"
        />

        <div className="space-y-3">
          <p className="text-sm text-muted-foreground">Tag your emotions:</p>
          <div className="flex flex-wrap gap-2">
            {tags
              .filter((tag) => tag.category === "emotion")
              .map((tag) => (
                <Badge
                  key={tag.id}
                  variant={selectedTags.includes(tag.id) ? "default" : "outline"}
                  className="cursor-pointer hover:scale-105 transition-transform"
                  style={{
                    backgroundColor: selectedTags.includes(tag.id)
                      ? tag.color || undefined
                      : undefined,
                  }}
                  onClick={() => toggleTag(tag.id)}
                >
                  {tag.name}
                  {selectedTags.includes(tag.id) && (
                    <X className="w-3 h-3 ml-1" />
                  )}
                </Badge>
              ))}
          </div>

          <p className="text-sm text-muted-foreground mt-4">Category:</p>
          <div className="flex flex-wrap gap-2">
            {tags
              .filter((tag) => tag.category === "category")
              .map((tag) => (
                <Badge
                  key={tag.id}
                  variant={selectedTags.includes(tag.id) ? "default" : "outline"}
                  className="cursor-pointer hover:scale-105 transition-transform"
                  style={{
                    backgroundColor: selectedTags.includes(tag.id)
                      ? tag.color || undefined
                      : undefined,
                  }}
                  onClick={() => toggleTag(tag.id)}
                >
                  {tag.name}
                  {selectedTags.includes(tag.id) && (
                    <X className="w-3 h-3 ml-1" />
                  )}
                </Badge>
              ))}
          </div>
        </div>

        <Button
          onClick={handleSubmit}
          disabled={isSubmitting || !situation.trim()}
          className="w-full bg-gradient-primary hover:opacity-90 transition-opacity gap-2 shadow-glow-primary"
        >
          {isSubmitting ? (
            "Analyzing..."
          ) : (
            <>
              <Send className="w-4 h-4" />
              Submit & Get Feedback
            </>
          )}
        </Button>
      </div>
    </Card>
  );
};

// Helper functions for bot logic
function getBotCategory(situation: string): string {
  const text = situation.toLowerCase();

  if (
    text.includes("literally") ||
    text.includes("dying") ||
    text.includes("worst") ||
    text.includes("hate")
  ) {
    return "definitely_overreacting";
  } else if (
    text.includes("annoyed") ||
    text.includes("irritated") ||
    text.includes("frustrated")
  ) {
    return "slightly_overreacting";
  } else if (
    text.includes("upset") ||
    text.includes("hurt") ||
    text.includes("disappointed")
  ) {
    return "moderately_overreacting";
  } else if (text.length < 50) {
    return "needs_context";
  }

  return "not_overreacting";
}

function generateBotResponse(situation: string, category: string): string {
  const responses: Record<string, string[]> = {
    not_overreacting: [
      "Nah, you're totally justified here. Your feelings are valid! 💯",
      "This is a completely reasonable reaction. Stand your ground! 🎯",
      "You're not overreacting at all. This situation deserves your response! ✨",
    ],
    slightly_overreacting: [
      "Maybe dial it back just a tiny bit? But I get where you're coming from! 😅",
      "On a scale of 1-10, you're at about a 7 when this is a 5 situation. Still valid though! 🤷",
      "Your feelings are real, but the intensity might be a smidge high. Take a breath! 🌟",
    ],
    moderately_overreacting: [
      "Okay, let's pump the brakes a little. It's not THAT serious... or is it? 🤔",
      "You're entitled to your feelings, but this might deserve a 6 when you're giving it a 9. 📊",
      "Valid concerns, but maybe we're in theatrical territory here. 🎭",
    ],
    definitely_overreacting: [
      "Bestie... respectfully... you're spiraling. Take five deep breaths! 🌊",
      "On the overreaction scale, you're breaking the meter! But hey, we've all been there. 🎢",
      "This is giving main character energy in a background character situation. Let's recalibrate! ✨",
    ],
    needs_context: [
      "I need more details to make a judgment call here! Give me the full story. 📖",
      "This is too vague! What REALLY happened? Spill the tea! ☕",
      "Context is key! Can you elaborate on what went down? 🔍",
    ],
  };

  const categoryResponses = responses[category] || responses.needs_context;
  return categoryResponses[Math.floor(Math.random() * categoryResponses.length)];
}
