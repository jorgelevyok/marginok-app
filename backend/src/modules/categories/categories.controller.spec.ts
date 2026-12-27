import { Test, TestingModule } from '@nestjs/testing';
import { CategoriesController } from './categories.controller.js';
import { CategoriesService } from './categories.service.js';

describe('CategoriesController', () => {
  let controller: CategoriesController;
  const findAll = vi.fn();

  beforeEach(async () => {
    findAll.mockReset();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [CategoriesController],
      providers: [
        {
          provide: CategoriesService,
          useValue: { findAll },
        },
      ],
    }).compile();

    controller = module.get(CategoriesController);
  });

  it('returns the category list from the service', async () => {
    const payload = {
      data: [
        {
          uuid: '11111111-1111-4111-8111-111111111101',
          name: 'Almacén',
          created_at: '2026-01-01T00:00:00.000Z',
          updated_at: '2026-01-02T00:00:00.000Z',
        },
      ],
    };
    findAll.mockResolvedValue(payload);

    await expect(controller.findAll()).resolves.toEqual(payload);
  });
});
