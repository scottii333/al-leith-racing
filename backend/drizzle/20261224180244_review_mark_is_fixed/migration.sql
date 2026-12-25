-- Whether an account is a store reviewer's is decided when it is made and never again (decision 0125), so what it made can never move from one group to the other.
CREATE FUNCTION app.review_mark_is_fixed() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'An account cannot become a review account, or stop being one' USING ERRCODE = 'check_violation', CONSTRAINT = 'profiles_review_mark_is_fixed';
END;
$$;
--> statement-breakpoint
CREATE TRIGGER profiles_review_mark_is_fixed BEFORE UPDATE ON app.profiles
  FOR EACH ROW WHEN (OLD.is_review IS DISTINCT FROM NEW.is_review) EXECUTE FUNCTION app.review_mark_is_fixed();
