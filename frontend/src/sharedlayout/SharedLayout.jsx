import { Outlet } from "react-router-dom";
import Footer from "../components/layout/Footer";
import Header from "../components/layout/Header";
import MobileBottomNav from "../components/layout/MobileBottomNav";

export default function SharedLayout() {
  return (
    <div className="app-shell">
      <Header />
      <main className="app-main">
        <Outlet />
      </main>
      <Footer />
      <MobileBottomNav />
    </div>
  );
}
