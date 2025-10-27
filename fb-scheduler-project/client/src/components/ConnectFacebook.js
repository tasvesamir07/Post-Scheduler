import React, { useEffect, useMemo, useState } from "react";
import api from "../services/api";

const ConnectFacebook = ({
  user,
  connectedPages = [],
  facebookProfile = null,
  availablePages = [],
  loadingAvailable = false,
  onRequestAvailable,
  onSavePages,
  onStatusChange,
  onSetSuccess,
  onSetError,
}) => {
  const [localError, setLocalError] = useState("");
  const [localMessage, setLocalMessage] = useState("");
  const [selectedNewPages, setSelectedNewPages] = useState([]);
  const [showAvailable, setShowAvailable] = useState(false);

  useEffect(() => {
    if (connectedPages.length === 0) {
      setSelectedNewPages([]);
    }
  }, [connectedPages]);

  useEffect(() => {
    if (
      user.facebookConnected &&
      connectedPages.length > 0 &&
      !localMessage
    ) {
      setLocalMessage("Your Facebook pages are synced automatically.");
    }
  }, [user.facebookConnected, connectedPages.length, localMessage]);

  useEffect(() => {
    onSetError?.(localError || "");
  }, [localError, onSetError]);

  const baseApiUrl =
    api.defaults.baseURL?.replace(/\/+$/, "") || "http://localhost:5000";

  const availableToConnect = useMemo(
    () =>
      (availablePages || []).filter(
        (page) =>
          !connectedPages.some(
            (connected) => connected.pageId === page.pageId
          )
      ),
    [availablePages, connectedPages]
  );

  const defaultPage = useMemo(
    () => connectedPages.find((page) => page.isDefault),
    [connectedPages]
  );

  const handleConnectClick = () => {
    const token = localStorage.getItem("token");
    if (!token) {
      setLocalError("Please log in again before connecting Facebook.");
      return;
    }
    window.location.href = `${baseApiUrl}/auth/facebook?token=${encodeURIComponent(
      token
    )}`;
  };

  const handleLoadAvailablePages = async () => {
    setLocalError("");
    const response = await onRequestAvailable?.();
    if (response) {
      setShowAvailable(true);
      setLocalMessage("Fetched available Facebook pages.");
    }
  };

  const togglePageSelection = (pageId) => {
    setSelectedNewPages((prev) =>
      prev.includes(pageId)
        ? prev.filter((id) => id !== pageId)
        : [...prev, pageId]
    );
  };

  const handleAddSelectedPages = async () => {
    if (selectedNewPages.length === 0) {
      setLocalError("Select at least one page to connect.");
      return;
    }
    setLocalError("");
    const response = await onSavePages?.({
      pageIds: selectedNewPages,
      defaultPageId: defaultPage?.pageId,
    });
    if (response) {
      setSelectedNewPages([]);
      setLocalMessage(response.message || "Pages connected successfully.");
      if (onStatusChange) {
        onStatusChange(response.user);
      }
      onSetSuccess?.("Facebook pages connected successfully.");
      setShowAvailable(false);
    }
  };

  const handleSetDefault = async (pageId) => {
    const response = await onSavePages?.({
      pageIds: [],
      defaultPageId: pageId,
    });
    if (response) {
      setLocalMessage("Default page updated.");
      onSetSuccess?.("Default page updated.");
    }
  };

  return (
    <div className="relative overflow-hidden rounded-3xl border border-slate-200/70 bg-white/80 p-6 shadow-sm backdrop-blur dark:border-slate-800/70 dark:bg-slate-900/80">
      <div className="absolute -left-20 top-6 h-32 w-32 rounded-full bg-sky-200/30 blur-2xl dark:bg-sky-600/10" />
      <div className="absolute -right-24 bottom-0 h-32 w-32 rounded-full bg-indigo-200/20 blur-2xl dark:bg-indigo-600/10" />

      <div className="relative space-y-5">
        <div>
          <span className="inline-flex items-center rounded-full bg-sky-100 px-3 py-1 text-xs font-semibold uppercase tracking-[0.3em] text-sky-700 dark:bg-sky-900/40 dark:text-sky-300">
            Facebook
          </span>
          <h2 className="mt-3 text-xl font-semibold text-slate-900 dark:text-white">
            Connect your Facebook pages
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Authorize once and we'll sync the pages you manage automatically.
            Choose a default page or add more anytime.
          </p>
        </div>

        {localError && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-800/60 dark:bg-red-900/30 dark:text-red-200">
            {localError}
          </div>
        )}
        {localMessage && !localError && (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-900/20 dark:text-emerald-200">
            {localMessage}
          </div>
        )}

        {!user.facebookConnected && (
          <div className="space-y-3 rounded-2xl border border-dashed border-slate-300 px-5 py-6 text-center dark:border-slate-700">
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Connect your Facebook account to fetch the pages you manage.
            </p>
            <button
              onClick={handleConnectClick}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white shadow hover:bg-sky-500"
            >
              <span className="text-lg">Link</span>
              Connect Facebook Account
            </button>
          </div>
        )}

        {user.facebookConnected && (
          <div className="space-y-4">
            {facebookProfile && (
              <div className="rounded-xl border border-slate-200 px-4 py-3 dark:border-slate-700">
                <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                  {facebookProfile.name || "My Facebook Profile"}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Personal profile connected. Facebook no longer allows third-party apps to post to personal timelines.
                </p>
              </div>
            )}

            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                  Connected pages
                </h3>
                <span className="text-xs text-slate-400 dark:text-slate-500">
                  Synced automatically after login
                </span>
              </div>
              {connectedPages.length === 0 ? (
                <div className="rounded-xl border border-slate-200 px-4 py-4 text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
                  No pages connected yet. Use the button below to refresh your permissions.
                </div>
              ) : (
                <ul className="space-y-3">
                  {connectedPages.map((page) => (
                    <li
                      key={page.pageId}
                      className="flex items-center justify-between rounded-xl border border-slate-200 px-4 py-3 text-sm dark:border-slate-700"
                    >
                      <div>
                        <p className="font-semibold text-slate-800 dark:text-slate-100">
                          {page.name}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {page.pageId}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        {page.isDefault && (
                          <span className="rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-300">
                            Default
                          </span>
                        )}
                        {!page.isDefault && (
                          <button
                            onClick={() => handleSetDefault(page.pageId)}
                            className="rounded-full border border-slate-200 px-3 py-1 text-xs font-medium text-slate-600 transition hover:border-sky-400 hover:text-sky-600 dark:border-slate-700 dark:text-slate-300 dark:hover:border-sky-500 dark:hover:text-sky-300"
                          >
                            Set default
                          </button>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                  Add more pages
                </h3>
                <button
                  onClick={handleLoadAvailablePages}
                  className="text-xs font-medium text-sky-600 hover:underline dark:text-sky-400"
                  disabled={loadingAvailable}
                >
                  {loadingAvailable ? "Loading..." : "Refresh list"}
                </button>
              </div>
              {showAvailable && (
                <div className="space-y-3 rounded-xl border border-slate-200 px-4 py-4 dark:border-slate-700">
                  {availableToConnect.length === 0 ? (
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                      No additional pages found. Refresh your permissions if you recently gained access.
                    </p>
                  ) : (
                    <>
                      <div className="space-y-2">
                        {availableToConnect.map((page) => (
                          <label
                            key={page.pageId}
                            className="flex cursor-pointer items-center gap-3 rounded-lg border border-slate-200 px-3 py-2 text-sm transition hover:border-sky-400 hover:bg-sky-50 dark:border-slate-700 dark:hover:border-sky-500 dark:hover:bg-slate-800/80"
                          >
                            <input
                              type="checkbox"
                              checked={selectedNewPages.includes(page.pageId)}
                              onChange={() => togglePageSelection(page.pageId)}
                              className="h-4 w-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500 dark:border-slate-600 dark:bg-slate-900"
                            />
                            <div>
                              <p className="font-medium text-slate-700 dark:text-slate-200">
                                {page.name}
                              </p>
                              {page.category && (
                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                  {page.category}
                                </p>
                              )}
                            </div>
                          </label>
                        ))}
                      </div>
                      <button
                        onClick={handleAddSelectedPages}
                        className="w-full rounded-full bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-700 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
                      >
                        Connect selected pages
                      </button>
                    </>
                  )}
                </div>
              )}
            </section>

            <div className="flex flex-wrap gap-2 text-xs text-slate-400 dark:text-slate-500">
              <span>Need to refresh tokens?</span>
              <button
                onClick={handleConnectClick}
                className="font-semibold text-sky-600 hover:underline dark:text-sky-400"
              >
                Reconnect Facebook
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ConnectFacebook;

