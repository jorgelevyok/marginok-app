import dataSource from '../data-source.js';
import { Category } from '../../modules/categories/category.entity.js';
import { Product } from '../../modules/products/product.entity.js';
import { CATEGORY_SEEDS, PRODUCT_SEEDS } from './catalog.seed-data.js';

async function seedCatalog(): Promise<void> {
  await dataSource.initialize();

  try {
    await dataSource.transaction(async (manager) => {
      const categories = manager.getRepository(Category);
      const products = manager.getRepository(Product);

      await categories.upsert(
        CATEGORY_SEEDS.map((category) => ({
          uuid: category.uuid,
          name: category.name,
        })),
        { conflictPaths: ['uuid'] },
      );

      const storedCategories = await categories.find();
      const categoryIdByUuid = new Map(
        storedCategories.map((category) => [category.uuid, category.id]),
      );

      const productRows = PRODUCT_SEEDS.map((product) => {
        const categoryId = categoryIdByUuid.get(product.categoryUuid);

        if (categoryId === undefined) {
          throw new Error(
            `Seed category UUID not found for product ${product.sku}: ${product.categoryUuid}`,
          );
        }

        return {
          uuid: product.uuid,
          categoryId,
          name: product.name,
          sku: product.sku,
          cost: product.cost,
          salePrice: product.salePrice,
          targetMargin: product.targetMargin,
        };
      });

      await products.upsert(productRows, { conflictPaths: ['uuid'] });
    });

    const categoryCount = await dataSource.getRepository(Category).count();
    const productCount = await dataSource.getRepository(Product).count();

    console.log(
      `Seed completed: ${categoryCount} categories, ${productCount} products.`,
    );
  } finally {
    await dataSource.destroy();
  }
}

await seedCatalog();
