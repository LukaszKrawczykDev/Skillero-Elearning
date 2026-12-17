import express from 'express';
import * as categoryController from '../controllers/categoryController.js';

const router = express.Router();

// GET /categories - Lista wszystkich kategorii
router.get('/', categoryController.getCategories);

// GET /categories/:categoryId/subcategories - Podkategorie dla danej kategorii
router.get('/:categoryId/subcategories', categoryController.getSubcategoriesByCategory);

export default router;

