# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Tổng quan dự án

**claude-cskv — "Phường Bình Long"**: phần mềm quản lý, thống kê dữ liệu toàn phường (9 khu phố) (cơ sở kinh doanh, đối tượng, ban điều hành khu phố…). Xây trên template **Next.js 16 (App Router) dashboard** với TypeScript, shadcn/ui, Tailwind CSS v4, Firebase (Firestore + Auth + Storage + Admin), và Zustand. Cấu trúc theo pattern multi-feature: mỗi feature có service layer, components, và mock data riêng.

### Quy tắc ngôn ngữ (BẮT BUỘC)

- **Mọi chữ hiển thị cho người dùng phải là tiếng Việt có dấu**: label, nút, menu, tiêu đề trang, metadata, toast, thông báo lỗi/validate, trạng thái rỗng, trang lỗi, tiêu đề cột, phân trang, dialog.
- Tên biến, tên file, comment, commit message: tiếng Anh.
- `<html lang="vi">`; định dạng ngày dùng `vi-VN` / locale `vi` của date-fns; `Calendar` (react-day-picker) mặc định locale `vi`.
- Tên phần mềm lấy từ `src/config/site.ts` (`siteConfig.name`) — không hard-code.

## Tech Stack

| Category      | Choice                                                       |
| ------------- | ------------------------------------------------------------ |
| Framework     | Next.js 16.2 (App Router) + Turbopack                        |
| Language      | TypeScript 5.9                                               |
| Styling       | Tailwind CSS v4 + CSS variables                              |
| UI Library    | shadcn/ui (style: `new-york`) — `@shadcn/react` + Radix      |
| Icons         | lucide-react                                                 |
| Tables        | @tanstack/react-table 8.21.3                                 |
| Forms         | react-hook-form + @hookform/resolvers + zod                  |
| State         | Zustand 5.0.9                                                |
| Auth/Database | NextAuth.js v5 (Credentials) + Firebase Auth + Firestore     |
| Storage       | Firebase Storage + Firebase Admin SDK                        |
| Charts        | Recharts 3.x                                                 |
| Theme         | next-themes + custom ThemeProvider + SidebarConfigProvider   |
| Toast         | sonner 2.x                                                   |
| Date          | date-fns 4.x + react-day-picker 10.x                         |

## Commands

Từ `package.json`:

| Lệnh              | Mục đích                                |
| ----------------- | --------------------------------------- |
| `npm run dev`     | Chạy dev server (Next.js + Turbopack)   |
| `npm run build`   | Production build                        |
| `npm run start`   | Chạy production build                   |
| `npm run lint`    | ESLint (next lint)                      |
| `npx tsc --noEmit`| Type-check toàn project (không emit JS) |

**Không có test framework** — project này không cấu hình Jest/Vitest. Khi verify thay đổi: dùng `npx tsc --noEmit` cho type-safety và `npm run build` để kiểm tra build sạch.

## Cấu trúc thư mục

