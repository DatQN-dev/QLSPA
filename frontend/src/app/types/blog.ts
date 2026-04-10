export type Blog = {
  ID: number;

  MA_BLOG: string;
  TIEU_DE: string;
  TOM_TAT?: string | null;
  NOI_DUNG: string;

  HINH_ANH_URL?: string | null;
  SLUG?: string | null;

  DANG_HIEN_THI: boolean;

  CREATED_AT?: string | null;
  UPDATED_AT?: string | null;
  DELETED_AT?: string | null;
};
