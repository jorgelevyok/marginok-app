import dataSource from '../data-source.js';
import { seedCatalog } from './seed-catalog.js';

async function runSeed(): Promise<void> {
  await dataSource.initialize();

  try {
    const { categoryCount, productCount } = await seedCatalog(dataSource);
    console.log(
      `Seed completed: ${categoryCount} categories, ${productCount} products.`,
    );
  } finally {
    await dataSource.destroy();
  }
}

await runSeed();
