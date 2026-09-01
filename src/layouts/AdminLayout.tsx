import { Outlet } from 'react-router-dom';
import Sidebar from '@/components/layout/Sidebar';
import TopNavbar from '@/components/layout/TopNavbar';

export default function AdminLayout() {
  return (
    <div className="min-h-screen bg-navy-950">
      <Sidebar />
      <div className="lg:pl-64">
        <TopNavbar />
        <main className="p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}


