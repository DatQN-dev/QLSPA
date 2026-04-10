import {
  Table,
  Column,
  Model,
  DataType,
  PrimaryKey,
  AutoIncrement,
  Default,
} from 'sequelize-typescript';

@Table({ tableName: 'LIEN_HE', timestamps: true })
export class LienHe extends Model {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.INTEGER)
  declare ID: number;

  @Column({ type: DataType.STRING, allowNull: false })
  declare HO_TEN: string;

  @Column({ type: DataType.STRING, allowNull: false })
  declare EMAIL: string;

  @Column({ type: DataType.STRING, allowNull: true })
  declare SO_DIEN_THOAI: string | null;

  @Column({ type: DataType.STRING, allowNull: true })
  declare TIEU_DE: string | null;

  @Column({ type: DataType.TEXT, allowNull: false })
  declare NOI_DUNG: string;

  @Default(false)
  @Column({ type: DataType.BOOLEAN })
  declare DA_DOC: boolean;
}
