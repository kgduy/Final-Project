require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const User = require('./models/User');
const Course = require('./models/Course');
const Enrollment = require('./models/Enrollment');
const Assignment = require('./models/Assignment');
const Submission = require('./models/Submission');

const seedData = async () => {
  await connectDB();

  await Promise.all([
    Submission.deleteMany({}),
    Assignment.deleteMany({}),
    Enrollment.deleteMany({}),
    Course.deleteMany({}),
    User.deleteMany({})
  ]);

  const [admin, teacher1, teacher2, student1, student2] = await User.create([
    {
      name: 'Quản trị viên Hệ thống',
      email: 'admin@classroom.edu.vn',
      password: 'Password123!',
      role: 'admin'
    },
    {
      name: 'TS. Nguyễn Văn An',
      email: 'teacher1@classroom.edu.vn',
      password: 'Password123!',
      role: 'teacher'
    },
    {
      name: 'ThS. Trần Thị Bình',
      email: 'teacher2@classroom.edu.vn',
      password: 'Password123!',
      role: 'teacher'
    },
    {
      name: 'Phùng Khánh Duy',
      email: 'student1@classroom.edu.vn',
      password: 'Password123!',
      role: 'student'
    },
    {
      name: 'Lê Minh Hoàng',
      email: 'student2@classroom.edu.vn',
      password: 'Password123!',
      role: 'student'
    }
  ]);

  const [course1, course2, course3] = await Course.create([
    {
      title: 'Lập trình Web Toàn diện với MERN Stack',
      description:
        'Xây dựng ứng dụng Web hiện đại từ đầu với MongoDB, Express.js, React.js và Node.js. Bao gồm RESTful API, JWT Authentication và quản lý state.',
      category: 'Lập trình Web',
      teacher: teacher1._id,
      status: 'open',
      materials: [
        {
          title: 'Bài 1: Tổng quan kiến trúc MERN & RESTful API',
          type: 'reading',
          content:
            'MERN Stack gồm 4 công nghệ cốt lõi: MongoDB (NoSQL database), Express.js (Web framework trên Node.js), React.js (thư viện xây dựng giao diện người dùng), và Node.js (môi trường thực thi JavaScript phía server).\n\nTrong bài học này, sinh viên cần nắm rõ mô hình Client-Server, cách thiết kế endpoint chuẩn REST (GET, POST, PUT/PATCH, DELETE) và quy trình xác thực bằng JWT.'
        },
        {
          title: 'Bài 2: Video hướng dẫn Express Router & Middleware',
          type: 'video',
          url: 'https://www.youtube.com/watch?v=Oe421EPjeBE'
        },
        {
          title: 'Bài 3: Tài liệu tham khảo Mongoose Schema Design',
          type: 'pdf',
          url: 'https://mongoosejs.com/docs/guide.html'
        }
      ]
    },
    {
      title: 'Cơ sở dữ liệu NoSQL & MongoDB Thực chiến',
      description:
        'Thiết kế Schema, tối ưu chỉ mục (Index), Aggregation Pipeline và bảo mật dữ liệu trong MongoDB.',
      category: 'Cơ sở dữ liệu',
      teacher: teacher1._id,
      status: 'open',
      materials: [
        {
          title: 'Bài 1: So sánh SQL và NoSQL',
          type: 'reading',
          content:
            'NoSQL lưu trữ dữ liệu linh hoạt dạng Document (BSON/JSON), phù hợp cho các ứng dụng cần mở rộng ngang và thay đổi cấu trúc dữ liệu nhanh.'
        },
        {
          title: 'Bài 2: MongoDB Aggregation Framework',
          type: 'video',
          url: 'https://www.youtube.com/watch?v=A3pr0s5A3t0'
        }
      ]
    },
    {
      title: 'Thiết kế Giao diện Hiện đại với React & Tailwind CSS',
      description:
        'Làm chủ Functional Components, React Hooks (useState, useEffect, useContext) và thiết kế Responsive UI chuyên nghiệp.',
      category: 'Frontend UI/UX',
      teacher: teacher2._id,
      status: 'open',
      materials: [
        {
          title: 'Bài 1: Tư duy Component và Hooks trong React',
          type: 'reading',
          content:
            'React Hooks cho phép quản lý state và vòng đời trong Functional Component một cách gọn gàng, dễ tái sử dụng.'
        }
      ]
    }
  ]);

  const firstMaterialId = course1.materials[0]._id;

  await Enrollment.create([
    {
      student: student1._id,
      course: course1._id,
      completedMaterials: [firstMaterialId]
    },
    {
      student: student1._id,
      course: course3._id,
      completedMaterials: []
    },
    {
      student: student2._id,
      course: course1._id,
      completedMaterials: []
    }
  ]);

  const nextWeek = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  const twoWeeks = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);

  const [assign1, assign2] = await Assignment.create([
    {
      course: course1._id,
      title: 'Bài tập 1: Thiết kế Schema & JWT Auth API',
      description:
        'Viết mô tả các collection Users, Courses, Enrollments, Assignments và giải thích luồng xác thực JWT.',
      dueDate: nextWeek,
      maxScore: 10
    },
    {
      course: course1._id,
      title: 'Bài tập 2: Xây dựng trang Dashboard React',
      description:
        'Xây dựng giao diện quản lý khóa học sử dụng React Hooks và Tailwind CSS.',
      dueDate: twoWeeks,
      maxScore: 10
    }
  ]);

  await Submission.create({
    assignment: assign1._id,
    student: student1._id,
    textAnswer:
      'Em đã thiết kế 4 collection chính kèm Submission để tách riêng dữ liệu bài nộp và điểm số, sử dụng bcryptjs để mã hóa mật khẩu và jsonwebtoken để cấp phát token.',
    score: 9.5,
    feedback: 'Thiết kế sạch sẽ, phân tách rõ ràng các lớp.',
    gradedAt: new Date()
  });

  console.log('Seed dữ liệu mẫu thành công!');
  console.log('Tài khoản mẫu (mật khẩu chung: Password123!):');
  console.log(`- Admin:   ${admin.email}`);
  console.log(`- Teacher: ${teacher1.email}, ${teacher2.email}`);
  console.log(`- Student: ${student1.email}, ${student2.email}`);

  await mongoose.connection.close();
};

seedData().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
