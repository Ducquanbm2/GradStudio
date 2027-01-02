export const MAX_PREVIEW_BYTES = 5242880;
export const JOB_STATUSES = ['Chưa thực hiện', 'Đang thực hiện', 'Hoàn thành'];
export const TASK_TYPE_LABELS = {
  makeup: 'Trang điểm',
  shoot: 'Chụp ảnh',
  edit: 'Chỉnh ảnh',
};

export function getTaskTypeLabel(taskType) {
  if (
    typeof taskType === 'string' &&
    Object.prototype.hasOwnProperty.call(TASK_TYPE_LABELS, taskType)
  ) {
    return TASK_TYPE_LABELS[taskType];
  }
  return typeof taskType === 'string' && taskType ? taskType : 'Không rõ';
}

export function nextJobStatus(status) {
  const index = JOB_STATUSES.indexOf(status);
  return index >= 0 ? JOB_STATUSES[index + 1] || null : null;
}

export function validateJobDate(value, hasNativeError = false) {
  if (hasNativeError) return 'Nhập ngày hợp lệ và đầy đủ, hoặc xóa toàn bộ ngày để xem tất cả.';
  if (value === '') return true;
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value))
    return 'Nhập ngày hợp lệ theo định dạng YYYY-MM-DD.';
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(date.valueOf()) && date.toISOString().slice(0, 10) === value
    ? true
    : 'Ngày được chọn không tồn tại trong lịch.';
}

function hasControlChar(value) {
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code <= 0x1f || code === 0x7f) return true;
  }
  return false;
}

export function validatePreviewFiles(files) {
  if (!files || files.length === 0) return 'Vui lòng chọn một ảnh preview.';
  if (files.length !== 1) return 'Mỗi lần chỉ được gửi một ảnh.';
  const file = files[0];
  if (!file.name || file.name.length > 100 || /[/\\]/.test(file.name) || hasControlChar(file.name))
    return 'Tên ảnh phải có 1–100 ký tự, không chứa đường dẫn hoặc ký tự điều khiển.';
  const extension = file.name.split('.').at(-1)?.toLowerCase();
  const expectedType =
    extension === 'png' ? 'image/png' : ['jpg', 'jpeg'].includes(extension) ? 'image/jpeg' : null;
  if (!expectedType || file.type !== expectedType)
    return 'Chọn ảnh JPEG (.jpg, .jpeg) hoặc PNG (.png) có loại file khớp tên ảnh.';
  if (!Number.isSafeInteger(file.size) || file.size < 1)
    return 'Ảnh được chọn đang rỗng. Vui lòng chọn ảnh khác.';
  if (file.size > MAX_PREVIEW_BYTES) return 'Ảnh không được vượt quá 5 MiB (5.242.880 byte).';
  return true;
}
