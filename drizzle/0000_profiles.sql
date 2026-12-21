CREATE TABLE profiles (uid TEXT PRIMARY KEY, version INTEGER NOT NULL DEFAULT 0, body TEXT NOT NULL);
--> statement-breakpoint
CREATE TABLE passkeys (id TEXT PRIMARY KEY, uid TEXT NOT NULL, data TEXT NOT NULL);
--> statement-breakpoint
CREATE TABLE challenges (uid TEXT PRIMARY KEY, value TEXT NOT NULL, expires INTEGER NOT NULL);
--> statement-breakpoint
CREATE TABLE unlocks (token TEXT PRIMARY KEY,uid TEXT NOT NULL,expires INTEGER NOT NULL);
