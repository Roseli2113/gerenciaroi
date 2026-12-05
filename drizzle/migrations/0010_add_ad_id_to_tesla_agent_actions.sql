ALTER TABLE public.agent_actions ADD COLUMN ad_id text;
ALTER TABLE public.agent_actions ADD CONSTRAINT agent_actions_ad_id_format CHECK (ad_id IS NULL OR ad_id ~ '^[0-9]{5,25}$');
CREATE INDEX agent_actions_user_ad_id_idx ON public.agent_actions (user_id, ad_id) WHERE ad_id IS NOT NULL;