```text
src/
  app/                          # Next.js App Router
    (auth)/                     # Route group: không sidebar
      sign-in/, forgot-password/
      errors/                   # forbidden, internal-server-error, not-found, unauthorized, under-maintenance
    api/auth/[...nextauth]/     # NextAuth API route handlers (GET/POST)
    (private)/                  # Route group: có sidebar + auth-bắt-buộc (xem proxy.ts)
      dashboard/                # Trang Tổng quan: số liệu từ GET /api/dashboard/stats
      doi-tuong/, co-so-kinh-doanh/, dan-cu/  # Dữ liệu địa bàn
      customers/                # Module mẫu CRUD qua API (tham chiếu cho module mới)
      documents/, admin/users/  # Tài liệu, Người dùng & Phân quyền
      settings/                 # user, appearance (account, notifications, connections: mẫu, ẩn khỏi menu)
      tasks/, chat/, calendar/, resend/, telegram/  # module template, ẨN khỏi menu
    api/customers/              # API nội bộ mẫu (GET/POST, [id] GET/PATCH/DELETE)
    layout.tsx                  # Root layout (ThemeProvider, SidebarConfigProvider, AuthProvider)
  components/
    ui/                         # shadcn/ui components + wrappers (chart, calendar, command-search, …)
    app-sidebar.tsx, site-header.tsx, site-footer.tsx
    theme-provider.tsx, mode-toggle.tsx, theme-customizer.tsx
    data-table/, records/       # Bảng + CRUD generic cho các module dữ liệu địa bàn
    auth-provider.tsx           # NextAuth SessionProvider wrapper
    dynamic-imports.ts          # Dynamic import các thư viện nặng
  modules/                      # Feature modules — xem "Module Pattern"
    doi-tuong/, co-so-kinh-doanh/, dan-cu/, dashboard/,
    tasks/, users/, chat/, calendar/, settings/
  lib/
    firebase/
      client.ts                 # Firebase client (app, auth, db, storage) — validate env lúc load
      admin.ts                  # Firebase Admin SDK (auth, db) — lazy init, hỗ trợ split env + JSON service account
      auth.ts                   # signIn/signUp helpers (client-side)
      firestore-query.ts        # getFirestoreCollection (chỉ đọc, client — dùng cho module template cũ)
      repository.ts             # createRepository: CRUD server-side (Admin SDK) + chế độ mock
    utils.ts                    # cn() helper (clsx + tailwind-merge)
    fonts.ts                    # Inter font config
  contexts/
    theme-context.ts            # ThemeProviderContext (dark/light/system)
    sidebar-context.tsx         # SidebarConfigProvider + useSidebarConfig
  hooks/                        # use-theme, use-sidebar-config, use-mobile, use-fullscreen, …
  types/
    next-auth.d.ts              # NextAuth types & module augmentation
    theme.ts, theme-customizer.ts
  config/
    site.ts                     # Tên phần mềm, mô tả (siteConfig)
    navigation.ts               # Menu sidebar + tìm kiếm ⌘K (một nguồn duy nhất)
    theme-data.ts, theme-customizer-constants.ts
  lib/api/
    route-helpers.ts            # withAuth, parseBody, ok/fail — cho API nội bộ
    client.ts                   # api.get/post/patch/delete + ApiError (phía client)
  utils/                        # tweakcn/shadcn theme presets
  auth.config.ts                # NextAuth edge-compatible base configuration
  auth.ts                       # NextAuth node-compatible main initialization
  proxy.ts                      # Next.js 16 route protection proxy (NextAuth session check)
```

## Module Pattern

Mỗi feature theo cùng cấu trúc. **`tasks`** là canonical reference (đầy đủ nhất):

```text
src/app/(private)/<feature>/page.tsx        # Route
src/modules/<feature>/
  services/
    types/<feature>-types.ts               # zod schema + TypeScript interfaces
    <feature>-mock-data.ts                 # Static mock data (import JSON)
    <feature>-services.ts                  # Firestore query helpers dùng getFirestoreCollection
    <feature>-<role>-services.ts           # Feature-specific services (chart/statistics/…)
    mock-data-services.ts                  # Mock data services (optional)
    data/<feature>.json                    # JSON data file (optional)
  components/
    data-table.tsx                         # Tanstack Table wrapper
    columns.tsx, data-table-column-header.tsx
    data-table-toolbar.tsx                 # Search, filter selects, add button
    data-table-faceted-filter.tsx          # Command-palette filter
    data-table-pagination.tsx
    data-table-view-options.tsx            # Column visibility toggle
    data-table-row-actions.tsx             # Dropdown: view/edit/delete
    add-<feature>-modal.tsx                # Create dialog
    stat-cards.tsx                         # Optional stat cards
```

Các modules hiện có: **tasks** (đầy đủ nhất), **users** (react-hook-form + zod), **chat** (Zustand store), **calendar** (date normalization), **settings**.

