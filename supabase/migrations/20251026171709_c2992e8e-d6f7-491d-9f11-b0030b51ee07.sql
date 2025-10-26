
-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create profiles table for additional user information
CREATE TABLE public.profiles (
  id UUID NOT NULL DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID NOT NULL UNIQUE,
  username TEXT,
  email TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create tags table for emotion tags
CREATE TABLE public.tags (
  id UUID NOT NULL DEFAULT uuid_generate_v4() PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  category TEXT NOT NULL DEFAULT 'custom',
  color TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create submissions table for situation submissions
CREATE TABLE public.submissions (
  id UUID NOT NULL DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID,
  situation_text TEXT NOT NULL,
  bot_response TEXT,
  bot_category TEXT CHECK (bot_category IN ('not_overreacting', 'slightly_overreacting', 'moderately_overreacting', 'definitely_overreacting', 'needs_context')),
  is_anonymous BOOLEAN NOT NULL DEFAULT true,
  allow_voting BOOLEAN NOT NULL DEFAULT false,
  is_published BOOLEAN NOT NULL DEFAULT false,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'submitted', 'processing', 'analyzed', 'published', 'flagged', 'archived', 'removed')),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create submission_tags junction table
CREATE TABLE public.submission_tags (
  id UUID NOT NULL DEFAULT uuid_generate_v4() PRIMARY KEY,
  submission_id UUID NOT NULL REFERENCES public.submissions(id) ON DELETE CASCADE,
  tag_id UUID NOT NULL REFERENCES public.tags(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(submission_id, tag_id)
);

-- Create votes table for crowd voting
CREATE TABLE public.votes (
  id UUID NOT NULL DEFAULT uuid_generate_v4() PRIMARY KEY,
  submission_id UUID NOT NULL REFERENCES public.submissions(id) ON DELETE CASCADE,
  user_id UUID,
  vote_type TEXT NOT NULL CHECK (vote_type IN ('not_overreacting', 'slightly_overreacting', 'moderately_overreacting', 'definitely_overreacting', 'needs_context')),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(submission_id, user_id)
);

-- Create indexes for better performance
CREATE INDEX idx_submissions_user_id ON public.submissions(user_id);
CREATE INDEX idx_submissions_status ON public.submissions(status);
CREATE INDEX idx_submissions_created_at ON public.submissions(created_at DESC);
CREATE INDEX idx_votes_submission_id ON public.votes(submission_id);
CREATE INDEX idx_submission_tags_submission_id ON public.submission_tags(submission_id);
CREATE INDEX idx_submission_tags_tag_id ON public.submission_tags(tag_id);

-- Enable Row Level Security
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.submission_tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.votes ENABLE ROW LEVEL SECURITY;

-- RLS Policies for profiles
CREATE POLICY "Profiles are viewable by everyone" 
  ON public.profiles FOR SELECT 
  USING (true);

CREATE POLICY "Users can insert their own profile" 
  ON public.profiles FOR INSERT 
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own profile" 
  ON public.profiles FOR UPDATE 
  USING (auth.uid() = user_id);

-- RLS Policies for tags (everyone can view, authenticated users can create)
CREATE POLICY "Tags are viewable by everyone" 
  ON public.tags FOR SELECT 
  USING (true);

CREATE POLICY "Authenticated users can create tags" 
  ON public.tags FOR INSERT 
  WITH CHECK (auth.uid() IS NOT NULL);

-- RLS Policies for submissions
CREATE POLICY "Published submissions are viewable by everyone" 
  ON public.submissions FOR SELECT 
  USING (is_published = true OR user_id = auth.uid());

CREATE POLICY "Users can insert their own submissions" 
  ON public.submissions FOR INSERT 
  WITH CHECK (user_id = auth.uid() OR user_id IS NULL);

CREATE POLICY "Users can update their own submissions" 
  ON public.submissions FOR UPDATE 
  USING (user_id = auth.uid() OR (user_id IS NULL AND is_anonymous = true));

CREATE POLICY "Users can delete their own submissions" 
  ON public.submissions FOR DELETE 
  USING (user_id = auth.uid());

-- RLS Policies for submission_tags
CREATE POLICY "Submission tags are viewable by everyone" 
  ON public.submission_tags FOR SELECT 
  USING (true);

CREATE POLICY "Users can manage tags for their submissions" 
  ON public.submission_tags FOR INSERT 
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.submissions 
      WHERE id = submission_id 
      AND (user_id = auth.uid() OR user_id IS NULL)
    )
  );

CREATE POLICY "Users can delete tags for their submissions" 
  ON public.submission_tags FOR DELETE 
  USING (
    EXISTS (
      SELECT 1 FROM public.submissions 
      WHERE id = submission_id 
      AND user_id = auth.uid()
    )
  );

-- RLS Policies for votes
CREATE POLICY "Votes are viewable by everyone" 
  ON public.votes FOR SELECT 
  USING (true);

CREATE POLICY "Users can vote on published submissions" 
  ON public.votes FOR INSERT 
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.submissions 
      WHERE id = submission_id 
      AND is_published = true 
      AND allow_voting = true
    )
  );

CREATE POLICY "Users can update their own votes" 
  ON public.votes FOR UPDATE 
  USING (user_id = auth.uid() OR user_id IS NULL);

CREATE POLICY "Users can delete their own votes" 
  ON public.votes FOR DELETE 
  USING (user_id = auth.uid());

-- Create function to update timestamps
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Create triggers for automatic timestamp updates
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_submissions_updated_at
  BEFORE UPDATE ON public.submissions
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Insert some default emotion tags
INSERT INTO public.tags (name, category, color) VALUES
  ('Angry', 'emotion', '#ef4444'),
  ('Sad', 'emotion', '#3b82f6'),
  ('Anxious', 'emotion', '#a855f7'),
  ('Happy', 'emotion', '#22c55e'),
  ('Confused', 'emotion', '#f59e0b'),
  ('Hurt', 'emotion', '#ec4899'),
  ('Frustrated', 'emotion', '#f97316'),
  ('Disappointed', 'emotion', '#6366f1'),
  ('Family', 'category', '#8b5cf6'),
  ('Relationship', 'category', '#ec4899'),
  ('Work', 'category', '#06b6d4'),
  ('Friends', 'category', '#10b981'),
  ('School', 'category', '#f59e0b');
