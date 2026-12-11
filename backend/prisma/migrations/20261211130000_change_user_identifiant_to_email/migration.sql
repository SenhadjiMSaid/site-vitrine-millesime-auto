-- Rename the administrator identifier column without changing existing values.
ALTER TABLE "Users"
    RENAME COLUMN "identifiant" TO "email";

-- Widen the existing column to the maximum length declared by Prisma.
ALTER TABLE "Users"
    ALTER COLUMN "email" TYPE VARCHAR(254);

-- Keep the existing uniqueness constraint under the new column name.
ALTER INDEX "Users_identifiant_key"
    RENAME TO "Users_email_key";
