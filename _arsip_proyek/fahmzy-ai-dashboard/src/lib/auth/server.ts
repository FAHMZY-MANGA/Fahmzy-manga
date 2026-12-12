import type { UserProfile } from './client';

export interface SchoolTaskRecord {
  id: string;
  studentName: string;
  subject: string;
  taskTitle: string;
  status: 'Completed' | 'In Progress';
  streak: number;
  updatedAt: string;
}

export function getAdminMonitoringData(): SchoolTaskRecord[] {
  return [
    {
      id: 'TSK-01',
      studentName: 'Fahmzy (Admin)',
      subject: 'Matematika & Statistik',
      taskTitle: 'Uji Regresi Linear Berganda (SPSS)',
      status: 'Completed',
      streak: 12,
      updatedAt: 'Hari ini, 21:15 WIB',
    },
    {
      id: 'TSK-02',
      studentName: 'Rizky Pratama',
      subject: 'Bahasa Indonesia',
      taskTitle: 'Analisis Struktur Teks Anekdot',
      status: 'Completed',
      streak: 7,
      updatedAt: 'Hari ini, 19:40 WIB',
    },
    {
      id: 'TSK-03',
      studentName: 'Aulia Putri',
      subject: 'Pemrograman Web',
      taskTitle: 'Integrasi REST API & OAuth 2.0',
      status: 'In Progress',
      streak: 5,
      updatedAt: 'Kemarin, 20:10 WIB',
    },
  ];
}