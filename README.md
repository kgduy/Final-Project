# Hệ thống Lớp học Trực tuyến (Online Classroom) - MERN Stack

- **Trường:** Trường Đại học Công nghệ Đồng Nai — **Khoa:** Khoa Công nghệ thông tin
- **Sinh viên thực hiện:** Phùng Khánh Duy (MSSV: `1822041439`)
- **Giảng viên hướng dẫn:** Trần Sơn Hải
- **Repository:** https://github.com/kgduy/Final-Project

Ứng dụng Web quản lý lớp học trực tuyến xây dựng bằng **MERN Stack** (MongoDB, Express.js, React.js, Node.js), hỗ trợ 3 vai trò người dùng: **Admin**, **Teacher** và **Student**.

## 1. Tính năng chính

- **Xác thực & Phân quyền (JWT + RBAC):**
  - Đăng ký (Student / Teacher), đăng nhập, bảo mật mật khẩu bằng `bcryptjs`.
  - Phân quyền chặt chẽ theo 3 vai trò: `admin`, `teacher`, `student`.
  - Kiểm tra trạng thái khóa tài khoản (`isLocked`) ở cả đăng nhập và middleware xác thực.
- **Giảng viên (Teacher):**
  - Tạo, xem, sửa, đóng/mở và xóa khóa học của mình.
  - Đăng tải tài liệu học tập: upload file PDF, gắn link Video (hỗ trợ nhúng YouTube) hoặc soạn bài đọc.
  - Tạo bài tập (`Assignments`), xem danh sách sinh viên đã ghi danh kèm tiến trình học tập, xem bài nộp và chấm điểm + nhận xét.
- **Sinh viên (Student):**
  - Tìm kiếm, lọc khóa học theo danh mục và ghi danh (`Enroll`).
  - Truy cập tài liệu bài học, tải PDF, đánh dấu hoàn thành từng tài liệu và theo dõi % tiến trình học tập.
  - Nộp bài tập (nhập text và/hoặc upload file) và xem điểm số, nhận xét từ giảng viên.
- **Quản trị viên (Admin):**
  - Thống kê tổng quan người dùng, khóa học, lượt ghi danh.
  - Quản lý người dùng (tìm kiếm, lọc vai trò, Khóa / Mở khóa tài khoản).
  - Quản lý toàn bộ khóa học trên hệ thống (đóng/mở trạng thái hoặc xóa khóa học).

## 2. Công nghệ sử dụng

- **Frontend:** React.js (Functional Components & Hooks), React Router v6, React Context (`AuthContext`), Axios, Tailwind CSS, Lucide Icons, Vite.
- **Backend:** Node.js, Express.js, Mongoose, JWT (`jsonwebtoken`), `bcryptjs`, `multer`.
- **Database:** MongoDB (`Users`, `Courses`, `Enrollments`, `Assignments`, `Submissions`).

## 3. Cấu trúc thư mục

```text
OnlineClassroom/
├── backend/
│   ├── config/          # Kết nối MongoDB
│   ├── controllers/     # Logic xử lý API
│   ├── middlewares/     # JWT auth, role guard, multer upload, error handler
│   ├── models/          # Mongoose Schemas
│   ├── routes/          # Express RESTful API routes
│   ├── utils/           # AppError, asyncHandler, progress helper
│   ├── seed.js          # Script tạo dữ liệu mẫu
│   ├── app.js
│   └── server.js
└── frontend/
    └── src/
        ├── api/         # Axios instance + interceptor
        ├── components/  # Navbar, ProtectedRoute, CourseCard
        ├── context/     # AuthContext
        ├── pages/       # Pages cho Auth, Student, Teacher, Admin
        └── utils/       # Formatters & helpers
```

## 4. Hướng dẫn cài đặt và khởi chạy cục bộ

### Yêu cầu môi trường
- Node.js >= 18.x
- MongoDB (Local hoặc MongoDB Atlas)

### Bước 1: Cài đặt & Cấu hình Backend
```bash
cd backend
npm install
```
Tạo file `.env` từ file mẫu `.env.example`:
```bash
cp .env.example .env
```
Cập nhật thông số trong `backend/.env` nếu cần:
```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/online_classroom
JWT_SECRET=your_jwt_secret_key
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
```
Tạo dữ liệu mẫu (tùy chọn nhưng khuyến nghị để test nhanh):
```bash
npm run seed
```
Khởi chạy Backend:
```bash
npm run dev
# Hoặc chạy production: npm start
```

### Bước 2: Cài đặt & Khởi chạy Frontend
Mở terminal mới tại thư mục gốc:
```bash
cd frontend
npm install
npm run dev
```
Truy cập ứng dụng tại: `http://localhost:5173`

### Khởi chạy nhanh trên Windows (1 click)
Bạn có thể chạy đồng thời cả Backend và Frontend bằng cách nhấp đúp vào file `start-app.bat` ở thư mục gốc (hoặc chạy `.\start-app.bat` trong terminal). File này sẽ tự kiểm tra `.env`, cài đặt thư viện nếu thiếu, mở 2 cửa sổ Backend/Frontend và mở trình duyệt tại `http://localhost:5173`.

## 5. Tài khoản mẫu (sau khi chạy `npm run seed`)

Mật khẩu chung cho tất cả tài khoản mẫu: `Password123!`

| Vai trò | Email |
| :--- | :--- |
| **Admin** | `admin@classroom.edu.vn` |
| **Giảng viên 1** | `teacher1@classroom.edu.vn` |
| **Giảng viên 2** | `teacher2@classroom.edu.vn` |
| **Sinh viên 1** | `student1@classroom.edu.vn` |
| **Sinh viên 2** | `student2@classroom.edu.vn` |
