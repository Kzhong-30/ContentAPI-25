import { Router } from 'express';
import articleRoutes from './articles';
import categoryRoutes from './categories';

const router = Router();

router.use('/articles', articleRoutes);
router.use('/categories', categoryRoutes);

export default router;
