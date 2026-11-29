import { useEffect, useState } from 'react';
import { BookOpen, Lock, Shield, Trash2, Unlock, Users } from 'lucide-react';
import axiosClient from '../../api/axiosClient';
import { getErrorMessage, getRoleLabel } from '../../utils/formatters';

const AdminDashboardPage = () => {
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [courses, setCourses] = useState([]);
  const [activeTab, setActiveTab] = useState('users');
  const [roleFilter, setRoleFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState({ type: '', text: '' });

  const loadAdminData = async () => {
    setLoading(true);
    try {
      const [statsRes, usersRes, coursesRes] = await Promise.all([
        axiosClient.get('/admin/stats'),
        axiosClient.get('/admin/users', {
          params: {
            ...(roleFilter !== 'all' && { role: roleFilter }),
            ...(searchQuery.trim() && { q: searchQuery.trim() })
          }
        }),
        axiosClient.get('/admin/courses')
      ]);
      setStats(statsRes.data.stats);
      setUsers(usersRes.data.users || []);
      setCourses(coursesRes.data.courses || []);
    } catch (err) {
      setBanner({ type: 'error', text: getErrorMessage(err) });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAdminData();
  }, [roleFilter]);

  const handleToggleLock = async (userId) => {
    setBanner({ type: '', text: '' });
    try {
      const { data } = await axiosClient.patch(`/admin/users/${userId}/toggle-lock`);
      setUsers((prev) =>
        prev.map((u) => (u._id === userId ? data.user : u))
      );
      setBanner({ type: 'success', text: data.message });
    } catch (err) {
      setBanner({ type: 'error', text: getErrorMessage(err) });
    }
  };

  const handleToggleCourseStatus = async (course) => {
    const nextStatus = course.status === 'open' ? 'closed' : 'open';
    try {
      const { data } = await axiosClient.patch(`/admin/courses/${course._id}`, {
        status: nextStatus
      });
      setCourses((prev) =>
        prev.map((c) =>
          c._id === course._id ? { ...c, status: data.course.status } : c
        )
      );
      setBanner({ type: 'success', text: 'Đã cập nhật trạng thái khóa học.' });
    } catch (err) {
      setBanner({ type: 'error', text: getErrorMessage(err) });
    }
  };

  const handleDeleteCourse = async (courseId) => {
    if (!window.confirm('Xóa khóa học này khỏi hệ thống?')) return;
    try {
      await axiosClient.delete(`/admin/courses/${courseId}`);
      setCourses((prev) => prev.filter((c) => c._id !== courseId));
      setBanner({ type: 'success', text: 'Đã xóa khóa học.' });
    } catch (err) {
      setBanner({ type: 'error', text: getErrorMessage(err) });
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold text-slate-900">
          <Shield className="h-6 w-6 text-indigo-600" />
          Quản trị Hệ thống (Admin)
        </h1>
        <p className="text-sm text-slate-500">
          Quản lý người dùng, khóa/mở khóa tài khoản và kiểm soát danh mục khóa học
        </p>
      </div>

      {stats && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-xs font-semibold uppercase text-slate-400">
              Tổng người dùng
            </p>
            <p className="mt-2 text-3xl font-extrabold text-slate-900">
              {stats.totalUsers}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {stats.teachers} GV • {stats.students} SV
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-xs font-semibold uppercase text-slate-400">
              Tài khoản bị khóa
            </p>
            <p className="mt-2 text-3xl font-extrabold text-rose-600">
              {stats.lockedUsers}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-xs font-semibold uppercase text-slate-400">
              Tổng khóa học
            </p>
            <p className="mt-2 text-3xl font-extrabold text-indigo-600">
              {stats.totalCourses}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {stats.openCourses} khóa đang mở
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-xs font-semibold uppercase text-slate-400">
              Tổng lượt ghi danh
            </p>
            <p className="mt-2 text-3xl font-extrabold text-emerald-600">
              {stats.totalEnrollments}
            </p>
          </div>
        </div>
      )}

      {banner.text && (
        <div
          className={`rounded-xl border px-4 py-3 text-sm font-medium ${
            banner.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-rose-200 bg-rose-50 text-rose-800'
          }`}
        >
          {banner.text}
        </div>
      )}

      <div className="flex gap-2 border-b border-slate-200">
        <button
          type="button"
          onClick={() => setActiveTab('users')}
          className={`inline-flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold ${
            activeTab === 'users'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-slate-500'
          }`}
        >
          <Users className="h-4 w-4" />
          Quản lý người dùng ({users.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('courses')}
          className={`inline-flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold ${
            activeTab === 'courses'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-slate-500'
          }`}
        >
          <BookOpen className="h-4 w-4" />
          Quản lý khóa học ({courses.length})
        </button>
      </div>

      {loading ? (
        <div className="flex min-h-[30vh] items-center justify-center">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" />
        </div>
      ) : activeTab === 'users' ? (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-3">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm tên hoặc email..."
              className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm outline-none focus:border-indigo-500"
            />
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm outline-none"
            >
              <option value="all">Tất cả vai trò</option>
              <option value="student">Sinh viên</option>
              <option value="teacher">Giảng viên</option>
              <option value="admin">Quản trị viên</option>
            </select>
            <button
              type="button"
              onClick={loadAdminData}
              className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              Lọc
            </button>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Họ tên</th>
                  <th className="px-5 py-3.5">Email</th>
                  <th className="px-5 py-3.5">Vai trò</th>
                  <th className="px-5 py-3.5">Trạng thái</th>
                  <th className="px-5 py-3.5 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => (
                  <tr key={u._id} className="hover:bg-slate-50">
                    <td className="px-5 py-3.5 font-medium text-slate-900">
                      {u.name}
                    </td>
                    <td className="px-5 py-3.5 text-slate-600">{u.email}</td>
                    <td className="px-5 py-3.5">
                      <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                        {getRoleLabel(u.role)}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          u.isLocked
                            ? 'bg-rose-50 text-rose-700'
                            : 'bg-emerald-50 text-emerald-700'
                        }`}
                      >
                        {u.isLocked ? 'Đã khóa' : 'Hoạt động'}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      {u.role !== 'admin' && (
                        <button
                          type="button"
                          onClick={() => handleToggleLock(u._id)}
                          className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold ${
                            u.isLocked
                              ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                              : 'bg-rose-50 text-rose-700 hover:bg-rose-100'
                          }`}
                        >
                          {u.isLocked ? (
                            <>
                              <Unlock className="h-3.5 w-3.5" />
                              Mở khóa
                            </>
                          ) : (
                            <>
                              <Lock className="h-3.5 w-3.5" />
                              Khóa
                            </>
                          )}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3.5">Khóa học</th>
                <th className="px-5 py-3.5">Danh mục</th>
                <th className="px-5 py-3.5">Giảng viên</th>
                <th className="px-5 py-3.5">Sinh viên</th>
                <th className="px-5 py-3.5">Trạng thái</th>
                <th className="px-5 py-3.5 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {courses.map((course) => (
                <tr key={course._id} className="hover:bg-slate-50">
                  <td className="px-5 py-3.5 font-medium text-slate-900">
                    {course.title}
                  </td>
                  <td className="px-5 py-3.5 text-slate-600">{course.category}</td>
                  <td className="px-5 py-3.5 text-slate-600">
                    {course.teacher?.name}
                  </td>
                  <td className="px-5 py-3.5 text-slate-600">
                    {course.enrollmentCount}
                  </td>
                  <td className="px-5 py-3.5">
                    <button
                      type="button"
                      onClick={() => handleToggleCourseStatus(course)}
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        course.status === 'open'
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {course.status === 'open' ? 'Đang mở' : 'Đã đóng'}
                    </button>
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => handleDeleteCourse(course._id)}
                      className="inline-flex items-center gap-1 rounded-xl bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Xóa
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default AdminDashboardPage;
