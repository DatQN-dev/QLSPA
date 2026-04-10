import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Op } from 'sequelize';
import { SuKien } from 'src/models/su_kien.model';

@Injectable()
export class SuKienService {
  constructor(
    @InjectModel(SuKien)
    private readonly suKienModel: typeof SuKien,
  ) {}

  async paginate(
    filters: { search?: string },
    paging: { page: number; limit: number },
  ) {
    const { search } = filters;
    const { page, limit } = paging;

    const offset = (page - 1) * limit;
    const where: Record<string | symbol, any> = {};

    if (search?.trim()) {
      const kw = `%${search.trim()}%`;

      where[Op.or] = [
        { TEN_SU_KIEN: { [Op.iLike]: kw } },
        { MO_TA_NGAN: { [Op.iLike]: kw } },
        { DIA_DIEM: { [Op.iLike]: kw } },
      ];
    }

    const { rows, count } = await this.suKienModel.findAndCountAll({
      where,
      limit,
      offset,
      order: [['CREATED_AT', 'DESC']],
    });

    return {
      data: rows,
      meta: {
        totalItems: count,
        itemCount: rows.length,
        itemsPerPage: limit,
        totalPages: Math.max(1, Math.ceil(count / limit)),
        currentPage: page,
      },
    };
  }

  async create(data: any) {
    return await this.suKienModel.create(data);
  }

  async getById(id: number) {
    return await this.suKienModel.findByPk(id);
  }

  async update(id: number, data: any) {
    const suKien = await this.suKienModel.findByPk(id);

    if (!suKien) {
      return null;
    }

    await suKien.update(data);
    return suKien;
  }

  async remove(id: number) {
    const suKien = await this.suKienModel.findByPk(id);

    if (!suKien) {
      return null;
    }

    await suKien.destroy();
    return suKien;
  }
}
