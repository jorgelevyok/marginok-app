import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Category } from '../categories/category.entity.js';

@Entity({ name: 'products' })
@Check('CHK_products_name_not_blank', `char_length(btrim("name")) > 0`)
@Check('CHK_products_sku_not_blank', `char_length(btrim("sku")) > 0`)
@Check('CHK_products_cost_non_negative', `"cost" >= 0`)
@Check('CHK_products_sale_price_non_negative', `"sale_price" >= 0`)
@Check('CHK_products_target_margin_non_negative', `"target_margin" >= 0`)
export class Product {
  @PrimaryGeneratedColumn({ type: 'integer' })
  id!: number;

  @Index('UQ_products_uuid', { unique: true })
  @Column({ type: 'uuid', default: () => 'gen_random_uuid()' })
  uuid!: string;

  @Index('IDX_products_category_id')
  @Column({ name: 'category_id', type: 'integer' })
  categoryId!: number;

  @ManyToOne(() => Category, {
    nullable: false,
    onDelete: 'RESTRICT',
    onUpdate: 'CASCADE',
  })
  @JoinColumn({ name: 'category_id', referencedColumnName: 'id' })
  category!: Category;

  @Index('IDX_products_name')
  @Column({ type: 'varchar', length: 160 })
  name!: string;

  @Index('UQ_products_sku', { unique: true })
  @Column({ type: 'varchar', length: 64 })
  sku!: string;

  @Column({ type: 'numeric', precision: 12, scale: 2 })
  cost!: string;

  @Column({ name: 'sale_price', type: 'numeric', precision: 12, scale: 2 })
  salePrice!: string;

  @Column({
    name: 'target_margin',
    type: 'numeric',
    precision: 5,
    scale: 2,
    default: 0,
  })
  targetMargin!: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;
}
