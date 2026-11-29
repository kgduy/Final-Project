const mongoose = require('mongoose');

const materialSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Vui lòng nhập tiêu đề tài liệu'],
      trim: true
    },
    type: {
      type: String,
      enum: ['pdf', 'video', 'reading'],
      required: [true, 'Loại tài liệu không hợp lệ']
    },
    url: {
      type: String,
      trim: true,
      default: ''
    },
    fileName: {
      type: String,
      trim: true,
      default: ''
    },
    content: {
      type: String,
      default: ''
    }
  },
  {
    timestamps: true
  }
);

const courseSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Vui lòng nhập tên khóa học'],
      trim: true,
      maxlength: [150, 'Tên khóa học tối đa 150 ký tự']
    },
    description: {
      type: String,
      required: [true, 'Vui lòng nhập mô tả khóa học'],
      trim: true
    },
    category: {
      type: String,
      required: [true, 'Vui lòng chọn danh mục khóa học'],
      trim: true,
      default: 'Lập trình Web'
    },
    teacher: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    status: {
      type: String,
      enum: ['open', 'closed'],
      default: 'open'
    },
    materials: [materialSchema]
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model('Course', courseSchema);
