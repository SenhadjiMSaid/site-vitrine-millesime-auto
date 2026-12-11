-- PostgreSQL unique expression index on a constant.
-- It permits the existing first row and rejects every second row,
-- including concurrent INSERT attempts, without modifying existing data.
CREATE UNIQUE INDEX "Users_singleton_key"
    ON "Users" ((TRUE));
