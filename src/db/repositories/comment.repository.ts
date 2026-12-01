import { BaseRepository } from "../base.repository";
import { IComment, CommentModel } from "../models/comment.model";

export class CommentRepository extends BaseRepository<IComment> {
  constructor() {
    super(CommentModel);
  }
}

export const commentRepository = new CommentRepository();