Dữ liệu địa bàn: **doi-tuong** (xem: mọi tài khoản đăng nhập; thêm/sửa/xóa: chỉ admin), **co-so-kinh-doanh**, **dan-cu** (thêm/sửa: mọi tài khoản đăng nhập; xóa và nhập/xuất Excel: chỉ admin), **dashboard** (tổng hợp phía server). Ba module đầu dùng `RecordPage` trong `src/components/records/` — module mới cùng dạng chỉ cần khai báo cột, bộ lọc, trường nhập.

## Quy ước quan trọng

### Khu phố

- 9 khu phố khai báo **một chỗ duy nhất**: `src/config/khu-pho.ts` (thứ tự, tên, tên cũ khi nhập Excel). Không viết lại danh sách ở nơi khác.
- Mọi bản ghi nghiệp vụ có trường `khuPho` (bắt buộc, kiểm tra cả ở server bằng `khuPhoSchema`). Repository bọc `withKhuPho`: bản ghi cũ thiếu trường được đọc là An Lộc.
- Module mới: dùng `khuPhoField`, `khuPhoFilter`, `khuPhoColumn` (`src/components/records/khu-pho.tsx`); nhập/xuất Excel khai báo `SheetSpec` (`src/lib/excel/`).

### Cấp bậc hàm

- Danh sách cấp bậc, diện và thời hạn thăng cấp khai báo **một chỗ duy nhất**: `src/config/cap-bac-ham.ts`. Cách tính ngày: `src/modules/ca-nhan/services/thang-cap-term.ts`.

### Xếp loại hàng năm

- Danh hiệu thi đua và xếp loại công việc khai báo **một chỗ duy nhất**: `src/config/xep-loai-hang-nam.ts`. Mỗi người một bản ghi mỗi năm.

### Mục có khóa mã truy cập

- Dùng chung `src/lib/access-lock/` (server) và `src/components/access-lock/` (giao diện). Mỗi mục gọi `createAccessLock` với collection và cookie **riêng**; mọi route dữ liệu phải có `guard: requireUnlock`; thêm `revokeUnlock` vào sự kiện `signOut` trong `src/auth.ts`.
- **nghi-van**: một mã chung do admin đặt. **pandora** dùng chung mã này (`codeCollection`) nhưng phiên mở khóa riêng; quyền giống nghi-van (xem: mọi tài khoản có mã; ảnh, thêm/sửa/xóa: chỉ admin). Không đưa dữ liệu Pandora vào dashboard hay tìm kiếm chung. Hồ sơ **“Người liên quan vụ việc”** (`loaiHoSo: "vu_viec"`): khóa đến khi người có vai trò `role-nguoi-duyet-pandora` (admin không mặc nhiên có; không phải người tạo) phê duyệt; đến ngày rà soát lại khóa đến khi gia hạn hoặc đóng. Trạng thái và quyền xem: `pandora-case.ts`; mọi dữ liệu gửi ra trình duyệt phải qua `toClientRecords`. Giao diện không còn tạo loại này: hồ sơ mới không qua phê duyệt; hồ sơ vụ việc cũ giữ nguyên khóa và phê duyệt (căn cứ, mục đích, ngày rà soát chỉ hiện khi xem hồ sơ vụ việc). `loaiHoSo`, `doiTuong`, `khuPho`, `canBo`, `canCu`, `mucDich`, `ngayRaSoat` không còn trên giao diện và không bắt buộc (ngoại lệ của quy ước Khu phố); dữ liệu cũ giữ nguyên trong Firestore, không xóa. Trường mới mặc định chỉ dành cho nghi phạm, trừ khi thêm vào `LIMITED_FIELDS`. **ca-nhan**: mỗi người tự đặt mã của mình.
- **ca-nhan** (8 trang, API `/api/ca-nhan/**`): chỉ chủ sở hữu xem được, kể cả admin cũng không. Luôn truy cập qua `createOwnedRepository` (lọc theo `ownerUid`, nhật ký không ghi nội dung). Không đưa dữ liệu này vào dashboard, tìm kiếm hay báo cáo chung. Bộ lọc có dữ liệu riêng tư dùng `transient: true` (không lưu, không lên URL).

