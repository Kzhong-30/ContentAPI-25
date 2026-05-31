import { Router } from 'express';
import { getCategories, createCategory } from '../controllers/categoryController';
import { validate } from '../middleware/validate';
import { createCategorySchema } from '../validation/schemas';

const router = Router();

router.get('/', getCategories);
router.post('/', validate(createCategorySchema), createCategory);

export default router;
