// Public mock demo account suggestions matching docs/api/01-auth.md.
// Contains no bearer tokens and never imports mock/data/seed.mjs.
export const DEMO_ACCOUNTS = [
  {
    id: 'u-linh',
    label: 'Linh · Khách hàng',
    roleLabel: 'Khách hàng',
    email: 'linh@gradstudio.test',
    password: 'linh-demo',
  },
  {
    id: 'u-thao',
    label: 'Thảo · Admin',
    roleLabel: 'Admin',
    email: 'thao@gradstudio.test',
    password: 'thao-demo',
  },
  {
    id: 'u-mai',
    label: 'Mai · Make-up',
    roleLabel: 'Nhân sự · Make-up',
    email: 'mai@gradstudio.test',
    password: 'mai-demo',
  },
  {
    id: 'u-tuan',
    label: 'Tuấn · Chụp ảnh',
    roleLabel: 'Nhân sự · Chụp ảnh',
    email: 'tuan@gradstudio.test',
    password: 'tuan-demo',
  },
  {
    id: 'u-superadmin',
    label: 'Quản trị viên cấp cao',
    roleLabel: 'Quản trị viên cấp cao',
    email: 'superadmin@gradstudio.test',
    password: 'superadmin-demo',
  },
];
