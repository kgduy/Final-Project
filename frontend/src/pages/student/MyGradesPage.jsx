import { useEffect, useState } from 'react';
import { Award } from 'lucide-react';
import axiosClient from '../../api/axiosClient';
import { formatDateTime, getErrorMessage } from '../../utils/formatters';

const MyGradesPage = () => {
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchGrades = async () => {
      try {
        const { data } = await axiosClient.get('/assignments/my-grades');
        setSubmissions(data.submissions || []);
      } catch (err) {
        setError(getErrorMessage(err));
      } finally {
        setLoading(false);
      }
    };
    fetchGrades();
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
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Bảng điểm cá nhân</h1>
        <p className="text-sm text-slate-500">
          Tổng hợp kết quả các bài tập bạn đã nộp
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {submissions.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <Award className="mx-auto h-10 w-10 text-slate-400" />
          <p className="mt-3 font-semibold text-slate-700">
            Bạn chưa nộp bài tập nào.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3.5">Khóa học</th>
                <th className="px-5 py-3.5">Bài tập</th>
                <th className="px-5 py-3.5">Ngày nộp</th>
                <th className="px-5 py-3.5">Điểm số</th>
                <th className="px-5 py-3.5">Nhận xét</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {submissions.map((sub) => (
                <tr key={sub._id} className="hover:bg-slate-50">
                  <td className="px-5 py-4 font-medium text-slate-800">
                    {sub.assignment.course.title}
                  </td>
                  <td className="px-5 py-4 text-slate-700">{sub.assignment.title}</td>
                  <td className="px-5 py-4 text-xs text-slate-500">
                    {formatDateTime(sub.submittedAt)}
                  </td>
                  <td className="px-5 py-4">
                    {sub.score !== null ? (
                      <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
                        {sub.score} / {sub.assignment.maxScore}
                      </span>
                    ) : (
                      <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700">
                        Chờ chấm
                      </span>
                    )}
                  </td>
                  <td className="px-5 py-4 text-slate-600">
                    {sub.feedback || '—'}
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

export default MyGradesPage;
