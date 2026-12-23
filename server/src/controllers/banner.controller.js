import { z } from 'zod';
import { query, updateById, toId } from '../utils/db.js';
import { HttpError } from '../utils/httpError.js';
import { ok, asyncHandler } from '../utils/response.js';
import { saveDataUri } from '../utils/file.js';

let ensurePromise = null;

/** Đảm bảo bảng dbo.Banners tồn tại và có dữ liệu mẫu ban đầu. */
export async function ensureBannersTable() {
  if (!ensurePromise) {
    ensurePromise = query(`
      IF OBJECT_ID('dbo.Banners', 'U') IS NULL
      BEGIN
        CREATE TABLE dbo.Banners (
          BannerId    INT IDENTITY(1,1) PRIMARY KEY,
          Title       NVARCHAR(200) NOT NULL,
          ImageUrl    NVARCHAR(MAX) NOT NULL,
          LinkUrl     NVARCHAR(500) NULL,
          CouponCode  VARCHAR(50)   NULL,
          StartAt     DATETIME2     NULL,
          EndAt       DATETIME2     NULL,
          SortOrder   INT           NOT NULL DEFAULT 0,
          IsActive    BIT           NOT NULL DEFAULT 1,
          CreatedAt   DATETIME2     NOT NULL DEFAULT SYSUTCDATETIME()
        );

        INSERT INTO dbo.Banners (Title, ImageUrl, LinkUrl, CouponCode, SortOrder, IsActive)
        VALUES (
          N'Ưu đãi điện ảnh - Khám phá phim hot cuối tuần',
          N'/sample-promo-banner.png',
          N'/',
          NULL,
          1,
          1
        );
      END
    `).catch((err) => {
      ensurePromise = null;
      throw err;
    });
  }
  return ensurePromise;
}

const optionalDate = z
  .string()
  .nullable()
  .optional()
  .refine((v) => !v || !Number.isNaN(Date.parse(v)), 'Ngày giờ không hợp lệ');

export const bannerSchema = z
  .object({
    title: z.string().trim().min(1, 'Nhập tiêu đề banner').max(200, 'Tiêu đề tối đa 200 ký tự'),
    imageUrl: z.string().trim().min(1, 'Chọn ảnh banner'),
    linkUrl: z.string().trim().max(500).nullable().optional(),
    couponCode: z.string().trim().max(50).nullable().optional(),
    startAt: optionalDate,
    endAt: optionalDate,
    sortOrder: z.number().int().min(0).default(0),
    isActive: z.boolean().default(true),
  })
  .refine((b) => !b.startAt || !b.endAt || new Date(b.endAt) > new Date(b.startAt), {
    message: 'Thời gian kết thúc phải sau thời gian bắt đầu',
    path: ['endAt'],
  });

export const bannerUpdateSchema = z
  .object({
    title: z.string().trim().min(1, 'Nhập tiêu đề banner').max(200, 'Tiêu đề tối đa 200 ký tự').optional(),
    imageUrl: z.string().trim().min(1, 'Chọn ảnh banner').optional(),
    linkUrl: z.string().trim().max(500).nullable().optional(),
    couponCode: z.string().trim().max(50).nullable().optional(),
    startAt: optionalDate,
    endAt: optionalDate,
    sortOrder: z.number().int().min(0).optional(),
    isActive: z.boolean().optional(),
  })
  .refine((b) => !b.startAt || !b.endAt || new Date(b.endAt) > new Date(b.startAt), {
    message: 'Thời gian kết thúc phải sau thời gian bắt đầu',
    path: ['endAt'],
  });

const BANNER_FIELDS = {
  title: 'Title',
  imageUrl: 'ImageUrl',
  linkUrl: 'LinkUrl',
  couponCode: 'CouponCode',
  startAt: 'StartAt',
  endAt: 'EndAt',
  sortOrder: 'SortOrder',
  isActive: 'IsActive',
};

