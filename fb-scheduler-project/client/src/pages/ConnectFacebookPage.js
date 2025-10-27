import React, { useState } from "react";
import ConnectFacebook from "../components/ConnectFacebook";
import { useDashboard } from "../context/DashboardContext";
import api from "../services/api";

const ConnectFacebookPage = () => {
  const {
    user,
    setUser,
    setSuccessMessage,
    setErrorMessage,
    refreshUser,
  } = useDashboard();
  const [availablePages, setAvailablePages] = useState([]);
  const [loadingAvailable, setLoadingAvailable] = useState(false);

  const handleRequestAvailable = async () => {
    setLoadingAvailable(true);
    try {
      const res = await api.get("/auth/facebook/pages");
      const updatedUser = {
        ...user,
        facebookPages: res.data.savedPages || [],
        facebookProfile: res.data.facebookProfile || user.facebookProfile,
      };
      setUser(updatedUser);
      setAvailablePages(res.data.availablePages || []);
      setErrorMessage("");
      setSuccessMessage("Fetched available Facebook pages.");
      return res.data;
    } catch (err) {
      const message =
        err.response?.data?.message ||
        "Unable to fetch Facebook pages. Please retry.";
      setErrorMessage(message);
      return null;
    } finally {
      setLoadingAvailable(false);
    }
  };

  const handleSavePages = async ({ pageIds = [], defaultPageId } = {}) => {
    try {
      const res = await api.post("/auth/facebook/pages", {
        pageIds,
        defaultPageId,
      });
      setUser(res.data.user);
      setErrorMessage("");
      setSuccessMessage(res.data.message || "Facebook pages updated.");
      return res.data;
    } catch (err) {
      const message =
        err.response?.data?.message ||
        "Failed to update your Facebook pages. Please try again.";
      setErrorMessage(message);
      return null;
    }
  };

  const handleStatusChange = async (updatedUser) => {
    if (updatedUser) {
      setUser(updatedUser);
      setErrorMessage("");
      setSuccessMessage("Facebook account connected successfully.");
    } else {
      await refreshUser();
    }
  };

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h2 className="text-2xl font-semibold text-slate-900 dark:text-white">
          Connect Facebook
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Authorize your account and manage Facebook Pages. Personal profiles cannot receive automated posts.
        </p>
      </header>

      <ConnectFacebook
        user={user}
        connectedPages={user?.facebookPages || []}
        facebookProfile={user?.facebookProfile || null}
        availablePages={availablePages}
        loadingAvailable={loadingAvailable}
        onRequestAvailable={handleRequestAvailable}
        onSavePages={handleSavePages}
        onStatusChange={handleStatusChange}
        onSetSuccess={setSuccessMessage}
        onSetError={setErrorMessage}
      />
    </div>
  );
};

export default ConnectFacebookPage;

