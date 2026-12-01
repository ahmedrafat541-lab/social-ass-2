import { BaseRepository } from "../base.repository";
import { IPost, PostModel } from "../models/post.model";

export class PostRepository extends BaseRepository<IPost> {
  constructor() {
    super(PostModel);
  }
}

export const postRepository = new PostRepository();
