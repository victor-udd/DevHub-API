-- Invalidate existing plaintext refresh tokens. The application now stores
-- SHA-256 hashes of refresh tokens in "refresh_tokens"."token"; any row left
-- from before this migration holds a usable token in plain text, so all such
-- sessions are revoked and users must log in again.
DELETE FROM "refresh_tokens";
