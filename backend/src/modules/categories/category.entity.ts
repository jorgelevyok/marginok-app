import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity({ name: 'categories' })
@Check('CHK_categories_name_not_blank', `char_length(btrim("name")) > 0`)
export class Category {
  @PrimaryGeneratedColumn({ type: 'integer' })
  id!: number;

  @Index('UQ_categories_uuid', { unique: true })
  @Column({ type: 'uuid', default: () => 'gen_random_uuid()' })
  uuid!: string;

  @Index('UQ_categories_name', { unique: true })
  @Column({ type: 'varchar', length: 120 })
  name!: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;
}
