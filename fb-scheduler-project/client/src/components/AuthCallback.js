import React, { useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";

// Simple hook to get URL query params
function useQuery() {
  return new URLSearchParams(useLocation().search);
}

const AuthCallback = () => {
  const query = useQuery();
  const navigate = useNavigate();

  useEffect(() => {
    const token = query.get("token");
    const connected = query.get("connected");

    if (token) {
      localStorage.setItem("token", token);
      if (connected === "true") {
        sessionStorage.setItem("fb_connected", "true");
      }

      navigate("/dashboard");
    } else {
      // No token found, something went wrong
      navigate("/login");
    }
  }, [query, navigate]);

  // Show a simple loading message
  return (
    <div className="flex items-center justify-center min-h-screen">
      Loading...
    </div>
  );
};

export default AuthCallback;