### Trạng thái hiển thị theo tài khoản

- Bộ lọc, từ khóa, sắp xếp, phân trang, cột ẩn/hiện, tab, sidebar, giao diện được lưu theo `uid` (collection `user_preferences`, API `/api/preferences`). `localStorage` chỉ giữ thay đổi chưa gửi được.
- Layout `(private)` đọc ở server nên trang hiển thị đúng ngay từ đầu. Đăng xuất không xóa; chỉ "Xóa bộ lọc" mới đặt lại bộ lọc.
- Bảng mới: truyền `persistKey` cho `RecordPage`/`DataTable`, hoặc dùng `useTableViewState`. Lựa chọn khác dùng `usePreferenceStore()`; luôn kiểm tra giá trị đã lưu trước khi dùng.
- Tham số URL (tên trùng id cột, `tat-ca` = không lọc) thay bộ lọc đã lưu cho lần xem đó. Từ khóa tìm kiếm không đưa lên URL.

### Route groups & auth

- Có **2 route group**: `(auth)` (public, không sidebar), `(private)` (yêu cầu đăng nhập, có sidebar).
- **KHÔNG dùng `(dashboard)`** — codebase dùng `(private)`. `proxy.ts` chạy ở edge check NextAuth session.
- API routes (`/api/*`) bypass auth trong proxy — mỗi route tự bảo vệ: API nội bộ dùng `withAuth` (xem mục API nội bộ), API công khai theo mục API Routes (public/CORS).
- Menu: thêm/sửa mục trong `src/config/navigation.ts` (sidebar và ⌘K dùng chung). Nhóm `adminOnly` chỉ hiện với admin.

### API nội bộ (session) — dùng cho MỌI dữ liệu nghiệp vụ

Dữ liệu nghiệp vụ (cơ sở kinh doanh, đối tượng, ban điều hành…) **được lưu thật** qua API route + `src/lib/firebase/repository.ts` (Admin SDK). Trang client gọi API bằng `src/lib/api/client.ts`. Mẫu tham chiếu: module `customers` (`src/app/api/customers/**`, `src/modules/customers/services/customer-repository.ts`, `customer-services.ts`).

```typescript
// src/app/api/<feature>/route.ts
export const GET = withAuth(async () => ok(await repo.list()))
export const POST = withAuth(async (request, { actor }) => {
  const parsed = await parseBody(request, inputSchema)
  if ("response" in parsed) return parsed.response
  return ok(await repo.create(parsed.data, actor), "Đã thêm …", 201)
})
// [id]/route.ts: withAuth<{ id: string }>(…) cho GET/PATCH/DELETE; quyền: { authorize: hasAdminAccess }
```

- **Không** gửi CORS headers, **không** cần OPTIONS (cùng origin, có session). 401 chưa đăng nhập, 403 không đủ quyền, 400 dữ liệu sai, 404 không tìm thấy, 500 lỗi máy chủ.
- Body: `{ success, message, data?, errors?, meta: { mode } }` — message tiếng Việt.
- `repository` tự thêm `createdAt/updatedAt/createdBy/updatedBy`, **xóa mềm** (`isDeleted`), ghi **nhật ký** vào `audit_logs` cho mọi thêm/sửa/xóa.
- **Chế độ dữ liệu**: chưa có Admin credentials (hoặc `DATA_MOCK_MODE="true"`) → **mock mode**: dữ liệu giữ trong bộ nhớ server, khởi tạo từ mock data, mất khi restart. Có credentials → Firestore thật.
- **Không** dùng mock fallback ở phía client cho module nghiệp vụ; không ghi Firestore trực tiếp từ trình duyệt. Mỗi collection nghiệp vụ phải được chặn trong `firestore.rules` (`allow read, write: if false`).

### API Routes (public/CORS)

API routes công khai (vd. form submit) phải tuân thủ:

**CORS Headers** khai báo một lần trong file:

```typescript
const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
}
```

**OPTIONS handler** cho mọi route để hỗ trợ preflight:

