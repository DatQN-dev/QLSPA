import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Op } from 'sequelize';
import { CreateLienHeDto } from './dto/create-lien-he.dto';
import { SearchLienHeDto } from './dto/search-lien-he.dto';
import { LienHe } from 'src/models/lien_he.model';

@Injectable()
export class LienHeService {
  constructor(
    @InjectModel(LienHe)
    private readonly lienHeModel: typeof LienHe,
  ) {}

  async create(createLienHeDto: CreateLienHeDto) {
    const created = await this.lienHeModel.create({
      HO_TEN: String(createLienHeDto.HO_TEN).trim(),
      EMAIL: String(createLienHeDto.EMAIL).trim(),
      SO_DIEN_THOAI: createLienHeDto.SO_DIEN_THOAI
        ? String(createLienHeDto.SO_DIEN_THOAI).trim()
        : null,
      TIEU_DE: createLienHeDto.TIEU_DE
        ? String(createLienHeDto.TIEU_DE).trim()
        : null,
      NOI_DUNG: String(createLienHeDto.NOI_DUNG).trim(),
      DA_DOC: false,
    });

    return {
      message: 'Gửi liên hệ thành công',
      data: created,
    };
  }

  async paginate(query: SearchLienHeDto) {
    const keyword = String(query?.keyword || '').trim();
    const page = Number(query?.page) > 0 ? Number(query.page) : 1;
    const limit = Number(query?.limit) > 0 ? Number(query.limit) : 5;
    const daDoc = query?.DA_DOC;

    const offset = (page - 1) * limit;
    const where: Record<string | symbol, any> = {};

    if (daDoc !== undefined && daDoc !== '') {
      if (String(daDoc) === 'true') {
        where.DA_DOC = true;
      } else if (String(daDoc) === 'false') {
        where.DA_DOC = false;
      }
    }

    if (keyword) {
      const kw = `%${keyword}%`;

      where[Op.or] = [
        { HO_TEN: { [Op.iLike]: kw } },
        { EMAIL: { [Op.iLike]: kw } },
        { SO_DIEN_THOAI: { [Op.iLike]: kw } },
        { TIEU_DE: { [Op.iLike]: kw } },
        { NOI_DUNG: { [Op.iLike]: kw } },
      ];
    }

    const { rows, count } = await this.lienHeModel.findAndCountAll({
      where,
      limit,
      offset,
      order: [['createdAt', 'DESC']],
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

  async findOne(id: number) {
    const item = await this.lienHeModel.findByPk(id);

    if (!item) {
      throw new NotFoundException('Không tìm thấy liên hệ');
    }

    return {
      data: item,
    };
  }

  async unreadCount() {
    const count = await this.lienHeModel.count({
      where: { DA_DOC: false },
    });

    return { count };
  }

  async markAsRead(id: number) {
    const item = await this.lienHeModel.findByPk(id);

    if (!item) {
      throw new NotFoundException('Không tìm thấy liên hệ');
    }

    item.DA_DOC = true;
    await item.save();

    return {
      message: 'Đã đánh dấu đã đọc',
      data: item,
    };
  }
}
