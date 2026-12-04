CREATE TABLE public.analyses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  feature_name text NOT NULL,
  feature_description text NOT NULL,
  jurisdiction_a text NOT NULL,
  jurisdiction_b text NOT NULL,
  provision_a text NOT NULL,
  provision_b text NOT NULL,
  supporting_docs jsonb NOT NULL DEFAULT '[]'::jsonb,
  result jsonb NOT NULL,
  stats jsonb NOT NULL DEFAULT '{}'::jsonb,
  parent_id uuid REFERENCES public.analyses(id) ON DELETE CASCADE,
  amendment jsonb,
  CONSTRAINT analyses_feature_name_len CHECK (char_length(feature_name) BETWEEN 1 AND 200),
  CONSTRAINT analyses_feature_description_len CHECK (char_length(feature_description) <= 6000),
  CONSTRAINT analyses_jurisdiction_len CHECK (char_length(jurisdiction_a) <= 200 AND char_length(jurisdiction_b) <= 200),
  CONSTRAINT analyses_provision_len CHECK (char_length(provision_a) <= 20000 AND char_length(provision_b) <= 20000),
  CONSTRAINT analyses_json_size CHECK (pg_column_size(result) <= 600000 AND pg_column_size(supporting_docs) <= 200000)
);

CREATE INDEX analyses_created_at_idx ON public.analyses (created_at DESC);
CREATE INDEX analyses_parent_id_idx ON public.analyses (parent_id);

GRANT SELECT, INSERT ON public.analyses TO anon, authenticated;
GRANT ALL ON public.analyses TO service_role;

ALTER TABLE public.analyses ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read analyses" ON public.analyses
  FOR SELECT TO anon, authenticated USING (true);

CREATE POLICY "Anyone can add analyses" ON public.analyses
  FOR INSERT TO anon, authenticated WITH CHECK (true);