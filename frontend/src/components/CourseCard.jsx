import { Link } from 'react-router-dom';
import { BookOpen, FileText, Users } from 'lucide-react';

const CourseCard = ({ course, action }) => (
  <div className="course-card flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
    <div>
      <div className="mb-3 flex items-center justify-between gap-2">
        <span className="inline-flex items-center rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700">
          {course.category || 'Chung'}
        </span>
        <span
          className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
            course.status === 'open'
              ? 'bg-emerald-50 text-emerald-700'
              : 'bg-slate-100 text-slate-600'
          }`}
        >
          {course.status === 'open' ? 'Đang mở' : 'Đã đóng'}
        </span>
      </div>

      <Link to={`/courses/${course._id}`}>
        <h3 className="line-clamp-2 text-lg font-bold text-slate-900 hover:text-indigo-600">
          {course.title}
        </h3>
      </Link>

      <p className="mt-2 line-clamp-3 text-sm text-slate-600">
        {course.description}
      </p>
    </div>

    <div className="mt-5 border-t border-slate-100 pt-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
        <span className="inline-flex items-center gap-1 font-medium text-slate-700">
          <BookOpen className="h-3.5 w-3.5 text-indigo-500" />
          {course.teacher?.name || 'Giảng viên'}
        </span>
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1">
            <FileText className="h-3.5 w-3.5" />
            {course.materialCount ?? course.materials?.length ?? 0} tài liệu
          </span>
          <span className="inline-flex items-center gap-1">
            <Users className="h-3.5 w-3.5" />
            {course.enrollmentCount ?? 0} SV
          </span>
        </div>
      </div>

      {action}
    </div>
  </div>
);

export default CourseCard;
