import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, ArrowRight } from 'lucide-react';
import axiosClient from '../../api/axiosClient';
import { formatDate, getErrorMessage } from '../../utils/formatters';

const MyCoursesPage = () => {
  const [enrollments, setEnrollments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchEnrollments = async () => {
      try {
        const { data } = await axiosClient.get('/enrollments/my-courses');
        setEnrollments(data.enrollments || []);
      } catch (err) {
        setError(getErrorMessage(err));
      } finally {
        setLoading(false);
      }
    };
    fetchEnrollments();
  }, []);

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Khóa học của tôi</h1>
          <p className="text-sm text-slate-500">
            Theo dõi tiến trình học tập và truy cập nhanh các lớp đã ghi danh
          </p>
        </div>
        <Link
          to="/"
          className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          + Tìm thêm khóa học
        </Link>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {enrollments.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <BookOpen className="mx-auto h-10 w-10 text-slate-400" />
          <p className="mt-3 font-semibold text-slate-700">
            Bạn chưa ghi danh khóa học nào.
          </p>
          <Link
            to="/"
            className="mt-3 inline-block text-sm font-semibold text-indigo-600 hover:underline"
          >
            Khám phá các lớp học đang mở
          </Link>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {enrollments.map((item) => (
            <div
              key={item.enrollmentId}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                    {item.course.category}
                  </span>
                  <span className="text-xs text-slate-400">
                    Ghi danh: {formatDate(item.enrolledAt)}
                  </span>
                </div>
                <h2 className="mt-3 text-lg font-bold text-slate-900">
                  {item.course.title}
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Giảng viên: {item.course.teacher?.name}
                </p>

                <div className="mt-4">
                  <div className="mb-1 flex justify-between text-xs font-semibold text-slate-700">
                    <span>Tiến trình hoàn thành</span>
                    <span>{item.progressPercent}%</span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-indigo-600"
                      style={{ width: `${item.progressPercent}%` }}
                    />
                  </div>
                  <p className="mt-2 text-xs text-slate-500">
                    Tài liệu: {item.completedMaterialsCount}/{item.totalMaterials} • Bài
                    tập đã nộp: {item.submittedAssignmentsCount}/{item.totalAssignments}
                  </p>
                </div>
              </div>

              <Link
                to={`/courses/${item.course._id}`}
                className="mt-5 inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-50 px-4 py-2.5 text-sm font-semibold text-indigo-700 hover:bg-indigo-100"
              >
                Vào lớp học
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default MyCoursesPage;
