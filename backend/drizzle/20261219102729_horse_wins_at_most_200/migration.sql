-- A horse keeps at most 200 wins in a trainer's record (decision 0088). A table check cannot count rows, so a trigger does, and refuses with the same kind of error a check gives.
CREATE FUNCTION app.horse_wins_at_most_200() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  -- The lock on the horse makes two wins added at the same moment count one after the other.
  PERFORM 1 FROM app.horses WHERE id = NEW.horse_id FOR NO KEY UPDATE;
  IF (SELECT count(*) FROM app.horse_wins WHERE horse_id = NEW.horse_id AND deleted_at IS NULL AND id <> NEW.id) >= 200 THEN
    RAISE EXCEPTION 'A horse has at most 200 wins' USING ERRCODE = 'check_violation', CONSTRAINT = 'horse_wins_at_most_200';
  END IF;
  RETURN NEW;
END;
$$;
--> statement-breakpoint
-- Adding a win, or bringing a removed one back, is what can pass the limit.
CREATE TRIGGER horse_wins_at_most_200_insert BEFORE INSERT ON app.horse_wins
  FOR EACH ROW WHEN (NEW.deleted_at IS NULL) EXECUTE FUNCTION app.horse_wins_at_most_200();
--> statement-breakpoint
CREATE TRIGGER horse_wins_at_most_200_restore BEFORE UPDATE OF deleted_at ON app.horse_wins
  FOR EACH ROW WHEN (OLD.deleted_at IS NOT NULL AND NEW.deleted_at IS NULL) EXECUTE FUNCTION app.horse_wins_at_most_200();
