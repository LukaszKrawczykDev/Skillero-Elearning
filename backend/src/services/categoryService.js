import prisma from '../config/prisma.js';

/**
 * Pobierz listę wszystkich kategorii
 * @returns {Array} - Lista kategorii z podkategoriami
 */
export async function getCategories() {
  const categories = await prisma.courseCategory.findMany({
    include: {
      subcategories: {
        select: {
          subcatId: true,
          name: true,
        },
        orderBy: {
          name: 'asc',
        },
      },
    },
    orderBy: {
      name: 'asc',
    },
  });

  return categories;
}

/**
 * Pobierz podkategorie dla danej kategorii
 * @param {number} categoryId - ID kategorii
 * @returns {Object} - Kategoria z podkategoriami
 */
export async function getSubcategoriesByCategory(categoryId) {
  const category = await prisma.courseCategory.findUnique({
    where: {
      categoryId: parseInt(categoryId),
    },
    include: {
      subcategories: {
        select: {
          subcatId: true,
          name: true,
          _count: {
            select: {
              courses: {
                where: {
                  status: 'published',
                },
              },
            },
          },
        },
        orderBy: {
          name: 'asc',
        },
      },
    },
  });

  if (!category) {
    const error = new Error('Kategoria nie została znaleziona');
    error.statusCode = 404;
    throw error;
  }

  // Przekształć dane, aby zwrócić liczbę kursów zamiast _count
  const subcategories = category.subcategories.map((subcat) => ({
    subcatId: subcat.subcatId,
    name: subcat.name,
    courseCount: subcat._count.courses,
  }));

  return {
    categoryId: category.categoryId,
    name: category.name,
    subcategories,
  };
}

