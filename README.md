# WeatherApp

Xem thời tiết như nhìn lên bầu trời thật. Mặt trời, mặt trăng, mây, mưa và sương trên màn hình được vẽ theo dữ liệu của nơi bạn chọn. Kéo thanh thời gian để xem bầu trời thay đổi từ hôm qua đến sáu ngày tới.

## Tính năng

- Bầu trời 3D vẽ bằng shader: vị trí mặt trời, mặt trăng và pha trăng được tính theo tọa độ và giờ thật
- Mưa, tuyết, sương mù, dông, gió theo dự báo từng giờ
- Tìm địa điểm toàn cầu trên quả địa cầu 3D, dùng vị trí hiện tại, lưu tìm kiếm gần đây
- Đổi °C/°F, dùng được bằng bàn phím, có chế độ giảm chuyển động

## Công nghệ

| Phần | Dùng |
|---|---|
| `client/` | React 19, TypeScript, Vite, Tailwind CSS 4, shadcn/ui, React Three Fiber, TanStack Query, Zustand |
| `server/` | Fastify 5, TypeScript, Zod, MongoDB |

`client` tổ chức theo Feature-Sliced Design, `server` theo Clean Architecture. ESLint báo lỗi khi một tầng import sai chiều.

## Chạy trên máy

Cần Node.js 22 trở lên và pnpm.

```bash
pnpm install
cp server/.env.example server/.env
```

Mở `server/.env` và điền `COOKIE_SECRET` (cách tạo ghi sẵn trong file). Lịch sử tìm kiếm lưu ở MongoDB; chạy bằng Docker:

```bash
docker compose up -d
```

Không muốn cài MongoDB thì để trống `MONGODB_URI`, lịch sử sẽ nằm trong bộ nhớ và mất khi tắt server.

```bash
pnpm dev
```

Mở http://localhost:5173.

## Lệnh khác

| Lệnh | Việc |
|---|---|
| `pnpm test` | Chạy test |
| `pnpm lint` | Kiểm tra quy tắc code và ranh giới các tầng |
| `pnpm typecheck` | Kiểm tra kiểu |
| `pnpm build` | Build cả hai phần |

## API

| Method | Đường dẫn | Việc |
|---|---|---|
| GET | `/api/forecast?latitude=&longitude=` | Dự báo theo giờ và ngày |
| GET | `/api/places?q=` | Tìm địa điểm |
| GET, POST, DELETE | `/api/history` | Tìm kiếm gần đây của trình duyệt này |
| DELETE | `/api/history/:placeId` | Xóa một mục |

Lỗi trả về theo định dạng Problem Details (RFC 9457).

## Nguồn dữ liệu

Thời tiết và địa danh từ [Open-Meteo](https://open-meteo.com/) (CC BY 4.0). Gói miễn phí chỉ dành cho mục đích phi thương mại. Khi dịch vụ địa danh không phản hồi, app dùng [Photon](https://photon.komoot.io/) với dữ liệu © [OpenStreetMap](https://www.openstreetmap.org/copyright).

## Deploy lên Vercel

`vercel.json` đã cấu hình sẵn: `client` thành trang tĩnh, `server` thành một function ở `/api`. Trong Project Settings → Environment Variables, thêm:

- `COOKIE_SECRET`: bắt buộc, từ 32 ký tự trở lên
- `MONGODB_URI`: nên có. Thiếu biến này thì lịch sử tìm kiếm không được giữ lại giữa các lần function khởi động
