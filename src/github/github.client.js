import {
  GitHubUserNotFoundError,
  ServiceUnavailableError,
  UpstreamError,
} from "../utils/errors.js";

const BASE = "https://api.github.com";
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function ghFetch(path, attempt = 0) {
  let res;
  try {
    res = await fetch(`${BASE}${path}`, {
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
        "X-GitHub-Api-Version": "2022-11-28",
        "User-Agent": "devhub-api",
      },
      signal: AbortSignal.timeout(8000),
    });
  } catch {
    throw new UpstreamError("Could not reach GitHub");
  }

  if (res.ok) return res.json();
  if (res.status === 404) throw new GitHubUserNotFoundError();

  // primary rate limit exhausted: retrying now is pointless
  if (res.status === 403 && res.headers.get("x-ratelimit-remaining") === "0") {
    throw new ServiceUnavailableError(
      "GitHub rate limit reached, try again later"
    );
  }

  // 429, secondary rate limits (403 + retry-after) and 5xx are worth retrying
  const retryAfter = Number(res.headers.get("retry-after"));
  const retryable =
    res.status === 429 ||
    res.status >= 500 ||
    (res.status === 403 && retryAfter);

  if (retryable && attempt < 3) {
    const delay = retryAfter
      ? Math.min(retryAfter * 1000, 5000)
      : 2 ** attempt * 500; // 0.5s, 1s, 2s
    await sleep(delay);
    return ghFetch(path, attempt + 1);
  }

  throw new UpstreamError("GitHub request failed");
}

async function getPublicEvents(username) {
  return ghFetch(
    `/users/${encodeURIComponent(username)}/events/public?per_page=30`
  );
}

export default { getPublicEvents };
