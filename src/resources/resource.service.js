import resourceRepository from "./resource.repository.js";
import AppError from "../utils/appError.js";

async function createResource({ title, url, tags }, userId) {
  return resourceRepository.create({ title, url, tags, user_id: userId });
}

async function getResources(query, userId) {
  const page = Number(query?.page) || 1;
  const limit = Number(query?.limit) || 10;
  const tags = query?.tags
    ? query.tags
        .split(",")
        .map((t) => t.trim().toLowerCase())
        .filter(Boolean)
    : [];

  const { resources, total } = await resourceRepository.findAll({
    userId,
    page,
    limit,
    search: query?.search,
    tags,
  });

  return {
    data: resources,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
}

async function deleteResource(id, userId) {
  const resource = await resourceRepository.findByIdForUser(Number(id), userId);
  if (!resource) throw new AppError("Resource not found", 404);
  await resourceRepository.deleteById(resource.id);
}

export default { createResource, getResources, deleteResource };
