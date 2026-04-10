import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Op } from 'sequelize';
import { Blog } from 'src/models/blog.model';

type PaginateFilters = {
  search?: string;
  visibleOnly?: boolean;
};

type PagingParams = {
  page: number;
  limit: number;
};

type CreateBlogData = {
  MA_BLOG: string;
  TIEU_DE: string;
  TOM_TAT?: string | null;
  NOI_DUNG: string;
  HINH_ANH_URL?: string | null;
  SLUG?: string | null;
  DANG_HIEN_THI?: boolean;
};

type UpdateBlogData = Partial<CreateBlogData>;

@Injectable()
export class BlogService {
  constructor(
    @InjectModel(Blog)
    private readonly blogModel: typeof Blog,
  ) {}

  async findAllPublic() {
    return await this.blogModel.findAll({
      where: {
        DANG_HIEN_THI: true,
      },
      order: [['CREATED_AT', 'DESC']],
    });
  }

  async getBySlug(slug: string) {
    return await this.blogModel.findOne({
      where: {
        SLUG: slug,
        DANG_HIEN_THI: true,
      },
    });
  }

  async paginate(filters: PaginateFilters, paging: PagingParams) {
    const { search, visibleOnly } = filters;
    const { page, limit } = paging;

    const offset = (page - 1) * limit;
    const where: Record<string | symbol, unknown> = {};

    if (typeof visibleOnly === 'boolean') {
      where.DANG_HIEN_THI = visibleOnly;
    }

    if (search?.trim()) {
      const kw = `%${search.trim()}%`;

      where[Op.or] = [
        { TIEU_DE: { [Op.iLike]: kw } },
        { MA_BLOG: { [Op.iLike]: kw } },
        { TOM_TAT: { [Op.iLike]: kw } },
        { SLUG: { [Op.iLike]: kw } },
        { HINH_ANH_URL: { [Op.iLike]: kw } },
      ];
    }

    const { rows, count } = await this.blogModel.findAndCountAll({
      where,
      limit,
      offset,
      order: [['ID', 'DESC']],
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

  async create(data: CreateBlogData) {
    const existedMaBlog = await this.blogModel.findOne({
      where: { MA_BLOG: data.MA_BLOG },
    });

    if (existedMaBlog) {
      throw new BadRequestException(`Mã blog ${data.MA_BLOG} đã tồn tại`);
    }

    if (data.SLUG) {
      const existedSlug = await this.blogModel.findOne({
        where: { SLUG: data.SLUG },
      });

      if (existedSlug) {
        throw new BadRequestException(`Slug ${data.SLUG} đã tồn tại`);
      }
    }

    return await this.blogModel.create({
      ...data,
      DANG_HIEN_THI: data.DANG_HIEN_THI ?? true,
    });
  }

  async getById(id: number) {
    return await this.blogModel.findByPk(id);
  }

  async update(id: number, data: UpdateBlogData) {
    const blog = await this.blogModel.findByPk(id);

    if (!blog) {
      return null;
    }

    if (data.MA_BLOG && data.MA_BLOG !== blog.MA_BLOG) {
      const existedMaBlog = await this.blogModel.findOne({
        where: {
          MA_BLOG: data.MA_BLOG,
          ID: { [Op.ne]: id },
        },
      });

      if (existedMaBlog) {
        throw new BadRequestException(`Mã blog ${data.MA_BLOG} đã tồn tại`);
      }
    }

    if (data.SLUG && data.SLUG !== blog.SLUG) {
      const existedSlug = await this.blogModel.findOne({
        where: {
          SLUG: data.SLUG,
          ID: { [Op.ne]: id },
        },
      });

      if (existedSlug) {
        throw new BadRequestException(`Slug ${data.SLUG} đã tồn tại`);
      }
    }

    await blog.update(data);
    return blog;
  }

  async remove(id: number) {
    const blog = await this.blogModel.findByPk(id);

    if (!blog) {
      return null;
    }

    await blog.destroy();
    return blog;
  }
}