```typescript
export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS })
}
```

**Response pattern** — luôn truyền `CORS_HEADERS`, status code chuẩn (`201` create, `200` read/update, `400` invalid, `500` server), body có `success` (boolean) + `message` (string) + `errors` (object, optional).

```typescript
const parsed = CustomerFormSchema.safeParse(body)
if (!parsed.success) {
  return NextResponse.json(
    { success: false, message: "Dữ liệu không hợp lệ", errors: parsed.error.flatten().fieldErrors },
    { status: 400, headers: CORS_HEADERS }
  )
}
// … success → status: 201, headers: CORS_HEADERS
```

### Firebase Firestore

- **Collection naming**: số nhiều/danh từ tập hợp, snake_case (`customers`, `co_so_kinh_doanh`, `doi_tuong`, `ban_dieu_hanh`, `audit_logs`).
- **Dữ liệu nghiệp vụ**: luôn qua API nội bộ + `repository.ts` (xem trên). Đây là quy ước MỚI, thay cho quy ước cũ "chỉ xử lý trên local state".
- **No real-time**: **KHÔNG dùng** `onSnapshot`.
- **Timestamps**: `FieldValue.serverTimestamp()` (repository tự làm); API trả ngày dạng ISO string.
- **Client vs Admin**: components/pages chỉ dùng `client.ts` (Auth, Storage, module template cũ). Admin SDK (`lib/firebase/admin.ts`, `repository.ts`) chỉ dùng trong API route / code server.
- Module template cũ (tasks, chat, calendar, documents…) vẫn dùng `getFirestoreCollection` + mock fallback — không lấy làm mẫu cho module mới.

### Firebase Admin SDK (`src/lib/firebase/admin.ts`)

Lazy-initialized singleton, export `getAdminApp`, `getAdminAuth`, `getAdminDb`. Đọc env theo thứ tự ưu tiên:

1. Split vars: `FIREBASE_ADMIN_PROJECT_ID` + `FIREBASE_ADMIN_CLIENT_EMAIL` + `FIREBASE_ADMIN_PRIVATE_KEY` (escape `\n` trong key).
2. JSON blob: `FIREBASE_SERVICE_ACCOUNT_KEY` chứa toàn bộ service account.
3. Application Default Credentials (ADC) — cho Cloud Run/Functions.

### Page types

- **Server pages** (async): gọi service trực tiếp, `await` data, truyền vào components. VD: `dashboard`, `calendar`.
- **Client pages** (`"use client"`): khởi tạo state với mock data, fetch Firestore trong `useEffect`, quản lý state cục bộ. VD: `tasks`, `users`, `chat`.

### Auth flow

- Firebase Client Auth xử lý luồng đăng nhập/đăng ký ở frontend.
- **Super admin**: email trong env `ADMIN_EMAIL` luôn có quyền admin. Không đặt → chỉ admin theo role `role-admin`. Trên client, dùng cờ `session.user.isAdmin` (server tính sẵn).
- NextAuth `CredentialsProvider` xác thực Firebase ID Token phía server qua Firebase REST `/accounts:lookup` (không dùng firebase-admin cho login flow).
- `src/proxy.ts` bảo vệ route trong Next.js 16 bằng cách check NextAuth session cookie. Auth page (`/sign-in`, `/forgot-password`) được allow khi logged-out.
- **Quyền đăng nhập**: có tài khoản Firebase là chưa đủ. Cần vai trò trong `users_roles`, hoặc claim `cskv` (đặt khi admin tạo/lưu tài khoản; cấp hàng loạt bằng `scripts/migrations/grant-access.mjs`), hoặc là `ADMIN_EMAIL`. Kiểm tra lại ở mỗi request (`lib/auth/user-access.ts`): tài khoản bị khóa, xóa hoặc đổi mật khẩu sẽ mất phiên.
- **Không có tự đăng ký**: tài khoản do admin tạo tại `/admin/users`. Trên Firebase Console phải tắt "Enable create (sign-up)" (Authentication → Settings → User actions).
- NextAuth config split: `auth.config.ts` (edge-compatible, không import firebase) + `auth.ts` (node, có providers).

