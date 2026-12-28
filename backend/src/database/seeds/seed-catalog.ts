import type { DataSource } from 'typeorm';
import { Category } from '../../modules/categories/category.entity.js';
import { Product } from '../../modules/products/product.entity.js';
import { CATEGORY_SEEDS, PRODUCT_SEEDS } from './catalog.seed-data.js';

export async function seedCatalog(dataSource: DataSource): Promise<{
  categoryCount: number;
  productCount: number;
}> {
  await dataSource.transaction(async (manager) => {
    const categories = manager.getRepository(Category);
    const products = manager.getRepository(Product);

    for (const category of CATEGORY_SEEDS) {
      const existing = await categories.findOne({
        where: { uuid: category.uuid },
      });

      if (!existing) {
        await categories.save(
          categories.create({
            uuid: category.uuid,
            name: category.name,
          }),
        );
      }
    }

    const storedCategories = await categories.find();
    const categoryIdByUuid = new Map(
      storedCategories.map((category) => [category.uuid, category.id]),
    );

    for (const product of PRODUCT_SEEDS) {
      const existing = await products.findOne({
        where: { uuid: product.uuid },
      });

      if (existing) {
        continue;
      }

      const categoryId = categoryIdByUuid.get(product.categoryUuid);

      if (categoryId === undefined) {
        throw new Error(
          `Seed category UUID not found for product ${product.sku}: ${product.categoryUuid}`,
        );
      }

      await products.save(
        products.create({
          uuid: product.uuid,
          categoryId,
          name: product.name,
          sku: product.sku,
          cost: product.cost,
          salePrice: product.salePrice,
          targetMargin: product.targetMargin,
        }),
      );
    }
  });

  return {
    categoryCount: await dataSource.getRepository(Category).count(),
    productCount: await dataSource.getRepository(Product).count(),
  };
}
