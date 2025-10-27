import React, { useEffect, useMemo, useRef, useState } from "react";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import api from "../services/api";
import ImageCropperModal from "./ImageCropperModal";

const getDefaultScheduleDate = () => {
  return new Date(Date.now() + 30 * 60000);
};

const PostForm = ({
  pages = [],
  profile = null,
  defaultPageId = null,
  onPostCreated,
  onError,
}) => {
  const [content, setContent] = useState("");
  const [firstComment, setFirstComment] = useState("");
  const [scheduleDate, setScheduleDate] = useState(getDefaultScheduleDate());
  const [postNow, setPostNow] = useState(false);
  const [selectedTargets, setSelectedTargets] = useState([]);
  const [media, setMedia] = useState(null);
  const [mediaPreview, setMediaPreview] = useState(null);
  const [pendingImage, setPendingImage] = useState(null);
  const [showCropper, setShowCropper] = useState(false);
  const [message, setMessage] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const fileInputRef = useRef(null);

  const hasProfile = Boolean(profile);

  const availableTargets = useMemo(() => {
    return pages.map((page) => ({
      ...page,
      targetType: "page",
    }));
  }, [pages]);

  useEffect(() => {
    if (availableTargets.length === 0) {
      setSelectedTargets([]);
      return;
    }

    setSelectedTargets((prev) => {
      const valid = prev.filter((id) =>
        availableTargets.some((target) => target.pageId === id)
      );
      if (valid.length > 0) {
        return valid;
      }
      if (
        defaultPageId &&
        availableTargets.some((target) => target.pageId === defaultPageId)
      ) {
        return [defaultPageId];
      }
      return [availableTargets[0].pageId];
    });
  }, [availableTargets, defaultPageId]);

  useEffect(() => {
    if (!media) {
      setMediaPreview(null);
      return undefined;
    }
    const url = URL.createObjectURL(media);
    setMediaPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [media]);

  useEffect(() => {
    if (pendingImage?.url) {
      return () => URL.revokeObjectURL(pendingImage.url);
    }
    return undefined;
  }, [pendingImage]);

  const selectedTargetDetails = useMemo(
    () =>
      availableTargets.filter((target) =>
        selectedTargets.includes(target.pageId)
      ),
    [availableTargets, selectedTargets]
  );

  const primaryTargetName = useMemo(() => {
    if (selectedTargetDetails.length === 0) {
      return "Select destinations";
    }
    if (selectedTargetDetails.length === 1) {
      return selectedTargetDetails[0].name;
    }
    return `${selectedTargetDetails[0].name} +${
      selectedTargetDetails.length - 1
    } more`;
  }, [selectedTargetDetails]);

  const formatScheduleHint = () => {
    if (postNow) return "Will publish immediately.";
    if (!scheduleDate) return "Pick a future time to schedule.";
    return `Scheduled for ${scheduleDate.toLocaleString()}`;
  };

  const handleToggleTarget = (pageId) => {
    setSelectedTargets((prev) =>
      prev.includes(pageId)
        ? prev.filter((id) => id !== pageId)
        : [...prev, pageId]
    );
  };

  const handleMediaChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (file.type.startsWith("image/")) {
      const url = URL.createObjectURL(file);
      setPendingImage({ file, url });
      setShowCropper(true);
    } else {
      setPendingImage(null);
      setMedia(file);
    }
  };

  const handleCropCancel = () => {
    if (pendingImage) {
      setMedia(pendingImage.file);
      URL.revokeObjectURL(pendingImage.url);
    }
    setPendingImage(null);
    setShowCropper(false);
  };

  const handleCropComplete = async (blob) => {
    const originalName =
      pendingImage?.file?.name || `cropped-${Date.now()}.jpg`;
    const extension = originalName.includes(".")
      ? originalName.slice(originalName.lastIndexOf("."))
      : ".jpg";
    const croppedFile = new File([blob], `cropped-${Date.now()}${extension}`, {
      type: blob.type || pendingImage?.file?.type || "image/jpeg",
    });
    if (pendingImage?.url) {
      URL.revokeObjectURL(pendingImage.url);
    }
    setPendingImage(null);
    setMedia(croppedFile);
    setShowCropper(false);
  };

  const handleRecrop = () => {
    if (!media || !media.type.startsWith("image/")) {
      return;
    }
    const url = URL.createObjectURL(media);
    setPendingImage({ file: media, url });
    setShowCropper(true);
  };

  const resetForm = () => {
    setContent("");
    setFirstComment("");
    setScheduleDate(getDefaultScheduleDate());
    setPostNow(false);
    setMedia(null);
    setMessage({ type: "success", text: "Post queued successfully." });
    onError?.("");
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setMessage(null);

    if (selectedTargets.length === 0) {
      const errorText =
        "Select at least one Facebook destination before posting.";
      setMessage({ type: "error", text: errorText });
      onError?.(errorText);
      setSubmitting(false);
      return;
    }

    let scheduledIso = null;

    if (!postNow) {
      if (!scheduleDate) {
        const errorText = "Choose a scheduled time or switch to Post now.";
        setMessage({ type: "error", text: errorText });
        onError?.(errorText);
        setSubmitting(false);
        return;
      }

      if (scheduleDate.getTime() <= Date.now()) {
        const errorText = "Scheduled time must be in the future.";
        setMessage({ type: "error", text: errorText });
        onError?.(errorText);
        setSubmitting(false);
        return;
      }

      scheduledIso = scheduleDate.toISOString();
    }

    const formData = new FormData();
    formData.append("content", content);
    formData.append(
      "postTime",
      postNow ? new Date().toISOString() : scheduledIso
    );
    formData.append("postNow", postNow);
    formData.append("pageIds", JSON.stringify(selectedTargets));
    if (media) {
      formData.append("media", media);
    }
    if (firstComment) {
      formData.append("firstComment", firstComment);
    }

    try {
      const response = await api.post("/api/posts", formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });
      resetForm();
      onPostCreated?.(response.data.posts);
    } catch (err) {
      const errorMessage =
        err.response?.data?.message || "Error scheduling the post.";
      setMessage({ type: "error", text: errorMessage });
      onError?.(errorMessage);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="rounded-3xl border border-slate-200/70 bg-white/80 p-6 shadow-sm backdrop-blur dark:border-slate-800/70 dark:bg-slate-900/80">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900 dark:text-white">
            Create a Facebook post
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Craft your update, choose a Facebook Page, and schedule or post
            instantly.
          </p>
        </div>
        {message && (
          <span
            className={`rounded-full px-3 py-1 text-xs font-semibold ${
              message.type === "success"
                ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-200"
                : "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-200"
            }`}
          >
            {message.text}
          </span>
        )}
      </div>

      {hasProfile && (
        <div className="mb-6 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
          Facebook no longer allows third-party apps to publish to personal
          profiles. Select one of your connected Pages to schedule posts.
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-6 grid gap-6 lg:grid-cols-2">
        <div className="space-y-5">
          <div className="space-y-2">
            <label
              htmlFor="content"
              className="block text-sm font-medium text-slate-600 dark:text-slate-300"
            >
              Message
            </label>
            <textarea
              id="content"
              value={content}
              onChange={(event) => setContent(event.target.value)}
              rows={6}
              placeholder="Share your latest update..."
              className="w-full rounded-2xl border border-slate-200 bg-white/70 px-4 py-3 text-sm shadow-sm outline-none transition focus:border-sky-400 focus:ring-2 focus:ring-sky-300/50 dark:border-slate-700 dark:bg-slate-900/60 dark:text-slate-100 dark:focus:border-sky-500"
              required
            />
          </div>

          <div className="space-y-2">
            <label
              htmlFor="first-comment"
              className="block text-sm font-medium text-slate-600 dark:text-slate-300"
            >
              First comment (optional)
            </label>
            <textarea
              id="first-comment"
              value={firstComment}
              onChange={(event) => setFirstComment(event.target.value)}
              rows={3}
              placeholder="Add a first comment that will publish right after the post."
              className="w-full rounded-2xl border border-slate-200 bg-white/70 px-4 py-3 text-sm shadow-sm outline-none transition focus:border-sky-400 focus:ring-2 focus:ring-sky-300/50 dark:border-slate-700 dark:bg-slate-900/60 dark:text-slate-100 dark:focus:border-sky-500"
            />
          </div>

          <div className="space-y-2">
            <label
              htmlFor="media"
              className="block text-sm font-medium text-slate-600 dark:text-slate-300"
            >
              Attach media
            </label>
            <input
              id="media"
              type="file"
              ref={fileInputRef}
              accept="image/*,video/*"
              onChange={handleMediaChange}
              className="block w-full cursor-pointer text-sm text-slate-600 file:mr-4 file:rounded-full file:border-0 file:bg-sky-600 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-white hover:file:bg-sky-700 dark:text-slate-300"
            />
            <p className="text-xs text-slate-400 dark:text-slate-500">
              Crop large images for the perfect fit. Videos require manual
              follow-up on Facebook.
            </p>
            {media && media.type.startsWith("image/") && (
              <button
                type="button"
                onClick={handleRecrop}
                className="text-xs font-medium text-sky-600 hover:underline dark:text-sky-400"
              >
                Crop image
              </button>
            )}
          </div>
        </div>

        <div className="space-y-5 rounded-2xl border border-slate-200/70 bg-white/60 p-5 dark:border-slate-700 dark:bg-slate-900/60">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200">
              Posting options
            </h3>
            <button
              type="button"
              onClick={() => setPostNow((prev) => !prev)}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition ${
                postNow ? "bg-sky-500" : "bg-slate-200 dark:bg-slate-700"
              }`}
              aria-pressed={postNow}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition ${
                  postNow ? "translate-x-5" : "translate-x-1"
                }`}
              />
            </button>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {formatScheduleHint()}
          </p>

          <div className="space-y-2">
            <label
              htmlFor="postTime"
              className={`block text-sm font-medium ${
                postNow
                  ? "text-slate-400 dark:text-slate-600"
                  : "text-slate-600 dark:text-slate-300"
              }`}
            >
              Schedule for later
            </label>
            <DatePicker
              id="postTime"
              selected={scheduleDate}
              onChange={(date) => setScheduleDate(date || null)}
              showTimeSelect
              timeIntervals={1}
              timeCaption="Time"
              dateFormat="MMM d, yyyy h:mm aa"
              minDate={new Date()}
              disabled={postNow}
              className="w-full rounded-xl border border-slate-200 bg-white/70 px-4 py-2 text-sm shadow-sm outline-none transition focus:border-sky-400 focus:ring-2 focus:ring-sky-300/50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900/60 dark:text-slate-100 dark:focus:border-sky-500"
            />
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                Post to destinations
              </h3>
              <span className="text-xs text-slate-400 dark:text-slate-500">
                {selectedTargets.length} selected
              </span>
            </div>
            {availableTargets.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 px-4 py-3 text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
                Connect a Facebook Page to start posting.
              </div>
            ) : (
              <div className="space-y-2">
                {availableTargets.map((target) => (
                  <label
                    key={target.pageId}
                    className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 px-3 py-2 text-sm transition hover:border-sky-400 hover:bg-sky-50 dark:border-slate-700 dark:hover:border-sky-500 dark:hover:bg-slate-800/80"
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        checked={selectedTargets.includes(target.pageId)}
                        onChange={() => handleToggleTarget(target.pageId)}
                        className="h-4 w-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500 dark:border-slate-600 dark:bg-slate-900"
                      />
                      <div>
                        <p className="font-medium text-slate-700 dark:text-slate-200">
                          {target.name}
                        </p>
                        {target.targetType === "profile" ? (
                          <span className="text-xs text-slate-500 dark:text-slate-400">
                            Personal profile
                          </span>
                        ) : target.category ? (
                          <span className="text-xs text-slate-500 dark:text-slate-400">
                            {target.category}
                          </span>
                        ) : null}
                        {target.isDefault && target.targetType === "page" && (
                          <span className="ml-2 text-xs text-emerald-600 dark:text-emerald-300">
                            Default page
                          </span>
                        )}
                      </div>
                    </div>
                  </label>
                ))}
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting || availableTargets.length === 0}
            className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full bg-slate-900 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-slate-900/20 transition hover:bg-slate-700 focus:outline-none focus:ring-2 focus:ring-slate-300 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
          >
            {submitting ? "Posting..." : postNow ? "Post now" : "Schedule post"}
          </button>
        </div>
      </form>

      <div className="mt-6 rounded-2xl border border-slate-200/70 bg-white/60 p-5 dark:border-slate-700 dark:bg-slate-900/60">
        <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200">
          Live preview
        </h3>
        <div className="mt-3 space-y-3 rounded-2xl border border-slate-200/70 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-200 text-sm font-semibold text-slate-600 dark:bg-slate-700 dark:text-slate-200">
                FB
              </div>
              <div>
                <p className="font-semibold text-slate-800 dark:text-slate-100">
                  {selectedTargetDetails.length === 0
                    ? "Select destinations"
                    : selectedTargetDetails.length === 1
                    ? selectedTargetDetails[0].name
                    : `${selectedTargetDetails[0].name} +${
                        selectedTargetDetails.length - 1
                      } more`}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {formatScheduleHint()}
                </p>
              </div>
            </div>
            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-500 dark:bg-slate-800 dark:text-slate-300">
              Preview
            </span>
          </div>
          <p className="whitespace-pre-wrap text-sm text-slate-700 dark:text-slate-100">
            {content || "Your post content will appear here."}
          </p>
          {mediaPreview && (
            <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700">
              {media && media.type.startsWith("video/") ? (
                <video src={mediaPreview} className="w-full" controls muted />
              ) : (
                <img src={mediaPreview} alt="Post preview" className="w-full" />
              )}
            </div>
          )}
          {firstComment && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
              <p className="font-semibold text-slate-700 dark:text-slate-200">
                First comment
              </p>
              <p className="mt-1 whitespace-pre-wrap">{firstComment}</p>
            </div>
          )}
        </div>
      </div>

      {showCropper && pendingImage && (
        <ImageCropperModal
          image={pendingImage.url}
          aspect={1}
          onCancel={handleCropCancel}
          onComplete={handleCropComplete}
          title="Crop your image"
        />
      )}
    </div>
  );
};

export default PostForm;
