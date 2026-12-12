import { spawnSync } from "node:child_process";
import net from "node:net";
import { config } from "dotenv";

config({ path: ".env.test" });

// CI provides its own Postgres/Redis service containers and runs migrations in
// the workflow, so there is nothing to prepare there.
if (process.env.CI) process.exit(0);

const canConnect = (host, port) =>
  new Promise((resolve) => {
    const socket = net.createConnection({ host, port });
    const finish = (reachable) => {
      socket.destroy();
      resolve(reachable);
    };
    socket.setTimeout(1000);
    socket.once("connect", () => finish(true));
    socket.once("timeout", () => finish(false));
    socket.once("error", () => finish(false));
  });

const dbHost = process.env.DB_HOST || "localhost";
const dbPort = Number(process.env.DB_PORT || 5432);
const redisUrl = new URL(process.env.REDIS_URL || "redis://localhost:6379/1");
const redisHost = redisUrl.hostname || "localhost";
const redisPort = Number(redisUrl.port || 6379);

const [dbUp, redisUp] = await Promise.all([
  canConnect(dbHost, dbPort),
  canConnect(redisHost, redisPort),
]);

if (!dbUp || !redisUp) {
  console.log("Starting throwaway Postgres and Redis for tests...");
  const started = spawnSync(
    "docker",
    ["compose", "-f", "docker-compose.test.yml", "up", "-d", "--wait"],
    { stdio: "inherit" }
  );
  if (started.error || started.status !== 0) {
    console.error(
      "Could not start the test services. Run `npm run test:up` manually, " +
        "or set CI=true if external services are already available."
    );
    process.exit(1);
  }
}

const migrated = spawnSync("npx", ["prisma", "migrate", "deploy"], {
  stdio: "inherit",
  env: { ...process.env, DOTENV_CONFIG_PATH: ".env.test" },
});
if (migrated.error || migrated.status !== 0) process.exit(1);