### Form validation

Dùng `react-hook-form` + `@hookform/resolvers/zod`. Định nghĩa schema với zod, dùng `zodResolver` trong `useForm`. Error messages tiếng Việt ở `src/lib/firebase/auth.ts`.

### Other conventions

- **cn() utility**: luôn dùng `cn()` từ `@/lib/utils` để merge Tailwind classes — KHÔNG dùng template literals cho conditional classes.
- **Path alias**: `@/*` → `./src/*` (`tsconfig.json`).
- **Functional components + hooks** — không dùng React class components.
- **Server components ưu tiên**, chỉ `"use client"` khi cần interaction/state.
- Dynamic import trong `src/components/dynamic-imports.ts` cho thư viện nặng.
- Recharts cho charts, tanstack/react-table cho tables, sonner cho toasts, date-fns cho date.

## Environment Variables

Xem `.env.example` đầy đủ. Nhóm chính:

**Client Firebase** (Next.js client-side, prefix `NEXT_PUBLIC_`):
`NEXT_PUBLIC_FIREBASE_API_KEY`, `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`, `NEXT_PUBLIC_FIREBASE_PROJECT_ID`, `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`, `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`, `NEXT_PUBLIC_FIREBASE_APP_ID`, `NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID`.

`client.ts` validate các biến bắt buộc lúc load — thiếu sẽ throw ngay lúc boot.

**Server (NextAuth + Admin)** (server-only):

- `AUTH_SECRET` — NextAuth session secret (mỗi môi trường tự tạo, không commit).
- `ADMIN_EMAIL` — email super admin.
- `DATA_MOCK_MODE` — `"true"` ép chạy dữ liệu mẫu trong bộ nhớ; `"false"` ép dùng Firestore; để trống = tự nhận theo Admin credentials.
- `FIREBASE_ADMIN_PROJECT_ID`, `FIREBASE_ADMIN_CLIENT_EMAIL`, `FIREBASE_ADMIN_PRIVATE_KEY` — Admin SDK split form (private key phải giữ `\n` escape).
- `FIREBASE_SERVICE_ACCOUNT_KEY` — full JSON blob (fallback).
- `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` — cho notification integrations.
- `RESEND_API_KEY`, `RESEND_FROM_EMAIL` — gửi email (tùy chọn).

## Thêm feature mới

Khi thêm feature mới, tham khảo skill **`nextjs-firebase-feature`** tại `.claude/skills/nextjs-firebase-feature/SKILL.md`. Các bước chính:

1. Tạo types với zod schema: schema bản ghi + `<feature>InputSchema` (thông báo lỗi tiếng Việt) + `UpdateSchema = InputSchema.partial()`
2. Tạo mock data (array of items, nội dung tiếng Việt)
3. Tạo `<feature>-repository.ts` (`createRepository`), API route `src/app/api/<feature>/` (`withAuth`), service client gọi `api.*`; thêm collection vào `firestore.rules` (deny all); thêm mục menu vào `src/config/navigation.ts`
4. Tạo columns, row actions, toolbar, pagination, view options
5. Tạo data table (Tanstack Table)
6. Tạo add modal
7. Tạo stat cards (optional)
8. Tạo page ghép mọi thứ lại (route đặt trong `src/app/(private)/<feature>/`)
9. Chạy `npx tsc --noEmit` kiểm tra TypeScript
10. Chạy `npm run dev` xác nhận hoạt động

## Lưu ý khi làm việc

- Không commit internal Firestore config hoặc private keys.
- Error messages Firebase tiếng Việt đặt trong `auth.ts`.
- Dữ liệu mẫu chỉ dùng cho mock mode (tự nạp từ mock data). **Không** thêm nút, API hay hàm nạp dữ liệu mẫu (seed) vào Firestore.
- Nếu thêm feature mới: đọc `SKILL.md` trước khi code.
