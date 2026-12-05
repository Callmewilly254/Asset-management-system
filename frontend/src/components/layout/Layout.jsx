import Header from "./Header";
import Sidebar from "./Sidebar";
import "../../styles/layout.css";

export default function Layout({ children }) {
  return (
    <div className="app-layout">
      <Sidebar />

      <div className="content-wrapper">
        <Header />

        <main className="main-content">
          {children}
        </main>
      </div>
    </div>
  );
}