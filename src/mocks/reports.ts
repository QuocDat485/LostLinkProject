import type { Report } from '../types/report'

export const mockReports: Report[] = [
  {
    id: 'LL-001',
    type: 'LOST',
    title: 'Ví da màu đen',
    category: 'Ví & phụ kiện',
    location: 'Thư viện',
    postedLabel: '2 giờ trước',
    description:
      'Ví da màu đen bị thất lạc gần khu vực bàn đọc.',
  },
  {
    id: 'LL-002',
    type: 'FOUND',
    title: 'Tai nghe Bluetooth',
    category: 'Điện tử',
    location: 'Khu tự học',
    postedLabel: '3 giờ trước',
    description:
      'Nhặt được tai nghe không dây tại khu tự học.',
  },
  {
    id: 'LL-003',
    type: 'LOST',
    title: 'Balo xanh navy',
    category: 'Balo & túi',
    location: 'Căn tin',
    postedLabel: '5 giờ trước',
    description:
      'Balo màu xanh navy bị thất lạc sau giờ nghỉ trưa.',
  },
  {
    id: 'LL-004',
    type: 'FOUND',
    title: 'Thẻ sinh viên',
    category: 'Giấy tờ',
    location: 'Tòa nhà A',
    postedLabel: '6 giờ trước',
    description:
      'Nhặt được thẻ sinh viên. Thông tin cá nhân không được công khai.',
  },
  {
    id: 'LL-005',
    type: 'LOST',
    title: 'Sạc dự phòng',
    category: 'Điện tử',
    location: 'Phòng học B203',
    postedLabel: 'Hôm qua',
    description:
      'Sạc dự phòng màu trắng để quên tại phòng học.',
  },
  {
    id: 'LL-006',
    type: 'FOUND',
    title: 'Bình nước xanh',
    category: 'Khác',
    location: 'Sân trường',
    postedLabel: 'Hôm qua',
    description:
      'Bình nước màu xanh được nhặt gần sân trường.',
  },
]