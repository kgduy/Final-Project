import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  BookOpen,
  ClipboardList,
  Download,
  Plus,
  Trash2,
  Users
} from 'lucide-react';
import axiosClient from '../../api/axiosClient';
import {
  formatDate,
  formatDateTime,
  getErrorMessage,
  resolveAssetUrl
} from '../../utils/formatters';

const TeacherCourseManagePage = () => {
  const { id } = useParams();

  const [course, setCourse] = useState(null);
  const [assignments, setAssignments] = useState([]);
  const [students, setStudents] = useState([]);
  const [activeTab, setActiveTab] = useState('materials');
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState({ type: '', text: '' });

  // Material form state
  const [matForm, setMatForm] = useState({
    title: '',
    type: 'pdf',
    url: '',
    content: ''
  });
  const [matFile, setMatFile] = useState(null);
  const [addingMat, setAddingMat] = useState(false);

  // Assignment form state
  const [assignForm, setAssignForm] = useState({
    title: '',
    description: '',
    dueDate: '',
    maxScore: 10
  });
  const [addingAssign, setAddingAssign] = useState(false);

  // Grading state
  const [selectedAssignment, setSelectedAssignment] = useState(null);
  const [submissions, setSubmissions] = useState([]);
  const [gradeInputs, setGradeInputs] = useState({});

  const loadAll = async () => {
    setLoading(true);
    try {
      const [courseRes, assignRes, studentRes] = await Promise.all([
        axiosClient.get(`/courses/${id}`),
        axiosClient.get(`/assignments/course/${id}`),
        axiosClient.get(`/enrollments/course/${id}/students`)
      ]);
      setCourse(courseRes.data.course);
      setAssignments(assignRes.data.assignments || []);
      setStudents(studentRes.data.students || []);
    } catch (err) {
      setBanner({ type: 'error', text: getErrorMessage(err) });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, [id]);

  const handleAddMaterial = async (e) => {
    e.preventDefault();
    setAddingMat(true);
    setBanner({ type: '', text: '' });
    try {
      const formData = new FormData();
      formData.append('title', matForm.title);
      formData.append('type', matForm.type);
      if (matForm.url) formData.append('url', matForm.url);
      if (matForm.content) formData.append('content', matForm.content);
      if (matFile) formData.append('file', matFile);

      const { data } = await axiosClient.post(`/courses/${id}/materials`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setCourse((prev) => ({ ...prev, materials: data.materials }));
      setMatForm({ title: '', type: 'pdf', url: '', content: '' });
      setMatFile(null);
      setBanner({ type: 'success', text: 'Đã thêm tài liệu vào khóa học.' });
    } catch (err) {
      setBanner({ type: 'error', text: getErrorMessage(err) });
    } finally {
      setAddingMat(false);
    }
  };

  const handleDeleteMaterial = async (materialId) => {
    try {
      const { data } = await axiosClient.delete(
        `/courses/${id}/materials/${materialId}`
      );
      setCourse((prev) => ({ ...prev, materials: data.materials }));
      setBanner({ type: 'success', text: 'Đã xóa tài liệu.' });
    } catch (err) {
      setBanner({ type: 'error', text: getErrorMessage(err) });
    }
  };

  const handleCreateAssignment = async (e) => {
    e.preventDefault();
    setAddingAssign(true);
    setBanner({ type: '', text: '' });
    try {
      await axiosClient.post(`/assignments/course/${id}`, assignForm);
      setAssignForm({ title: '', description: '', dueDate: '', maxScore: 10 });
      const assignRes = await axiosClient.get(`/assignments/course/${id}`);
      setAssignments(assignRes.data.assignments || []);
      setBanner({ type: 'success', text: 'Đã tạo bài tập mới.' });
    } catch (err) {
      setBanner({ type: 'error', text: getErrorMessage(err) });
    } finally {
      setAddingAssign(false);
    }
  };

  const handleDeleteAssignment = async (assignmentId) => {
    if (!window.confirm('Xóa bài tập này cùng các bài nộp?')) return;
    try {
      await axiosClient.delete(`/assignments/${assignmentId}`);
      setAssignments((prev) => prev.filter((a) => a._id !== assignmentId));
      if (selectedAssignment?._id === assignmentId) {
        setSelectedAssignment(null);
        setSubmissions([]);
      }
      setBanner({ type: 'success', text: 'Đã xóa bài tập.' });
    } catch (err) {
      setBanner({ type: 'error', text: getErrorMessage(err) });
    }
  };

  const openSubmissions = async (assignment) => {
    setSelectedAssignment(assignment);
    try {
      const { data } = await axiosClient.get(
        `/assignments/${assignment._id}/submissions`
      );
      const list = data.submissions || [];
      setSubmissions(list);
      const inputs = {};
      list.forEach((s) => {
        inputs[s._id] = {
          score: s.score ?? '',
          feedback: s.feedback || ''
        };
      });
      setGradeInputs(inputs);
    } catch (err) {
      setBanner({ type: 'error', text: getErrorMessage(err) });
    }
  };

  const handleGrade = async (submissionId) => {
    const payload = gradeInputs[submissionId];
    try {
      const { data } = await axiosClient.patch(
        `/assignments/submissions/${submissionId}/grade`,
        payload
      );
      setSubmissions((prev) =>
        prev.map((s) => (s._id === submissionId ? data.submission : s))
      );
      setBanner({ type: 'success', text: 'Lưu điểm và nhận xét thành công!' });
    } catch (err) {
      setBanner({ type: 'error', text: getErrorMessage(err) });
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
    return <p className="text-center text-slate-500">Không tìm thấy khóa học.</p>;
  }

  return (
    <div className="space-y-6">
      <Link
        to="/teacher/dashboard"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600"
      >
        <ArrowLeft className="h-4 w-4" />
        Quay lại danh sách lớp học
      </Link>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
          {course.category}
        </span>
        <h1 className="mt-2 text-2xl font-bold text-slate-900">{course.title}</h1>
        <p className="mt-1 text-sm text-slate-600">{course.description}</p>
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

      <div className="flex flex-wrap gap-2 border-b border-slate-200">
        <button
          type="button"
          onClick={() => setActiveTab('materials')}
          className={`inline-flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold ${
            activeTab === 'materials'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-slate-500'
          }`}
        >
          <BookOpen className="h-4 w-4" />
          Tài liệu ({course.materials?.length || 0})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('assignments')}
          className={`inline-flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold ${
            activeTab === 'assignments'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-slate-500'
          }`}
        >
          <ClipboardList className="h-4 w-4" />
          Bài tập &amp; Chấm điểm ({assignments.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('students')}
          className={`inline-flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold ${
            activeTab === 'students'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-slate-500'
          }`}
        >
          <Users className="h-4 w-4" />
          Sinh viên ghi danh ({students.length})
        </button>
      </div>

      {activeTab === 'materials' && (
        <div className="grid gap-6 lg:grid-cols-3">
          <form
            onSubmit={handleAddMaterial}
            className="h-fit rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <h2 className="mb-4 flex items-center gap-2 text-base font-bold text-slate-900">
              <Plus className="h-4 w-4 text-indigo-600" />
              Đăng tải tài liệu
            </h2>
            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Tiêu đề tài liệu
                </label>
                <input
                  type="text"
                  required
                  value={matForm.title}
                  onChange={(e) => setMatForm({ ...matForm, title: e.target.value })}
                  placeholder="VD: Slide Chương 1"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Loại tài liệu
                </label>
                <select
                  value={matForm.type}
                  onChange={(e) => setMatForm({ ...matForm, type: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500"
                >
                  <option value="pdf">Tài liệu PDF</option>
                  <option value="video">Video Link (YouTube/URL)</option>
                  <option value="reading">Bài đọc (Text)</option>
                </select>
              </div>

              {matForm.type === 'pdf' && (
                <>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Upload file PDF (từ máy)
                    </label>
                    <input
                      type="file"
                      accept=".pdf,.doc,.docx"
                      onChange={(e) => setMatFile(e.target.files?.[0] || null)}
                      className="w-full text-xs text-slate-600"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Hoặc nhập URL file PDF
                    </label>
                    <input
                      type="url"
                      value={matForm.url}
                      onChange={(e) => setMatForm({ ...matForm, url: e.target.value })}
                      placeholder="https://..."
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500"
                    />
                  </div>
                </>
              )}

              {matForm.type === 'video' && (
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Đường dẫn Video
                  </label>
                  <input
                    type="url"
                    required
                    value={matForm.url}
                    onChange={(e) => setMatForm({ ...matForm, url: e.target.value })}
                    placeholder="https://www.youtube.com/watch?v=..."
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500"
                  />
                </div>
              )}

              {matForm.type === 'reading' && (
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Nội dung bài đọc
                  </label>
                  <textarea
                    rows={5}
                    required
                    value={matForm.content}
                    onChange={(e) => setMatForm({ ...matForm, content: e.target.value })}
                    placeholder="Nhập nội dung bài giảng..."
                    className="w-full rounded-xl border border-slate-300 p-3 text-sm outline-none focus:border-indigo-500"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={addingMat}
                className="w-full rounded-xl bg-indigo-600 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
              >
                {addingMat ? 'Đang tải lên...' : 'Thêm tài liệu'}
              </button>
            </div>
          </form>

          <div className="space-y-3 lg:col-span-2">
            {course.materials.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
                Chưa có tài liệu nào trong lớp học này.
              </div>
            ) : (
              course.materials.map((mat) => (
                <div
                  key={mat._id}
                  className="flex items-start justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
                >
                  <div>
                    <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-semibold uppercase text-slate-600">
                      {mat.type}
                    </span>
                    <h3 className="mt-1 font-bold text-slate-900">{mat.title}</h3>
                    {mat.url && (
                      <a
                        href={resolveAssetUrl(mat.url)}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-1 inline-block text-xs font-medium text-indigo-600 hover:underline"
                      >
                        {mat.fileName || mat.url}
                      </a>
                    )}
                    {mat.content && (
                      <p className="mt-1 line-clamp-2 text-xs text-slate-600">
                        {mat.content}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteMaterial(mat._id)}
                    className="rounded-lg p-2 text-rose-600 hover:bg-rose-50"
                    title="Xóa tài liệu"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {activeTab === 'assignments' && (
        <div className="space-y-6">
          <form
            onSubmit={handleCreateAssignment}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <h2 className="mb-4 text-base font-bold text-slate-900">
              Tạo bài tập mới
            </h2>
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Tiêu đề bài tập
                </label>
                <input
                  type="text"
                  required
                  value={assignForm.title}
                  onChange={(e) =>
                    setAssignForm({ ...assignForm, title: e.target.value })
                  }
                  placeholder="VD: Bài tập tuần 1 - REST API"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Điểm tối đa
                </label>
                <input
                  type="number"
                  min={1}
                  required
                  value={assignForm.maxScore}
                  onChange={(e) =>
                    setAssignForm({ ...assignForm, maxScore: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Yêu cầu bài tập
                </label>
                <input
                  type="text"
                  required
                  value={assignForm.description}
                  onChange={(e) =>
                    setAssignForm({ ...assignForm, description: e.target.value })
                  }
                  placeholder="Mô tả nội dung cần nộp..."
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Hạn nộp
                </label>
                <input
                  type="datetime-local"
                  required
                  value={assignForm.dueDate}
                  onChange={(e) =>
                    setAssignForm({ ...assignForm, dueDate: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500"
                />
              </div>
            </div>
            <div className="mt-4 flex justify-end">
              <button
                type="submit"
                disabled={addingAssign}
                className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
              >
                {addingAssign ? 'Đang tạo...' : 'Tạo bài tập'}
              </button>
            </div>
          </form>

          <div className="grid gap-6 lg:grid-cols-2">
            <div className="space-y-3">
              <h3 className="font-bold text-slate-800">Danh sách bài tập</h3>
              {assignments.length === 0 ? (
                <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
                  Chưa có bài tập nào.
                </div>
              ) : (
                assignments.map((assign) => (
                  <div
                    key={assign._id}
                    className={`rounded-2xl border bg-white p-4 shadow-sm ${
                      selectedAssignment?._id === assign._id
                        ? 'border-indigo-500 ring-2 ring-indigo-100'
                        : 'border-slate-200'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h4 className="font-bold text-slate-900">{assign.title}</h4>
                        <p className="mt-1 text-xs text-slate-600">
                          {assign.description}
                        </p>
                        <p className="mt-2 text-xs text-slate-500">
                          Hạn: {formatDateTime(assign.dueDate)} • Đã nộp:{' '}
                          {assign.submissionCount || 0}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteAssignment(assign._id)}
                        className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => openSubmissions(assign)}
                      className="mt-3 rounded-xl bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                    >
                      Xem bài nộp &amp; Chấm điểm
                    </button>
                  </div>
                ))
              )}
            </div>

            <div className="space-y-3">
              <h3 className="font-bold text-slate-800">
                {selectedAssignment
                  ? `Bài nộp: ${selectedAssignment.title}`
                  : 'Chọn bài tập bên trái để chấm điểm'}
              </h3>
              {selectedAssignment && submissions.length === 0 && (
                <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
                  Chưa có sinh viên nào nộp bài tập này.
                </div>
              )}
              {submissions.map((sub) => (
                <div
                  key={sub._id}
                  className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-bold text-slate-900">{sub.student?.name}</p>
                      <p className="text-xs text-slate-500">{sub.student?.email}</p>
                    </div>
                    <span className="text-xs text-slate-400">
                      {formatDateTime(sub.submittedAt)}
                    </span>
                  </div>

                  {sub.textAnswer && (
                    <p className="mt-3 whitespace-pre-line rounded-xl bg-slate-50 p-3 text-xs text-slate-700">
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
                      Tải bài làm ({sub.fileName || 'File'})
                    </a>
                  )}

                  <div className="mt-3 grid gap-2 border-t border-slate-100 pt-3 sm:grid-cols-3">
                    <input
                      type="number"
                      min={0}
                      max={selectedAssignment.maxScore}
                      step="0.5"
                      placeholder={`Điểm (0-${selectedAssignment.maxScore})`}
                      value={gradeInputs[sub._id]?.score ?? ''}
                      onChange={(e) =>
                        setGradeInputs((prev) => ({
                          ...prev,
                          [sub._id]: {
                            ...prev[sub._id],
                            score: e.target.value
                          }
                        }))
                      }
                      className="rounded-xl border border-slate-300 px-3 py-1.5 text-xs outline-none focus:border-indigo-500"
                    />
                    <input
                      type="text"
                      placeholder="Nhận xét cho sinh viên..."
                      value={gradeInputs[sub._id]?.feedback ?? ''}
                      onChange={(e) =>
                        setGradeInputs((prev) => ({
                          ...prev,
                          [sub._id]: {
                            ...prev[sub._id],
                            feedback: e.target.value
                          }
                        }))
                      }
                      className="rounded-xl border border-slate-300 px-3 py-1.5 text-xs outline-none focus:border-indigo-500 sm:col-span-2"
                    />
                    <button
                      type="button"
                      onClick={() => handleGrade(sub._id)}
                      className="rounded-xl bg-emerald-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 sm:col-span-3"
                    >
                      Lưu điểm
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'students' && (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3.5">Sinh viên</th>
                <th className="px-5 py-3.5">Email</th>
                <th className="px-5 py-3.5">Ngày ghi danh</th>
                <th className="px-5 py-3.5">Tiến trình</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {students.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-5 py-8 text-center text-slate-500">
                    Chưa có sinh viên nào ghi danh vào lớp học này.
                  </td>
                </tr>
              ) : (
                students.map((item) => (
                  <tr key={item.enrollmentId}>
                    <td className="px-5 py-3.5 font-medium text-slate-900">
                      {item.student.name}
                    </td>
                    <td className="px-5 py-3.5 text-slate-600">
                      {item.student.email}
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-500">
                      {formatDate(item.enrolledAt)}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2">
                        <div className="h-2 w-28 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-indigo-600"
                            style={{ width: `${item.progressPercent}%` }}
                          />
                        </div>
                        <span className="text-xs font-semibold text-slate-700">
                          {item.progressPercent}%
                        </span>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default TeacherCourseManagePage;
