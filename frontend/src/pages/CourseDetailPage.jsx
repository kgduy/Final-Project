import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Circle,
  ClipboardList,
  Download,
  ExternalLink,
  FileText,
  Lock,
  Upload,
  Video
} from 'lucide-react';
import axiosClient from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';
import {
  formatDateTime,
  getErrorMessage,
  getYoutubeEmbedUrl,
  resolveAssetUrl
} from '../utils/formatters';

const CourseDetailPage = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [course, setCourse] = useState(null);
  const [hasAccess, setHasAccess] = useState(false);
  const [isEnrolled, setIsEnrolled] = useState(false);
  const [completedMaterials, setCompletedMaterials] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [activeTab, setActiveTab] = useState('materials');
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState({ type: '', text: '' });

  // Submission state per assignment
  const [submittingId, setSubmittingId] = useState(null);
  const [textAnswers, setTextAnswers] = useState({});
  const [files, setFiles] = useState({});

  const loadCourse = async () => {
    setLoading(true);
    try {
      const { data } = await axiosClient.get(`/courses/${id}`);
      setCourse(data.course);
      setHasAccess(data.hasAccess);
      setIsEnrolled(data.isEnrolled);
      setCompletedMaterials(data.completedMaterials || []);

      if (data.hasAccess) {
        const assignRes = await axiosClient.get(`/assignments/course/${id}`);
        setAssignments(assignRes.data.assignments || []);
      }
    } catch (error) {
      setBanner({ type: 'error', text: getErrorMessage(error) });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCourse();
  }, [id, user]);

  const handleEnroll = async () => {
    if (!user) {
      navigate('/login');
      return;
    }
    try {
      await axiosClient.post('/enrollments', { courseId: id });
      setBanner({ type: 'success', text: 'Ghi danh thành công! Bạn đã có thể học ngay.' });
      await loadCourse();
    } catch (error) {
      setBanner({ type: 'error', text: getErrorMessage(error) });
    }
  };

  const handleToggleMaterial = async (materialId) => {
    try {
      const { data } = await axiosClient.patch(`/enrollments/${id}/progress`, {
        materialId
      });
      setCompletedMaterials(data.completedMaterials || []);
    } catch (error) {
      setBanner({ type: 'error', text: getErrorMessage(error) });
    }
  };

  const handleSubmitAssignment = async (e, assignmentId) => {
    e.preventDefault();
    setSubmittingId(assignmentId);
    setBanner({ type: '', text: '' });

    try {
      const formData = new FormData();
      if (textAnswers[assignmentId]) {
        formData.append('textAnswer', textAnswers[assignmentId]);
      }
      if (files[assignmentId]) {
        formData.append('file', files[assignmentId]);
      }

      await axiosClient.post(`/assignments/${assignmentId}/submit`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      setBanner({ type: 'success', text: 'Nộp bài tập thành công!' });
      const assignRes = await axiosClient.get(`/assignments/course/${id}`);
      setAssignments(assignRes.data.assignments || []);
    } catch (error) {
      setBanner({ type: 'error', text: getErrorMessage(error) });
    } finally {
      setSubmittingId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" />
      </div>
    );
  }

  if (!course) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
        <p className="font-semibold text-slate-700">Không tìm thấy khóa học.</p>
        <Link to="/" className="mt-3 inline-block text-sm font-medium text-indigo-600">
          Quay lại trang chủ
        </Link>
      </div>
    );
  }

  const completedSet = new Set(completedMaterials.map((m) => m.toString()));
  const totalItems = (course.materials?.length || 0) + assignments.length;
  const submittedCount = assignments.filter((a) => a.mySubmission).length;
  const completedCount = completedMaterials.length + submittedCount;
  const progressPercent =
    totalItems > 0 ? Math.min(100, Math.round((completedCount / totalItems) * 100)) : 0;

  return (
    <div className="space-y-6">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600"
      >
        <ArrowLeft className="h-4 w-4" />
        Quay lại danh sách khóa học
      </Link>

      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-start">
          <div>
            <span className="inline-flex rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
              {course.category}
            </span>
            <h1 className="mt-3 text-2xl font-extrabold text-slate-900 sm:text-3xl">
              {course.title}
            </h1>
            <p className="mt-2 max-w-3xl text-sm text-slate-600 sm:text-base">
              {course.description}
            </p>
            <div className="mt-4 flex flex-wrap gap-4 text-xs font-medium text-slate-500">
              <span>Giảng viên: {course.teacher?.name}</span>
              <span>• {course.materialCount} tài liệu</span>
              <span>• {course.assignmentCount} bài tập</span>
              <span>• {course.enrollmentCount} sinh viên đã ghi danh</span>
            </div>
          </div>

          {!isEnrolled && (!user || user.role === 'student') && course.status === 'open' && (
            <button
              type="button"
              onClick={handleEnroll}
              className="shrink-0 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"
            >
              Ghi danh ngay
            </button>
          )}
        </div>

        {isEnrolled && (
          <div className="mt-6 rounded-2xl border border-indigo-100 bg-indigo-50/60 p-4">
            <div className="mb-1.5 flex items-center justify-between text-xs font-semibold text-indigo-900">
              <span>Tiến trình học tập của bạn</span>
              <span>{progressPercent}%</span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-indigo-100">
              <div
                className="h-full rounded-full bg-indigo-600 transition-all"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        )}
      </div>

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

      {!hasAccess ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <Lock className="mx-auto h-10 w-10 text-slate-400" />
          <h2 className="mt-3 text-lg font-bold text-slate-800">
            Nội dung dành cho sinh viên đã ghi danh
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Hãy đăng nhập với tài khoản Sinh viên và nhấn &ldquo;Ghi danh ngay&rdquo; để xem
            tài liệu và làm bài tập.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex gap-2 border-b border-slate-200">
            <button
              type="button"
              onClick={() => setActiveTab('materials')}
              className={`inline-flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold ${
                activeTab === 'materials'
                  ? 'border-indigo-600 text-indigo-600'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <BookOpen className="h-4 w-4" />
              Tài liệu học tập ({course.materials?.length || 0})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('assignments')}
              className={`inline-flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold ${
                activeTab === 'assignments'
                  ? 'border-indigo-600 text-indigo-600'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <ClipboardList className="h-4 w-4" />
              Bài tập ({assignments.length})
            </button>
          </div>

          {activeTab === 'materials' && (
            <div className="space-y-4">
              {course.materials.length === 0 ? (
                <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
                  Giảng viên chưa đăng tải tài liệu nào.
                </div>
              ) : (
                course.materials.map((mat) => {
                  const isDone = completedSet.has(mat._id.toString());
                  const embedUrl = mat.type === 'video' ? getYoutubeEmbedUrl(mat.url) : null;

                  return (
                    <div
                      key={mat._id}
                      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                            {mat.type === 'video' ? (
                              <Video className="h-5 w-5" />
                            ) : (
                              <FileText className="h-5 w-5" />
                            )}
                          </span>
                          <div>
                            <h3 className="font-bold text-slate-900">{mat.title}</h3>
                            <span className="text-xs font-medium uppercase text-slate-400">
                              {mat.type === 'pdf'
                                ? 'Tài liệu PDF'
                                : mat.type === 'video'
                                ? 'Video bài giảng'
                                : 'Bài đọc'}
                            </span>
                          </div>
                        </div>

                        {user?.role === 'student' && (
                          <button
                            type="button"
                            onClick={() => handleToggleMaterial(mat._id)}
                            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold ${
                              isDone
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'border border-slate-200 text-slate-600 hover:bg-slate-50'
                            }`}
                          >
                            {isDone ? (
                              <>
                                <CheckCircle2 className="h-4 w-4" />
                                Đã hoàn thành
                              </>
                            ) : (
                              <>
                                <Circle className="h-4 w-4" />
                                Đánh dấu đã học
                              </>
                            )}
                          </button>
                        )}
                      </div>

                      {mat.type === 'reading' && (
                        <div className="mt-4 whitespace-pre-line rounded-xl bg-slate-50 p-4 text-sm leading-relaxed text-slate-700">
                          {mat.content}
                        </div>
                      )}

                      {mat.type === 'pdf' && mat.url && (
                        <div className="mt-4">
                          <a
                            href={resolveAssetUrl(mat.url)}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-2 rounded-xl bg-indigo-50 px-4 py-2 text-sm font-semibold text-indigo-700 hover:bg-indigo-100"
                          >
                            <Download className="h-4 w-4" />
                            Mở / Tải tài liệu {mat.fileName ? `(${mat.fileName})` : 'PDF'}
                          </a>
                        </div>
                      )}

                      {mat.type === 'video' && mat.url && (
                        <div className="mt-4 space-y-2">
                          {embedUrl ? (
                            <div className="aspect-video w-full max-w-2xl overflow-hidden rounded-xl border border-slate-200">
                              <iframe
                                src={embedUrl}
                                title={mat.title}
                                className="h-full w-full"
                                allowFullScreen
                              />
                            </div>
                          ) : null}
                          <a
                            href={mat.url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 text-sm font-medium text-indigo-600 hover:underline"
                          >
                            <ExternalLink className="h-4 w-4" />
                            Mở liên kết video
                          </a>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          )}

          {activeTab === 'assignments' && (
            <div className="space-y-4">
              {assignments.length === 0 ? (
                <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
                  Chưa có bài tập nào trong khóa học này.
                </div>
              ) : (
                assignments.map((assign) => {
                  const sub = assign.mySubmission;
                  const isGraded = sub && sub.score !== null;

                  return (
                    <div
                      key={assign._id}
                      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <h3 className="text-lg font-bold text-slate-900">
                            {assign.title}
                          </h3>
                          <p className="mt-1 text-sm text-slate-600">
                            {assign.description}
                          </p>
                          <p className="mt-2 text-xs font-medium text-slate-500">
                            Hạn nộp: {formatDateTime(assign.dueDate)} • Điểm tối đa:{' '}
                            {assign.maxScore}
                          </p>
                        </div>

                        {user?.role === 'student' && (
                          <span
                            className={`rounded-full px-3 py-1 text-xs font-semibold ${
                              isGraded
                                ? 'bg-emerald-50 text-emerald-700'
                                : sub
                                ? 'bg-amber-50 text-amber-700'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {isGraded
                              ? `Điểm: ${sub.score}/${assign.maxScore}`
                              : sub
                              ? 'Đã nộp - Chờ chấm'
                              : 'Chưa nộp'}
                          </span>
                        )}
                      </div>

                      {sub && (
                        <div className="mt-4 rounded-xl bg-slate-50 p-4 text-sm">
                          <p className="font-semibold text-slate-800">
                            Bài nộp gần nhất ({formatDateTime(sub.submittedAt)}):
                          </p>
                          {sub.textAnswer && (
                            <p className="mt-1 whitespace-pre-line text-slate-700">
                              {sub.textAnswer}
                            </p>
                          )}
                          {sub.fileUrl && (
                            <a
                              href={resolveAssetUrl(sub.fileUrl)}
                              target="_blank"
                              rel="noreferrer"
                              className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:underline"
                            >
                              <Download className="h-3.5 w-3.5" />
                              Xem file đã nộp ({sub.fileName || 'Tải xuống'})
                            </a>
                          )}
                          {sub.feedback && (
                            <p className="mt-2 border-t border-slate-200 pt-2 text-xs text-emerald-800">
                              <span className="font-semibold">Nhận xét của GV:</span>{' '}
                              {sub.feedback}
                            </p>
                          )}
                        </div>
                      )}

                      {user?.role === 'student' && !isGraded && (
                        <form
                          onSubmit={(e) => handleSubmitAssignment(e, assign._id)}
                          className="mt-4 space-y-3 border-t border-slate-100 pt-4"
                        >
                          <textarea
                            rows={3}
                            value={textAnswers[assign._id] ?? ''}
                            onChange={(e) =>
                              setTextAnswers((prev) => ({
                                ...prev,
                                [assign._id]: e.target.value
                              }))
                            }
                            placeholder="Nhập câu trả lời trực tiếp (hoặc tải file bên dưới)..."
                            className="w-full rounded-xl border border-slate-300 p-3 text-sm outline-none focus:border-indigo-500"
                          />
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-300 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50">
                              <Upload className="h-4 w-4" />
                              <span>
                                {files[assign._id]?.name || 'Đính kèm file (PDF/DOC/ZIP)'}
                              </span>
                              <input
                                type="file"
                                className="hidden"
                                onChange={(e) =>
                                  setFiles((prev) => ({
                                    ...prev,
                                    [assign._id]: e.target.files?.[0] || null
                                  }))
                                }
                              />
                            </label>
                            <button
                              type="submit"
                              disabled={submittingId === assign._id}
                              className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
                            >
                              {submittingId === assign._id
                                ? 'Đang nộp...'
                                : sub
                                ? 'Cập nhật bài nộp'
                                : 'Nộp bài'}
                            </button>
                          </div>
                        </form>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default CourseDetailPage;
