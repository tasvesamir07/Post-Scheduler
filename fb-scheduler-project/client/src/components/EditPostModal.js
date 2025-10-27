import React, { useEffect, useMemo, useState } from "react";
import api from "../services/api";

const toDateTimeLocal = (value) => {
  if (!value) {
    const now = new Date();
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
    return now.toISOString().slice(0, 16);
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "";
  }
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 16);
};

const EditPostModal = ({ post, onCancel, onSave }) => {
  const initialDateTime = useMemo(
    () => toDateTimeLocal(post.postTime),
    [post.postTime]
  );
  const baseApiUrl = useMemo(
    () => api.defaults.baseURL?.replace(/\/+$/, "") || "http://localhost:5000",
    []
  );
  const fallbackMediaType = useMemo(() => {
    if (post.mediaType) {
      return post.mediaType;
    }
    if (!post.mediaUrl) return null;
    const extension = post.mediaUrl.split(".").pop()?.toLowerCase() || "";
    const videoExtensions = ["mp4", "mov", "avi", "mkv", "webm", "wmv"];
    return videoExtensions.includes(extension) ? "video" : "image";
  }, [post.mediaType, post.mediaUrl]);
  const defaultMediaPreview = useMemo(() => {
    if (!post.mediaUrl) return null;
    return `${baseApiUrl}/uploads/${post.mediaUrl}`;
  }, [baseApiUrl, post.mediaUrl]);
  const [content, setContent] = useState(post.content || "");
  const [firstComment, setFirstComment] = useState(post.firstComment || "");
  const [postTime, setPostTime] = useState(initialDateTime);
  const [postNow, setPostNow] = useState(false);
  const [mediaFile, setMediaFile] = useState(null);
  const [mediaPreview, setMediaPreview] = useState(defaultMediaPreview);
  const [mediaType, setMediaType] = useState(fallbackMediaType);
  const [removeMedia, setRemoveMedia] = useState(false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const isScheduled = ["scheduled", "publishing"].includes(post.status);
  const isPublished = post.status === "published";

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setSaving(true);

    try {
      let payload;
      let options = {};

      if (isScheduled) {
        payload = new FormData();
        payload.append("content", content);
        payload.append("firstComment", firstComment || "");
        if (postNow) {
          payload.append("postNow", "true");
        } else if (postTime) {
          const isoTime = new Date(postTime).toISOString();
          payload.append("postTime", isoTime);
        }
        if (mediaFile) {
          payload.append("media", mediaFile);
        } else if (removeMedia) {
          payload.append("removeMedia", "true");
        }
        options = { isFormData: true };
      } else {
        payload = {
          content,
          firstComment,
        };
      }

      options = { ...options, status: post.status };

      await onSave(post.id, payload, options);
    } catch (err) {
      const message =
        err?.response?.data?.message ||
        err?.message ||
        "Failed to update the post.";
      setError(message);
    } finally {
      setSaving(false);
    }
  };

  useEffect(() => {
    setMediaPreview(defaultMediaPreview);
    setMediaType(fallbackMediaType);
    setMediaFile(null);
    setRemoveMedia(false);
  }, [defaultMediaPreview, fallbackMediaType, post.id]);

  useEffect(() => {
    if (!mediaFile) return undefined;
    const url = URL.createObjectURL(mediaFile);
    setMediaPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [mediaFile]);

  const handleMediaChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setMediaFile(file);
    setRemoveMedia(false);
    if (file.type.startsWith("video/")) {
      setMediaType("video");
    } else if (file.type.startsWith("image/")) {
      setMediaType("image");
    } else {
      setMediaType(null);
    }
  };

  const handleClearNewMedia = () => {
    setMediaFile(null);
    setRemoveMedia(false);
    setMediaPreview(defaultMediaPreview);
    setMediaType(fallbackMediaType);
  };

  const handleToggleRemoveMedia = () => {
    if (removeMedia) {
      setRemoveMedia(false);
      setMediaPreview(defaultMediaPreview);
      setMediaType(fallbackMediaType);
    } else {
      setRemoveMedia(true);
      setMediaFile(null);
      setMediaPreview(null);
      setMediaType(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 px-4 py-6">
      <div className="w-full max-w-xl rounded-3xl border border-slate-200/70 bg-white p-6 shadow-2xl dark:border-slate-800/70 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-200 pb-4 dark:border-slate-700">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
            Edit post
          </h2>
          <button
            onClick={onCancel}
            className="text-sm font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
          >
            Cancel
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-5">
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-700 dark:border-red-800/60 dark:bg-red-900/30 dark:text-red-200">
              {error}
            </div>
          )}

          {isPublished && (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Changes apply immediately to the live Facebook post. Media cannot
              be changed once published.
            </p>
          )}

          <div className="space-y-2">
            <label
              htmlFor="edit-content"
              className="text-sm font-medium text-slate-600 dark:text-slate-300"
            >
              Message
            </label>
            <textarea
              id="edit-content"
              value={content}
              onChange={(event) => setContent(event.target.value)}
              rows={5}
              className="w-full rounded-xl border border-slate-200 bg-white/80 px-4 py-3 text-sm shadow-sm outline-none transition focus:border-sky-400 focus:ring-2 focus:ring-sky-300/50 dark:border-slate-700 dark:bg-slate-900/60 dark:text-slate-100 dark:focus:border-sky-500"
              required
            />
          </div>

          <div className="space-y-2">
            <label
              htmlFor="edit-first-comment"
              className="text-sm font-medium text-slate-600 dark:text-slate-300"
            >
              First comment
            </label>
            <textarea
              id="edit-first-comment"
              value={firstComment}
              onChange={(event) => setFirstComment(event.target.value)}
              rows={3}
              className="w-full rounded-xl border border-slate-200 bg-white/80 px-4 py-3 text-sm shadow-sm outline-none transition focus:border-sky-400 focus:ring-2 focus:ring-sky-300/50 dark:border-slate-700 dark:bg-slate-900/60 dark:text-slate-100 dark:focus:border-sky-500"
            />
          </div>

          {isScheduled && (
            <>
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-600 dark:text-slate-300">
                  Media
                </label>
                <div className="space-y-3 rounded-xl border border-slate-200 p-3 dark:border-slate-700">
                  {mediaPreview ? (
                    <div className="overflow-hidden rounded-lg border border-slate-200 dark:border-slate-700">
                      {mediaType === "video" ? (
                        <video
                          src={mediaPreview}
                          controls
                          className="w-full"
                          muted
                        />
                      ) : (
                        <img
                          src={mediaPreview}
                          alt="Attached media preview"
                          className="w-full"
                        />
                      )}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {removeMedia
                        ? "This post will be saved without media."
                        : "No media attached to this post yet."}
                    </p>
                  )}
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="inline-flex cursor-pointer items-center rounded-full border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:border-sky-400 hover:text-sky-600 dark:border-slate-700 dark:text-slate-300 dark:hover:border-sky-400 dark:hover:text-sky-300">
                      <input
                        type="file"
                        accept="image/*,video/*"
                        className="hidden"
                        onChange={handleMediaChange}
                      />
                      {defaultMediaPreview ? "Replace media" : "Add media"}
                    </label>
                    {mediaFile && defaultMediaPreview && (
                      <button
                        type="button"
                        onClick={handleClearNewMedia}
                        className="inline-flex items-center rounded-full border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:border-slate-300 dark:border-slate-700 dark:text-slate-300 dark:hover:border-slate-600"
                      >
                        Use existing
                      </button>
                    )}
                    {defaultMediaPreview && !mediaFile && (
                      <button
                        type="button"
                        onClick={handleToggleRemoveMedia}
                        className={`inline-flex items-center rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                          removeMedia
                            ? "border-amber-200 text-amber-600 hover:border-amber-300 hover:text-amber-700 dark:border-amber-800/60 dark:text-amber-300 dark:hover:border-amber-700 dark:hover:text-amber-200"
                            : "border-red-200 text-red-600 hover:border-red-300 hover:text-red-700 dark:border-red-800/60 dark:text-red-300 dark:hover:border-red-700 dark:hover:text-red-200"
                        }`}
                      >
                        {removeMedia ? "Keep existing media" : "Remove media"}
                      </button>
                    )}
                  </div>
                </div>
              </div>
              <div className="flex items-center justify-between rounded-xl border border-slate-200 px-3 py-2 dark:border-slate-700">
                <span className="text-sm text-slate-600 dark:text-slate-300">
                  Change to "Post now"?
                </span>
                <button
                  type="button"
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition ${
                    postNow ? "bg-sky-500" : "bg-slate-200 dark:bg-slate-700"
                  }`}
                  onClick={() => setPostNow((prev) => !prev)}
                  aria-pressed={postNow}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition ${
                      postNow ? "translate-x-5" : "translate-x-1"
                    }`}
                  />
                </button>
              </div>

              {!postNow && (
                <div className="space-y-1">
                  <label
                    htmlFor="edit-postTime"
                    className="text-sm font-medium text-slate-600 dark:text-slate-300"
                  >
                    Schedule for
                  </label>
                  <input
                    id="edit-postTime"
                    type="datetime-local"
                    value={postTime}
                    onChange={(event) => setPostTime(event.target.value)}
                    disabled={postNow}
                    className="w-full rounded-xl border border-slate-200 bg-white/80 px-4 py-2 text-sm shadow-sm outline-none transition focus:border-sky-400 focus:ring-2 focus:ring-sky-300/50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900/60 dark:text-slate-100 dark:focus:border-sky-500"
                  />
                </div>
              )}
            </>
          )}

          <div className="flex justify-end gap-3 pt-4">
            <button
              type="button"
              onClick={onCancel}
              className="rounded-full border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 transition hover:border-slate-300 hover:text-slate-900 dark:border-slate-700 dark:text-slate-300 dark:hover:border-slate-600 dark:hover:text-white"
            >
              Close
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-full bg-slate-900 px-5 py-2 text-sm font-semibold text-white shadow hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
            >
              {saving
                ? "Saving..."
                : isScheduled && postNow
                ? "Publish now"
                : "Save changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EditPostModal;
