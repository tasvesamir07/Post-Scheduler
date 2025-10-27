import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import { useDashboard } from "../context/DashboardContext";

const statusStyles = {
  scheduled:
    "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300",
  publishing:
    "bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-300",
  published:
    "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300",
  failed: "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300",
};

const formatDate = (value) => {
  if (!value) return "Not set";
  try {
    return new Date(value).toLocaleString();
  } catch (error) {
    return value;
  }
};

const AdminDashboard = () => {
  const { user, setErrorMessage } = useDashboard();
  const navigate = useNavigate();
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    if (user.role !== "admin") {
      setErrorMessage("You need admin access to view that page.");
      setLoading(false);
      navigate("/dashboard", { replace: true });
      return;
    }

    let ignore = false;

    const fetchOverview = async () => {
      setLoading(true);
      try {
        const res = await api.get("/api/admin/overview");
        if (!ignore) {
          setOverview(res.data);
          setErrorMessage("");
        }
      } catch (err) {
        if (!ignore) {
          const message =
            err.response?.data?.message || "Failed to load admin overview.";
          setOverview(null);
          setErrorMessage(message);
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    };

    fetchOverview();

    return () => {
      ignore = true;
    };
  }, [user, navigate, setErrorMessage]);

  const stats = overview?.stats || {};

  const metricCards = useMemo(
    () => [
      {
        key: "users",
        label: "Total users",
        value: stats.users ?? 0,
      },
      {
        key: "connectedPages",
        label: "Connected pages",
        value: stats.connectedPages ?? 0,
      },
      {
        key: "posts",
        label: "All posts",
        value: stats.posts ?? 0,
      },
      {
        key: "scheduledPosts",
        label: "Scheduled posts",
        value: stats.scheduledPosts ?? 0,
        detail: `${stats.publishingPosts ?? 0} publishing now`,
      },
      {
        key: "publishedPosts",
        label: "Published posts",
        value: stats.publishedPosts ?? 0,
      },
      {
        key: "failedPosts",
        label: "Failed posts",
        value: stats.failedPosts ?? 0,
      },
    ],
    [stats]
  );

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h2 className="text-2xl font-semibold text-slate-900 dark:text-white">
          Admin overview
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Platform-level insights across users, pages, and scheduled posts.
        </p>
      </header>

      {loading ? (
        <div className="rounded-2xl border border-slate-200/70 bg-white/80 px-4 py-6 text-sm text-slate-500 shadow-sm backdrop-blur dark:border-slate-700 dark:bg-slate-900/70 dark:text-slate-300">
          Loading admin insights...
        </div>
      ) : !overview ? (
        <div className="rounded-2xl border border-slate-200/70 bg-white/80 px-4 py-6 text-sm text-slate-500 shadow-sm backdrop-blur dark:border-slate-700 dark:bg-slate-900/70 dark:text-slate-300">
          No admin data available right now.
        </div>
      ) : (
        <>
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {metricCards.map((card) => (
              <div
                key={card.key}
                className="rounded-2xl border border-slate-200/70 bg-white/80 p-4 shadow-sm backdrop-blur transition hover:shadow-md dark:border-slate-700 dark:bg-slate-900/70"
              >
                <p className="text-xs font-medium uppercase tracking-wide text-slate-400 dark:text-slate-500">
                  {card.label}
                </p>
                <p className="mt-2 text-2xl font-semibold text-slate-900 dark:text-white">
                  {card.value}
                </p>
                {card.detail && (
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {card.detail}
                  </p>
                )}
              </div>
            ))}
          </section>

          <section className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-slate-200/70 bg-white/80 p-4 shadow-sm backdrop-blur dark:border-slate-700 dark:bg-slate-900/70">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
                  Recent posts
                </h3>
                <span className="text-xs text-slate-400 dark:text-slate-500">
                  Last {overview.recentPosts.length} updates
                </span>
              </div>
              <div className="mt-4 space-y-3">
                {overview.recentPosts.length === 0 ? (
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    No posts recorded yet.
                  </p>
                ) : (
                  overview.recentPosts.map((post) => {
                    const badgeClass =
                      statusStyles[post.status] ||
                      "bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200";
                    return (
                      <article
                        key={post.id}
                        className="rounded-xl border border-slate-200/70 bg-white/70 p-3 text-sm shadow-sm dark:border-slate-700 dark:bg-slate-900/60"
                      >
                        <div className="flex items-center justify-between">
                          <span
                            className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${badgeClass}`}
                          >
                            {post.status}
                          </span>
                          <span className="text-xs text-slate-400 dark:text-slate-500">
                            #{post.id}
                          </span>
                        </div>
                        <p className="mt-2 text-slate-700 dark:text-slate-200">
                          {post.snippet || "No message content provided."}
                        </p>
                        <div className="mt-2 flex flex-wrap items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                          <span>{post.targetPageName || "No page selected"}</span>
                          <span>{formatDate(post.postTime || post.createdAt)}</span>
                        </div>
                      </article>
                    );
                  })
                )}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200/70 bg-white/80 p-4 shadow-sm backdrop-blur dark:border-slate-700 dark:bg-slate-900/70">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
                  Recent users
                </h3>
                <span className="text-xs text-slate-400 dark:text-slate-500">
                  Last {overview.recentUsers.length} sign-ins
                </span>
              </div>
              <div className="mt-4 space-y-3">
                {overview.recentUsers.length === 0 ? (
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    No users found yet.
                  </p>
                ) : (
                  overview.recentUsers.map((account) => (
                    <div
                      key={account.id}
                      className="rounded-xl border border-slate-200/70 bg-white/70 p-3 text-sm shadow-sm dark:border-slate-700 dark:bg-slate-900/60"
                    >
                      <div className="flex items-center justify-between">
                        <p className="font-medium text-slate-800 dark:text-slate-100">
                          {account.name || "Unnamed user"}
                        </p>
                        <span className="text-xs font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                          {account.role}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        {account.email || "No email on file"}
                      </p>
                      <p className="mt-2 text-xs text-slate-400 dark:text-slate-500">
                        Joined {formatDate(account.createdAt)}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </section>
        </>
      )}
    </div>
  );
};

export default AdminDashboard;
