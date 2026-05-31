import { Request, Response, NextFunction } from 'express';
import { literal } from 'sequelize';
import Category from '../models/Category';
import { CreateCategoryRequest } from '../types';
import { AppError } from '../middleware/errorHandler';

export const getCategories = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const categories = await Category.findAll({
      attributes: {
        include: [
          [
            literal(`(
              SELECT COUNT(*)
              FROM articles
              WHERE articles.category_id = Category.id
              AND articles.status = 'published'
            )`),
            'articleCount'
          ]
        ]
      }
    });
    
    return res.json({
      success: true,
      data: categories
    });
  } catch (error) {
    next(error);
  }
};

export const createCategory = async (req: Request<{}, {}, CreateCategoryRequest>, res: Response, next: NextFunction) => {
  try {
    const { name, slug, description } = req.body;
    
    const existingCategory = await Category.findOne({ where: { slug } });
    if (existingCategory) {
      return next(new AppError('Category with this slug already exists', 400));
    }
    
    const category = await Category.create({ name, slug, description });
    
    return res.status(201).json({
      success: true,
      data: category
    });
  } catch (error) {
    next(error);
  }
};
