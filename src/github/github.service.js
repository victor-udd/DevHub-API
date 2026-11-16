import githubClient from "./github.client.js";
import cache from "../utils/cache.js";
import { BadRequestError } from "../utils/errors.js";

const GITHUB_TTL_SECONDS = 300;

async function getActivity(username) {
  const name = username || process.env.GITHUB_USERNAME;
  if (!name) throw new BadRequestError("No GitHub username configured");

  const key = `github:activity:${name.toLowerCase()}`;
  const cached = await cache.getJSON(key);
  if (cached) return cached;

  const events = await githubClient.getPublicEvents(name);
  const result = {
    username: name,
    count: events.length,
    events: events.map((event) => ({
      type: event.type,
      repo: event.repo?.name,
      createdAt: event.created_at,
    })),
  };

  await cache.setJSON(key, result, GITHUB_TTL_SECONDS);
  return result;
}

export default { getActivity };
