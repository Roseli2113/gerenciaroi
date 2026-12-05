DROP POLICY "Service role can insert duplication logs" ON public.duplication_logs;
CREATE POLICY "Service role can insert duplication logs"
  ON public.duplication_logs FOR INSERT TO service_role
  WITH CHECK (true);
REVOKE INSERT ON public.duplication_logs FROM anon, authenticated;