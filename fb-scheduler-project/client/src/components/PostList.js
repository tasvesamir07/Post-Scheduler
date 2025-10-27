import React, { useMemo } from "react";
import api from "../services/api";

const statusStyles = {
  scheduled:
    "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300",
  publishing: "bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-300",
  published:
    "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300",
  failed: "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300",
};

const PostListSection = ({
  emptyMessage,
  posts,
  onDelete,
  onEdit,
  onRetry,
  baseApiUrl,
}) => {
  if (!posts || posts.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-200 px-4 py-6 text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
        {emptyMessage}
      </div>
    );
  }

  const formatDate = (value) => {
    if (!value) return "No schedule";
    try {
      return new Date(value).toLocaleString();
    } catch {
      return value;
    }
  };

  return (
    <div className="space-y-4">
      {posts.map((post) => {
        const canDelete = ["scheduled", "publishing"].includes(post.status);
        const canEdit = canDelete || post.status === "published";
        const canRetry = post.status === "failed";
        const mediaUrl = post.mediaUrl
          ? `${baseApiUrl}/uploads/${post.mediaUrl}`
          : null;
        const statusClass =
          statusStyles[post.status] || "bg-slate-200 text-slate-700";
        const isPublishedLink =
          post.status === "published" && post.facebookPostUrl;

        const openFacebookPost = () => {
          if (isPublishedLink && typeof window !== "undefined") {
            window.open(post.facebookPostUrl, "_blank", "noopener,noreferrer");
          }
        };

        let actionButtons = null;
        if (canRetry) {
          actionButtons = (
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={(event) => {
                  event.stopPropagation();
                  onRetry && onRetry(post.id);
                }}
                className="inline-flex items-center rounded-full border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:border-sky-400 hover:text-sky-600 dark:border-slate-700 dark:text-slate-300 dark:hover:border-sky-400 dark:hover:text-sky-300"
              >
                Retry
              </button>
              <button
                onClick={(event) => {
                  event.stopPropagation();
                  onDelete && onDelete(post.id);
                }}
                className="inline-flex items-center rounded-full border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:border-red-400 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:text-slate-300 dark:hover:border-red-400 dark:hover:text-red-300"
              >
                Delete
              </button>
            </div>
          );
        } else if (canEdit || canDelete) {
          actionButtons = (
            <div className="flex items-center gap-2">
              {canEdit && (
                <button
                  onClick={(event) => {
                    event.stopPropagation();
                    onEdit && onEdit(post);
                  }}
                  className="inline-flex items-center rounded-full border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:border-sky-400 hover:text-sky-600 dark:border-slate-700 dark:text-slate-300 dark:hover:border-sky-400 dark:hover:text-sky-300"
                >
                  Edit
                </button>
              )}
              {canDelete && (
                <button
                  onClick={(event) => {
                    event.stopPropagation();
                    onDelete && onDelete(post.id);
                  }}
                  className="inline-flex items-center rounded-full border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:border-red-400 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:text-slate-300 dark:hover:border-red-400 dark:hover:text-red-300"
                >
                  Delete
                </button>
              )}
            </div>
          );
        }

        return (
          <article
            key={post.id}
            role={isPublishedLink ? "link" : undefined}
            tabIndex={isPublishedLink ? 0 : undefined}
            onClick={openFacebookPost}
            onKeyDown={(event) => {
              if (isPublishedLink && event.key === "Enter") {
                openFacebookPost();
              }
            }}
            className={`space-y-4 rounded-2xl border border-slate-200/70 bg-white/80 p-5 shadow-sm backdrop-blur dark:border-slate-700 dark:bg-slate-900/70 ${
              isPublishedLink
                ? "cursor-pointer transition hover:border-sky-400 hover:shadow-lg"
                : ""
            }`}
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                  {post.targetPageName || "Facebook"}
                </p>
                <p className="text-xs text-slate-400 dark:text-slate-500">
                  {formatDate(post.postTime)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] uppercase tracking-wide text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                  {post.targetType === "profile" ? "Profile" : "Page"}
                </span>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${statusClass}`}
                >
                  {post.status}
                </span>
              </div>
            </div>

            <p className="whitespace-pre-wrap text-sm text-slate-700 dark:text-slate-100">
              {post.content}
            </p>

            {post.firstComment && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
                <p className="font-semibold">First comment</p>
                <p className="mt-1 whitespace-pre-wrap">{post.firstComment}</p>
              </div>
            )}

            {mediaUrl && (
              <p className="text-xs text-slate-400 dark:text-slate-500">
                Media attached: {post.mediaType || "file"}
              </p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs text-slate-400 dark:text-slate-500">
                {post.facebookPostId && (
                  <span className="mr-2">
                    FB ID: {post.facebookPostId.slice(0, 10)}...
                  </span>
                )}
                {isPublishedLink && (
                  <span className="text-sky-600 dark:text-sky-400">
                    View on Facebook ↗
                  </span>
                )}
              </div>

              {actionButtons}
            </div>
          </article>
        );
      })}
    </div>
  );
};

const PostList = ({
  posts = [],
  loading = false,
  onDelete,
  onEdit,
  onRetry,
}) => {
  const baseApiUrl = useMemo(
    () => api.defaults.baseURL?.replace(/\/+$/, "") || "http://localhost:5000",
    []
  );

  if (loading) {
    return (
      <div className="rounded-2xl border border-slate-200/70 bg-white/80 px-4 py-6 text-sm text-slate-500 shadow-sm backdrop-blur dark:border-slate-700 dark:bg-slate-900/70 dark:text-slate-400">
        Loading posts...
      </div>
    );
  }

  if (!posts || posts.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-200 px-4 py-6 text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
        No posts yet. Create a post to see it here.
      </div>
    );
  }

  const scheduledPosts = posts
    .filter((post) => ["scheduled", "publishing"].includes(post.status))
    .sort((a, b) => new Date(a.postTime) - new Date(b.postTime));
  const publishedPosts = posts
    .filter((post) => post.status === "published")
    .sort((a, b) => new Date(b.postTime) - new Date(a.postTime));
  const failedPosts = posts
    .filter((post) => post.status === "failed")
    .sort((a, b) => new Date(b.postTime) - new Date(a.postTime));

  return (
    <div className="space-y-6">
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
            Upcoming posts
          </h2>
          <span className="text-xs text-slate-400 dark:text-slate-500">
            {scheduledPosts.length} scheduled
          </span>
        </div>
        <PostListSection
          emptyMessage="No scheduled posts at the moment."
          posts={scheduledPosts}
          onDelete={onDelete}
          onEdit={onEdit}
          onRetry={onRetry}
          baseApiUrl={baseApiUrl}
        />
      </section>

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
            Published posts
          </h2>
          <span className="text-xs text-slate-400 dark:text-slate-500">
            {publishedPosts.length} live
          </span>
        </div>
        <PostListSection
          emptyMessage="Posts you publish will appear here."
          posts={publishedPosts}
          onDelete={onDelete}
          onEdit={onEdit}
          onRetry={onRetry}
          baseApiUrl={baseApiUrl}
        />
      </section>

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
            Failed posts
          </h2>
          <span className="text-xs text-slate-400 dark:text-slate-500">
            {failedPosts.length} need attention
          </span>
        </div>
        <PostListSection
          emptyMessage="Great! No failed posts right now."
          posts={failedPosts}
          onDelete={onDelete}
          onEdit={onEdit}
          onRetry={onRetry}
          baseApiUrl={baseApiUrl}
        />
      </section>
    </div>
  );
};

export default PostList;
