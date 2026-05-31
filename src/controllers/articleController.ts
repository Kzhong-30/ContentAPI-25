import { Request, Response, NextFunction } from 'express';
import { Op, literal, Transaction } from 'sequelize';
import slugify from 'slugify';
import Article from '../models/Article';
import Category from '../models/Category';
import sequelize from '../config/database';
import { CreateArticleRequest, UpdateArticleRequest, GetArticlesQuery, ArticleStatus } from '../types';
import { AppError } from '../middleware/errorHandler';
import { sanitizeContent } from '../middleware/xssSanitizer';

const generateUniqueSlug = async (title: string, transaction?: Transaction): Promise<string> => {
  const baseSlug = slugify(title, { lower: true, strict: true });
  let slug = baseSlug;
  let count = 1;

  while (await Article.findOne({ where: { slug }, transaction })) {
    slug = `${baseSlug}-${count}`;
    count++;
  }

  return slug;
};

export const createArticle = async (req: Request<{}, {}, CreateArticleRequest>, res: Response, next: NextFunction) => {
  const transaction = await sequelize.transaction();
  
  try {
    const { title, content, summary, coverImage, categoryId, tags } = req.body;
    
    const slug = await generateUniqueSlug(title, transaction);
    const sanitizedContent = sanitizeContent(content);
    
    const article = await Article.create({
      title,
      slug,
      content: sanitizedContent,
      summary,
      coverImage,
      categoryId,
      tags: tags || [],
      status: 'draft' as ArticleStatus
    }, { transaction });
    
    await transaction.commit();
    
    return res.status(201).json({
      success: true,
      data: article
    });
  } catch (error) {
    await transaction.rollback();
    next(error);
  }
};

export const updateArticle = async (req: Request<{ id: string }, {}, UpdateArticleRequest>, res: Response, next: NextFunction) => {
  const transaction = await sequelize.transaction();
  
  try {
    const { id } = req.params;
    const updateData = req.body;
    
    const article = await Article.findByPk(id, { transaction });
    
    if (!article) {
      await transaction.rollback();
      return next(new AppError('Article not found', 404));
    }
    
    if (updateData.title && updateData.title !== article.title) {
      updateData.slug = await generateUniqueSlug(updateData.title, transaction);
    }
    
    if (updateData.status === 'published' && article.status !== 'published') {
      updateData.publishedAt = new Date();
    }
    
    if (updateData.status && updateData.status !== 'published' && article.status === 'published') {
      updateData.publishedAt = null;
    }
    
    if (updateData.content) {
      updateData.content = sanitizeContent(updateData.content);
    }
    
    await article.update(updateData, { transaction });
    await transaction.commit();
    
    return res.json({
      success: true,
      data: article
    });
  } catch (error) {
    await transaction.rollback();
    next(error);
  }
};

export const getArticles = async (req: Request<{}, {}, {}, GetArticlesQuery>, res: Response, next: NextFunction) => {
  try {
    const { page = 1, limit = 10, status, category, tag, search, sortBy = 'publishedAt', order = 'DESC' } = req.query;
    
    const offset = (page - 1) * limit;
    const where: any = {};
    
    if (status) {
      where.status = status;
    }
    
    if (category) {
      where.categoryId = category;
    }
    
    if (tag) {
      where[Op.and] = literal(`JSON_CONTAINS(tags, '${tag}')`);
    }
    
    if (search) {
      where[Op.or] = [
        { title: { [Op.like]: `%${search}%` } },
        { summary: { [Op.like]: `%${search}%` } }
      ];
    }
    
    const { count, rows } = await Article.findAndCountAll({
      where,
      include: [{ model: Category, as: 'category', attributes: ['id', 'name', 'slug'] }],
      limit,
      offset,
      order: [[sortBy, order]]
    });
    
    const totalPages = Math.ceil(count / limit);
    
    return res.json({
      success: true,
      data: rows,
      pagination: {
        total: count,
        page,
        limit,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1
      }
    });
  } catch (error) {
    next(error);
  }
};

export const getArticleBySlug = async (req: Request<{ slug: string }>, res: Response, next: NextFunction) => {
  try {
    const { slug } = req.params;
    
    const article = await Article.findOne({
      where: { slug },
      include: [{ model: Category, as: 'category', attributes: ['id', 'name', 'slug'] }]
    });
    
    if (!article) {
      return next(new AppError('Article not found', 404));
    }
    
    if (article.status === 'draft') {
      if (!req.user) {
        return next(new AppError('Draft articles require authentication', 401));
      }
    }
    
    return res.json({
      success: true,
      data: article
    });
  } catch (error) {
    next(error);
  }
};

export const deleteArticle = async (req: Request<{ id: string }>, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    
    const article = await Article.findByPk(id);
    
    if (!article) {
      return next(new AppError('Article not found', 404));
    }
    
    await article.update({ status: 'archived' as ArticleStatus });
    
    return res.json({
      success: true,
      message: 'Article archived successfully'
    });
  } catch (error) {
    next(error);
  }
};

export const publishArticle = async (req: Request<{ id: string }>, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    
    const article = await Article.findByPk(id);
    
    if (!article) {
      return next(new AppError('Article not found', 404));
    }
    
    await article.update({ 
      status: 'published' as ArticleStatus,
      publishedAt: new Date()
    });
    
    return res.json({
      success: true,
      data: article
    });
  } catch (error) {
    next(error);
  }
};

export const unpublishArticle = async (req: Request<{ id: string }>, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    
    const article = await Article.findByPk(id);
    
    if (!article) {
      return next(new AppError('Article not found', 404));
    }
    
    await article.update({ 
      status: 'draft' as ArticleStatus,
      publishedAt: null
    });
    
    return res.json({
      success: true,
      data: article
    });
  } catch (error) {
    next(error);
  }
};
