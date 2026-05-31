import Joi from 'joi';

export const createArticleSchema = Joi.object({
  title: Joi.string().required(),
  content: Joi.string().required(),
  summary: Joi.string().allow('', null),
  coverImage: Joi.string().allow('', null),
  categoryId: Joi.number().integer().allow(null),
  tags: Joi.array().items(Joi.string()).default([])
});

export const updateArticleSchema = Joi.object({
  title: Joi.string(),
  content: Joi.string(),
  summary: Joi.string().allow('', null),
  coverImage: Joi.string().allow('', null),
  categoryId: Joi.number().integer().allow(null),
  tags: Joi.array().items(Joi.string()),
  status: Joi.string().valid('draft', 'published', 'archived')
});

export const getArticlesSchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(10),
  status: Joi.string().valid('draft', 'published', 'archived'),
  category: Joi.number().integer(),
  tag: Joi.string(),
  search: Joi.string(),
  sortBy: Joi.string().valid('publishedAt', 'createdAt', 'updatedAt').default('publishedAt'),
  order: Joi.string().valid('ASC', 'DESC').default('DESC')
});

export const createCategorySchema = Joi.object({
  name: Joi.string().required(),
  slug: Joi.string().required(),
  description: Joi.string().allow('', null)
});
