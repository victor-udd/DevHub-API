import githubService from "./github.service.js";

async function getActivity(req, res, next) {
  try {
    const result = await githubService.getActivity(req.query.username);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

export default { getActivity };
