-- Gym Class coach settings an educator sets for their students (lib/gym.js).
CREATE TABLE IF NOT EXISTS "gymCoach" (
  id TEXT PRIMARY KEY,
  "educatorId" TEXT NOT NULL UNIQUE REFERENCES "user"(id) ON DELETE CASCADE,
  settings TEXT NOT NULL,
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
