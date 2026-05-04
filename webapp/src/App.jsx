import AdminApp from "./admin/AdminApp";
import MiniApp from "./public/MiniApp";

export default function App() {
  const isAdminRoute = window.location.pathname.startsWith("/admin");
  return isAdminRoute ? <AdminApp /> : <MiniApp />;
}
