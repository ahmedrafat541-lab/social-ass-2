import { Model, FilterQuery, UpdateQuery, QueryOptions, HydratedDocument } from "mongoose";

export class BaseRepository<T> {
  constructor(protected readonly model: Model<T>) {}

  async create(data: Partial<T>): Promise<HydratedDocument<T>> {
    return this.model.create(data);
  }

  async find(
    filter: FilterQuery<T> = {},
    projection?: any,
    options?: QueryOptions<T>
  ): Promise<HydratedDocument<T>[]> {
    return this.model.find(filter, projection, options);
  }

  async findOne(
    filter: FilterQuery<T>,
    projection?: any,
    options?: QueryOptions<T>
  ): Promise<HydratedDocument<T> | null> {
    return this.model.findOne(filter, projection, options);
  }

  async findById(
    id: string,
    projection?: any,
    options?: QueryOptions<T>
  ): Promise<HydratedDocument<T> | null> {
    return this.model.findById(id, projection, options);
  }

  async updateOne(filter: FilterQuery<T>, update: UpdateQuery<T>) {
    return this.model.updateOne(filter, update);
  }

  async findOneAndUpdate(
    filter: FilterQuery<T>,
    update: UpdateQuery<T>,
    options: QueryOptions<T> = { new: true }
  ): Promise<HydratedDocument<T> | null> {
    return this.model.findOneAndUpdate(filter, update, options);
  }

  async deleteOne(filter: FilterQuery<T>) {
    return this.model.deleteOne(filter);
  }

  async deleteMany(filter: FilterQuery<T>) {
    return this.model.deleteMany(filter);
  }

  async countDocuments(filter: FilterQuery<T> = {}): Promise<number> {
    return this.model.countDocuments(filter);
  }
}