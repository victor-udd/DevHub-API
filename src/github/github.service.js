import githubClient from './github.client.js';
import cache from '../utils/cache.js';
import AppError from '../utils/appError.js';

const GITHUB_TTL_SECONDS = 300;

async function getActivity(username) {
  const name = username || process.env.GITHUB_USERNAME;
  if (!name) throw new AppError('No GitHub username configured', 400);

  const key = `github:activity:${name.toLowerCase()}`;
  const cached = await cache.getJSON(key);
  if (cached) return cached;

  const events = await githubClient.getPublicEvents(name);
  const result = {
    username: name,
    count: events.length,
    events: events.map((e) => ({ type: e.type, repo: e.repo?.name, createdAt: e.created_at })),
  };

  await cache.setJSON(key, result, GITHUB_TTL_SECONDS);
  return result;
}

export default { getActivity };