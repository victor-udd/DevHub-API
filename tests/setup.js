import "dotenv/config";

// Safety net: the tests wipe tables, so refuse to run against anything that is
// not explicitly the test database.
if (
  !process.env.DATABASE_URL?.includes("devhub_test") ||
  process.env.DB_NAME !== "devhub_test"
) {
  throw new Error(
    "Refusing to run tests: DATABASE_URL and DB_NAME must point at devhub_test"
  );
}
