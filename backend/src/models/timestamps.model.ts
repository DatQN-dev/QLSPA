import { Column, Model, NotEmpty } from 'sequelize-typescript';

export class TimestampsModel extends Model {
  @NotEmpty
  @Column({
    field: 'LAST_UPDATED_BY',
  })
  lastUpdatedBy: number;

  @Column({
    field: 'DELETED_AT',
  })
  declare deletedAt?: Date;

  @Column({
    field: 'DELETED_BY',
  })
  declare deletedBy: number;
}
