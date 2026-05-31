import { Router } from 'express';
import {
  createArticle,
  updateArticle,
  getArticles,
  getArticleBySlug,
  deleteArticle,
  publishArticle,
  unpublishArticle
} from '../controllers/articleController';
import { validate } from '../middleware/validate';
import { optionalAuthenticate } from '../middleware/auth';
import { createArticleSchema, updateArticleSchema, getArticlesSchema } from '../validation/schemas';

const router = Router();

router.post('/', validate(createArticleSchema), createArticle);
router.put('/:id', validate(updateArticleSchema), updateArticle);
router.get('/', validate(getArticlesSchema, 'query'), getArticles);
router.get('/:slug', optionalAuthenticate, getArticleBySlug);
router.delete('/:id', deleteArticle);
router.post('/:id/publish', publishArticle);
router.post('/:id/unpublish', unpublishArticle);

export default router;
