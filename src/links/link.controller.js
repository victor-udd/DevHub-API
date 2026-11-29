import linkService from "./link.service.js";

async function createLink(req, res, next) {
  try {
    const link = await linkService.createLink(req.body, req.user.userId);
    res.status(201).json(link);
  } catch (err) {
    next(err);
  }
}

async function redirectToOriginal(req, res, next) {
  try {
    const url = await linkService.resolveCode(req.params.code);
    res.redirect(302, url);
  } catch (err) {
    next(err);
  }
}

export default { createLink, redirectToOriginal };
