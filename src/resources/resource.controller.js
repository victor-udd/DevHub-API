import resourceService from "./resource.service.js";

async function createResource(req, res, next) {
  try {
    const resource = await resourceService.createResource(
      req.body,
      req.user.userId
    );
    res.status(201).json(resource);
  } catch (err) {
    next(err);
  }
}

async function getResources(req, res, next) {
  try {
    const result = await resourceService.getResources(
      req.query,
      req.user.userId
    );
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

async function deleteResource(req, res, next) {
  try {
    await resourceService.deleteResource(req.params.id, req.user.userId);
    res.status(204).send();
  } catch (err) {
    next(err);
  }
}

export default { createResource, getResources, deleteResource };
