import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateProductsAndCategories1798311216942
  implements MigrationInterface
{
  name = 'CreateProductsAndCategories1798311216942';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "categories" ("id" SERIAL NOT NULL, "uuid" uuid NOT NULL DEFAULT gen_random_uuid(), "name" character varying(120) NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "CHK_categories_name_not_blank" CHECK (char_length(btrim("name")) > 0), CONSTRAINT "PK_24dbc6126a28ff948da33e97d3b" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_categories_uuid" ON "categories"  ("uuid") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_categories_name" ON "categories"  ("name") `,
    );
    await queryRunner.query(
      `CREATE TABLE "products" ("id" SERIAL NOT NULL, "uuid" uuid NOT NULL DEFAULT gen_random_uuid(), "category_id" integer NOT NULL, "name" character varying(160) NOT NULL, "sku" character varying(64) NOT NULL, "cost" numeric(12,2) NOT NULL, "sale_price" numeric(12,2) NOT NULL, "target_margin" numeric(5,2) NOT NULL DEFAULT '0', "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "CHK_products_target_margin_non_negative" CHECK ("target_margin" >= 0), CONSTRAINT "CHK_products_sale_price_non_negative" CHECK ("sale_price" >= 0), CONSTRAINT "CHK_products_cost_non_negative" CHECK ("cost" >= 0), CONSTRAINT "CHK_products_sku_not_blank" CHECK (char_length(btrim("sku")) > 0), CONSTRAINT "CHK_products_name_not_blank" CHECK (char_length(btrim("name")) > 0), CONSTRAINT "PK_0806c755e0aca124e67c0cf6d7d" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_products_uuid" ON "products"  ("uuid") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_products_category_id" ON "products"  ("category_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_products_name" ON "products"  ("name") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_products_sku" ON "products"  ("sku") `,
    );
    await queryRunner.query(
      `ALTER TABLE "products" ADD CONSTRAINT "FK_9a5f6868c96e0069e699f33e124" FOREIGN KEY ("category_id") REFERENCES "categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "products" DROP CONSTRAINT "FK_9a5f6868c96e0069e699f33e124"`,
    );
    await queryRunner.query(`DROP INDEX "public"."UQ_products_sku"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_products_name"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_products_category_id"`);
    await queryRunner.query(`DROP INDEX "public"."UQ_products_uuid"`);
    await queryRunner.query(`DROP TABLE "products"`);
    await queryRunner.query(`DROP INDEX "public"."UQ_categories_name"`);
    await queryRunner.query(`DROP INDEX "public"."UQ_categories_uuid"`);
    await queryRunner.query(`DROP TABLE "categories"`);
  }
}
