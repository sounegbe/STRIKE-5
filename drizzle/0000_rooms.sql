CREATE TABLE rooms (code TEXT PRIMARY KEY NOT NULL, owner TEXT NOT NULL, data TEXT NOT NULL, version INTEGER NOT NULL DEFAULT 0, expires INTEGER NOT NULL);
--> statement-breakpoint
CREATE INDEX rooms_owner_expiry ON rooms(owner, expires);