function parseDateOrNull(val) {
  if (val === undefined) return undefined;
  if (val === null || val === '') return null;
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) throw new HttpError(400, 'Ngày giờ không hợp lệ');
  return d;
}

/** Public: lấy danh sách banner đang hoạt động theo lịch hiển thị. */
export const listActiveBanners = asyncHandler(async (req, res) => {
  await ensureBannersTable();
  const rows = await query(`
    SELECT BannerId, Title, ImageUrl, LinkUrl, CouponCode, StartAt, EndAt, SortOrder
    FROM dbo.Banners
    WHERE IsActive = 1
      AND (StartAt IS NULL OR StartAt <= SYSUTCDATETIME())
      AND (EndAt IS NULL OR EndAt >= SYSUTCDATETIME())
    ORDER BY SortOrder ASC, BannerId DESC
  `);
  ok(res, rows);
});

/** Admin: lấy toàn bộ banner. */
export const adminListBanners = asyncHandler(async (req, res) => {
  await ensureBannersTable();
  const rows = await query('SELECT * FROM dbo.Banners ORDER BY SortOrder ASC, BannerId DESC');
  ok(res, rows);
});

/** Admin: tạo banner mới. */
export const createBanner = asyncHandler(async (req, res) => {
  await ensureBannersTable();
  const b = req.body;
  const imageUrl = saveDataUri(b.imageUrl) ?? b.imageUrl;
  const [row] = await query(
    `INSERT INTO dbo.Banners (Title, ImageUrl, LinkUrl, CouponCode, StartAt, EndAt, SortOrder, IsActive)
     OUTPUT INSERTED.*
     VALUES (@Title, @ImageUrl, @LinkUrl, @CouponCode, @StartAt, @EndAt, @SortOrder, @IsActive)`,
    {
      Title: b.title.trim(),
      ImageUrl: imageUrl,
      LinkUrl: b.linkUrl?.trim() || null,
      CouponCode: b.couponCode?.trim() ? b.couponCode.trim().toUpperCase() : null,
      StartAt: parseDateOrNull(b.startAt) ?? null,
      EndAt: parseDateOrNull(b.endAt) ?? null,
      SortOrder: b.sortOrder ?? 0,
      IsActive: b.isActive ?? true,
    },
  );
  ok(res, row, 'Đã tạo banner quảng cáo', 201);
});

/** Admin: cập nhật banner (hoặc bật/tắt nhanh). */
export const updateBanner = asyncHandler(async (req, res) => {
  await ensureBannersTable();
  const id = toId(req.params.id);
  const body = { ...req.body };
  if (body.imageUrl) body.imageUrl = saveDataUri(body.imageUrl) ?? body.imageUrl;
  if (body.linkUrl !== undefined) body.linkUrl = body.linkUrl?.trim() || null;
  if (body.couponCode !== undefined) body.couponCode = body.couponCode?.trim() ? body.couponCode.trim().toUpperCase() : null;
  if (body.startAt !== undefined) body.startAt = parseDateOrNull(body.startAt);
  if (body.endAt !== undefined) body.endAt = parseDateOrNull(body.endAt);

  if (body.startAt && body.endAt && body.endAt <= body.startAt) {
    throw new HttpError(400, 'Thời gian kết thúc phải sau thời gian bắt đầu');
  }

  const updated = await updateById('dbo.Banners', 'BannerId', id, body, BANNER_FIELDS);
  if (!updated) throw new HttpError(404, 'Không tìm thấy banner.');
  ok(res, updated, 'Đã cập nhật banner');
});

/** Admin: xóa banner. */
export const deleteBanner = asyncHandler(async (req, res) => {
  await ensureBannersTable();
  const id = toId(req.params.id);
  const rows = await query('DELETE FROM dbo.Banners OUTPUT DELETED.BannerId WHERE BannerId = @Id', { Id: id });
  if (!rows.length) throw new HttpError(404, 'Không tìm thấy banner.');
  ok(res, { bannerId: id }, 'Đã xóa banner');
});
