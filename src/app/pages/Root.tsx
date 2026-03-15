import { Outlet } from "react-router";
import { TopNav } from "../components/TopNav";
import { Sidebar } from "../components/Sidebar";
import { LiveDataProvider } from "../../contexts/LiveDataContext";

export default function Root() {
  return (
    <LiveDataProvider>
      <div className="min-h-screen bg-[#F5F7FA]">
        <TopNav />
        <Sidebar />
        <main className="ml-64 mt-16 p-6">
          <Outlet />
        </main>
      </div>
    </LiveDataProvider>
  );
}
