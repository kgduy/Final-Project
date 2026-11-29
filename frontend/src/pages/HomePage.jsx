import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CheckCircle2, Search, Sparkles } from 'lucide-react';
import axiosClient from '../api/axiosClient';
import CourseCard from '../components/CourseCard';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../utils/formatters';

const HomePage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [courses, setCourses] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [enrollingId, setEnrollingId] = useState(null);
  const [message, setMessage] = useState({ type: '', text: '' });

  const fetchCourses = async (query = searchTerm, category = selectedCategory) => {
    setLoading(true);
    try {
      const { data } = await axiosClient.get('/courses', {
        params: {
          ...(query.trim() && { q: query.trim() }),
          ...(category !== 'all' && { category })
        }
      });
      setCourses(data.courses || []);
    } catch (error) {
      setMessage({ type: 'error', text: getErrorMessage(error) });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    axiosClient
      .get('/courses/categories')
      .then((res) => setCategories(res.data.categories || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    fetchCourses('', selectedCategory);
  }, [selectedCategory, user]);

  const handleSearch = (e) => {
    e.preventDefault();
    fetchCourses(searchTerm, selectedCategory);
  };

  const handleEnroll = async (courseId) => {
    if (!user) {
      navigate('/login');
      return;
    }
    setEnrollingId(courseId);
    setMessage({ type: '', text: '' });
    try {
      await axiosClient.post('/enrollments', { courseId });
      setMessage({ type: 'success', text: 'Ghi danh khóa học thành công!' });
      setCourses((prev) =>
        prev.map((c) =>
          c._id === courseId
            ? { ...c, isEnrolled: true, enrollmentCount: (c.enrollmentCount || 0) + 1 }
            : c
        )
      );
    } catch (error) {
      setMessage({ type: 'error', text: getErrorMessage(error) });
    } finally {
      setEnrollingId(null);
    }
  };

  return (
    <div className="space-y-8">
      <section className="home-hero rounded-3xl bg-gradient-to-br from-indigo-600 via-indigo-700 to-violet-700 px-6 py-10 text-white shadow-lg sm:px-10">
        <div className="max-w-3xl">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold uppercase tracking-wider">
            <Sparkles className="h-3.5 w-3.5" />
            Nền tảng học tập trực tuyến MERN Stack
          </span>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">
            Khám phá lớp học trực tuyến &amp; theo dõi tiến trình học tập
          </h1>
          <p className="mt-3 text-sm text-indigo-100 sm:text-base">
            Ghi danh các khóa học đang mở, truy cập tài liệu PDF, video bài giảng,
            nộp bài tập và nhận điểm trực tiếp từ giảng viên.
          </p>
        </div>

        <form
          onSubmit={handleSearch}
          className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center"
        >
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Tìm kiếm tên khóa học hoặc nội dung..."
              className="w-full rounded-xl border-0 bg-white py-3 pl-10 pr-4 text-sm text-slate-900 shadow-sm outline-none ring-2 ring-transparent focus:ring-indigo-300"
            />
          </div>
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="rounded-xl border-0 bg-white px-4 py-3 text-sm font-medium text-slate-800 shadow-sm outline-none"
          >
            <option value="all">Tất cả danh mục</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="rounded-xl bg-amber-400 px-6 py-3 text-sm font-bold text-slate-900 shadow-sm transition hover:bg-amber-300"
          >
            Tìm kiếm
          </button>
        </form>
      </section>

      {message.text && (
        <div
          className={`rounded-xl border px-4 py-3 text-sm font-medium ${
            message.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-rose-200 bg-rose-50 text-rose-800'
          }`}
        >
          {message.text}
        </div>
      )}

      {loading ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-white p-5"
            />
          ))}
        </div>
      ) : courses.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <p className="text-base font-semibold text-slate-700">
            Chưa tìm thấy khóa học phù hợp.
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Thử thay đổi từ khóa tìm kiếm hoặc chọn danh mục khác.
          </p>
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {courses.map((course) => (
            <CourseCard
              key={course._id}
              course={course}
              action={
                course.isEnrolled ? (
                  <Link
                    to={`/courses/${course._id}`}
                    className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-emerald-700 hover:bg-emerald-100"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    Đã ghi danh — Vào học
                  </Link>
                ) : user?.role === 'teacher' || user?.role === 'admin' ? (
                  <Link
                    to={`/courses/${course._id}`}
                    className="block w-full rounded-xl border border-slate-200 px-4 py-2.5 text-center text-sm font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Xem chi tiết
                  </Link>
                ) : (
                  <div className="flex gap-2">
                    <Link
                      to={`/courses/${course._id}`}
                      className="flex-1 rounded-xl border border-slate-200 px-3 py-2.5 text-center text-sm font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Chi tiết
                    </Link>
                    <button
                      type="button"
                      disabled={enrollingId === course._id}
                      onClick={() => handleEnroll(course._id)}
                      className="flex-1 rounded-xl bg-indigo-600 px-3 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
                    >
                      {enrollingId === course._id ? 'Đang xử lý...' : 'Ghi danh'}
                    </button>
                  </div>
                )
              }
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default HomePage;
