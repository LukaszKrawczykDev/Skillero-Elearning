import * as categoryService from '../services/categoryService.js';

/**
 * GET /categories
 * Lista wszystkich kategorii
 */
export async function getCategories(req, res, next) {
  try {
    const categories = await categoryService.getCategories();
    res.status(200).json(categories);
  } catch (error) {
    next(error);
  }
}

/**
 * GET /categories/:categoryId/subcategories
 * Podkategorie dla danej kategorii
 */
export async function getSubcategoriesByCategory(req, res, next) {
  try {
    const { categoryId } = req.params;
    const result = await categoryService.getSubcategoriesByCategory(categoryId);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
}

