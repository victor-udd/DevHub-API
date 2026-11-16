import resourceRepository from "./resource.repository.js";
import cache, { TTL_SECONDS } from "../utils/cache.js";
import { ResourceNotFoundError } from "../utils/errors.js";

async function createResource({ title, url, tags }, userId) {
  const resource = await resourceRepository.create({
    title,
    url,
    tags,
    user_id: userId,
  });
  await cache.deleteByPrefix(`resources:${userId}:`);
  return resource;
}

async function getResources(query, userId) {
  const page = Number(query?.page) || 1;
  const limit = Number(query?.limit) || 10;
  const tags = query?.tags
    ? query.tags
        .split(",")
        .map((tag) => tag.trim().toLowerCase())
        .filter(Boolean)
    : [];

  const cacheKey = `resources:${userId}:list:${page}:${limit}:${(
    query?.search ?? ""
  ).toLowerCase()}:${tags.join(",")}`;
  const cached = await cache.getJSON(cacheKey);
  if (cached) return cached;

  const { resources, total } = await resourceRepository.findAll({
    userId,
    page,
    limit,
    search: query?.search,
    tags,
  });

  const result = {
    data: resources,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };

  await cache.setJSON(cacheKey, result, TTL_SECONDS);
  return result;
}

async function deleteResource(id, userId) {
  const resource = await resourceRepository.findByIdForUser(Number(id), userId);
  if (!resource) throw new ResourceNotFoundError();
  await resourceRepository.deleteById(resource.id);
  await cache.deleteByPrefix(`resources:${userId}:`);
}

export default { createResource, getResources, deleteResource };
