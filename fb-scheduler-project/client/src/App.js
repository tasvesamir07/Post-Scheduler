import React from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  Outlet,
} from "react-router-dom";
import Login from "./components/Login";
import AuthCallback from "./components/AuthCallback";
import DashboardLayout from "./components/DashboardLayout";
import { ThemeProvider } from "./context/ThemeContext";
import { DashboardProvider } from "./context/DashboardContext";
import DashboardHome from "./pages/DashboardHome";
import CreatePostPage from "./pages/CreatePostPage";
import ConnectFacebookPage from "./pages/ConnectFacebookPage";
import AdminDashboard from "./pages/AdminDashboard";

const PrivateOutlet = () => {
  const token = localStorage.getItem("token");
  return token ? <Outlet /> : <Navigate to="/login" />;
};

function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/auth/callback" element={<AuthCallback />} />

          <Route element={<PrivateOutlet />}>
            <Route
              element={
                <DashboardProvider>
                  <DashboardLayout />
                </DashboardProvider>
              }
            >
              <Route index element={<Navigate to="dashboard" replace />} />
              <Route path="dashboard" element={<DashboardHome />} />
              <Route path="create" element={<CreatePostPage />} />
              <Route path="connect" element={<ConnectFacebookPage />} />
              <Route path="admin" element={<AdminDashboard />} />
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
    </ThemeProvider>
  );
}

export default App;
