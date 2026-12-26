-- A concurrent account deletion can race another administrator's role change.
-- Use the same transaction-level lock as the command handler.
CREATE FUNCTION protect_last_admin() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF OLD.role = 'admin' AND NOT OLD.suspended AND
     (TG_OP = 'DELETE' OR NEW.role <> 'admin' OR NEW.suspended) THEN
    PERFORM pg_advisory_xact_lock(61374, 1);
    IF NOT EXISTS (
      SELECT 1 FROM users
      WHERE role = 'admin' AND email_verified AND NOT suspended AND id <> OLD.id
    ) THEN
      RAISE EXCEPTION 'LAST_ADMIN' USING ERRCODE = '23514';
    END IF;
  END IF;
  IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
  RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER last_admin_guard BEFORE UPDATE OR DELETE ON users
FOR EACH ROW EXECUTE FUNCTION protect_last_admin();
--> statement-breakpoint
-- Pair the session insert with the account row. If suspension won the race
-- the session cannot be created. If sign-in won, suspension revokes it.
CREATE FUNCTION require_active_user() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  PERFORM id FROM users WHERE id = NEW.user_id AND email_verified AND NOT suspended FOR SHARE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'INACTIVE_USER' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER active_session_guard BEFORE INSERT ON sessions
FOR EACH ROW EXECUTE FUNCTION require_active_user();
--> statement-breakpoint
-- Better Auth stores the account ID in pending password reset and account
-- deletion verification values. Its general-purpose table has no user FK.
CREATE FUNCTION erase_user_verifications() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  DELETE FROM verifications WHERE value = OLD.id;
  RETURN OLD;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER erase_verifications AFTER DELETE ON users
FOR EACH ROW EXECUTE FUNCTION erase_user_verifications();
