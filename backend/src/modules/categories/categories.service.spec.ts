import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { CategoriesService } from './categories.service.js';
import { Category } from './category.entity.js';

describe('CategoriesService', () => {
  let service: CategoriesService;
  const find = vi.fn();

  beforeEach(async () => {
    find.mockReset();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CategoriesService,
        {
          provide: getRepositoryToken(Category),
          useValue: { find },
        },
      ],
    }).compile();

    service = module.get(CategoriesService);
  });

  it('returns public category fields without internal ids', async () => {
    find.mockResolvedValue([
      {
        id: 1,
        uuid: '11111111-1111-4111-8111-111111111101',
        name: 'Almacén',
        createdAt: new Date('2026-01-01T00:00:00.000Z'),
        updatedAt: new Date('2026-01-02T00:00:00.000Z'),
      },
    ]);

    await expect(service.findAll()).resolves.toEqual({
      data: [
        {
          uuid: '11111111-1111-4111-8111-111111111101',
          name: 'Almacén',
          created_at: '2026-01-01T00:00:00.000Z',
          updated_at: '2026-01-02T00:00:00.000Z',
        },
      ],
    });
    expect(find).toHaveBeenCalledWith({
      order: { name: 'ASC', uuid: 'ASC' },
    });
  });
});
