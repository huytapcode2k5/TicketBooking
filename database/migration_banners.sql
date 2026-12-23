/* ============================================================================
   migration_banners.sql - Bang quan ly Banner quang cao Popup trang chu
   Chay an toan nhieu lan (idempotent).
   ============================================================================ */

USE TicketBookingDB;
GO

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
GO
