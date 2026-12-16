import dynamic from "next/dynamic";

const AdminDashboardView = dynamic(
  () =>
    import("@/components/sites/auraflix/AdminDashboardView").then(
      (m) => m.AdminDashboardView
    ),
  {
    loading: () => (
      <div className="flex min-h-screen items-center justify-center bg-[#14151c] text-sm text-gray-400">
        Đang tải PhimMoi Admin Studio...
      </div>
    ),
  }
);

export default function AdminPage() {
  return <AdminDashboardView />;
}
