import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ThumbsUp, ThumbsDown, MessageCircle, Clock } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

interface Tag {
  id: string;
  name: string;
  color: string | null;
}

interface SubmissionCardProps {
  submission: {
    id: string;
    situation_text: string;
    bot_response: string | null;
    bot_category: string | null;
    created_at: string;
    tags?: Tag[];
  };
  showVoting?: boolean;
}

const categoryConfig: Record<
  string,
  { label: string; color: string; emoji: string }
> = {
  not_overreacting: {
    label: "Not Overreacting",
    color: "bg-success",
    emoji: "✅",
  },
  slightly_overreacting: {
    label: "Slightly Overreacting",
    color: "bg-info",
    emoji: "😅",
  },
  moderately_overreacting: {
    label: "Moderately Overreacting",
    color: "bg-warning",
    emoji: "🤔",
  },
  definitely_overreacting: {
    label: "Definitely Overreacting",
    color: "bg-danger",
    emoji: "🚨",
  },
  needs_context: {
    label: "Needs More Context",
    color: "bg-muted",
    emoji: "❓",
  },
};

export const SubmissionCard = ({
  submission,
  showVoting = false,
}: SubmissionCardProps) => {
  const config = submission.bot_category
    ? categoryConfig[submission.bot_category]
    : null;

  return (
    <Card className="p-6 bg-gradient-card border-border/50 hover:border-primary/50 transition-colors animate-fade-in-up">
      <div className="space-y-4">
        {/* Timestamp */}
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Clock className="w-4 h-4" />
          {formatDistanceToNow(new Date(submission.created_at), {
            addSuffix: true,
          })}
        </div>

        {/* Tags */}
        {submission.tags && submission.tags.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {submission.tags.map((tag) => (
              <Badge
                key={tag.id}
                variant="outline"
                style={{
                  borderColor: tag.color || undefined,
                  color: tag.color || undefined,
                }}
              >
                {tag.name}
              </Badge>
            ))}
          </div>
        )}

        {/* Situation */}
        <div className="space-y-2">
          <div className="flex items-start gap-3">
            <MessageCircle className="w-5 h-5 text-muted-foreground mt-1 flex-shrink-0" />
            <p className="text-foreground leading-relaxed">
              {submission.situation_text}
            </p>
          </div>
        </div>

        {/* Bot Response */}
        {submission.bot_response && config && (
          <div className="space-y-3 pt-4 border-t border-border/50">
            <div className="flex items-center gap-2">
              <Badge className={`${config.color} border-0`}>
                {config.emoji} {config.label}
              </Badge>
            </div>
            <div className="bg-secondary/50 rounded-lg p-4 border border-border/30">
              <p className="text-foreground/90 italic leading-relaxed">
                {submission.bot_response}
              </p>
            </div>
          </div>
        )}

        {/* Voting */}
        {showVoting && (
          <div className="flex items-center gap-2 pt-2">
            <Button variant="ghost" size="sm" className="gap-2">
              <ThumbsUp className="w-4 h-4" />
              <span className="text-sm">Agree</span>
            </Button>
            <Button variant="ghost" size="sm" className="gap-2">
              <ThumbsDown className="w-4 h-4" />
              <span className="text-sm">Disagree</span>
            </Button>
          </div>
        )}
      </div>
    </Card>
  );
};
