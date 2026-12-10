import * as commentService from './comment.service.js';

export async function list(req, res) {
  res.json({ data: await commentService.listComments(req.valid.params.id) });
}

export async function create(req, res) {
  const comment = await commentService.addComment(req.valid.params.id, req.valid.body, req.actor);
  res.status(201).json({ data: comment });
}
