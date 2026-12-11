-- Rename the administrator column without changing existing values.
ALTER TABLE "Users"
    RENAME COLUMN "email" TO "identifiant";

-- Keep the existing uniqueness constraint under the new column name.
ALTER INDEX "Users_email_key"
    RENAME TO "Users_identifiant_key";
