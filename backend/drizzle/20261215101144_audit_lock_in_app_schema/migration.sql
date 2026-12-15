-- The admin record's lock moves with its table (decision 0063); its triggers keep pointing at it.
ALTER FUNCTION public.audit_log_refuse_change() SET SCHEMA app;
