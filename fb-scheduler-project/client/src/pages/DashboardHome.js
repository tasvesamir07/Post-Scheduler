import React, { useState } from "react";
import api from "../services/api";
import { useDashboard } from "../context/DashboardContext";
import PostList from "../components/PostList";
import EditPostModal from "../components/EditPostModal";

const DashboardHome = () => {
  const {
    posts,
    loadingPosts,
    removePost,
    updatePost,
    setSuccessMessage,
    setErrorMessage,
  } = useDashboard();
  const [editingPost, setEditingPost] = useState(null);

  const handleDelete = async (postId) => {
    try {
      await api.delete(`/api/posts/${postId}`);
      removePost(postId);
      setSuccessMessage("Scheduled post removed.");
    } catch (err) {
      const message =
        err.response?.data?.message || "Failed to delete the scheduled post.";
      setErrorMessage(message);
    }
  };

  const handleEdit = (post) => {
    setEditingPost(post);
  };

  // Define handleRetry or remove the onRetry prop from PostList
  // const handleRetry = async (postId) => {
  //   // Add logic to retry posting the failed post
  //   console.log("Retrying post:", postId);
  //   // Example: you might need a specific API endpoint for retry
  //   // try {
  //   //   const res = await api.post(`/api/posts/${postId}/retry`);
  //   //   updatePost(res.data.post);
  //   //   setSuccessMessage("Post retry initiated.");
  //   // } catch (err) {
  //   //   setErrorMessage("Failed to retry post.");
  //   // }
  // };

  const handleUpdatePost = async (postId, payload, options = {}) => {
    const status = options.status || editingPost?.status;
    const endpoint =
      status === "published"
        ? `/api/posts/${postId}/published`
        : `/api/posts/${postId}`;
    const config = options.isFormData
      ? { headers: { "Content-Type": "multipart/form-data" } }
      : undefined;

    try {
      const res = await api.put(endpoint, payload, config);
      updatePost(res.data.post);
      setErrorMessage("");
      setSuccessMessage(res.data.message || "Post updated successfully.");
      setEditingPost(null);
    } catch (err) {
      const message =
        err.response?.data?.message || "Failed to update the post.";
      setErrorMessage(message);
      throw err; // Re-throw to indicate failure to the modal
    }
  };

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h2 className="text-2xl font-semibold text-slate-900 dark:text-white">
          Posts overview
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Review scheduled, published, and failed posts in one place.
        </p>
      </header>

      {/* --- Fixed Block Below --- */}
      <PostList
        posts={posts}
        loading={loadingPosts}
        onDelete={handleDelete}
        onEdit={handleEdit}
        // onRetry={handleRetry} // Uncomment if you implement handleRetry
      />
      {/* --- End Fix --- */}

      {editingPost && (
        <EditPostModal
          post={editingPost}
          onCancel={() => setEditingPost(null)}
          onSave={handleUpdatePost}
        />
      )}
    </div>
  );
};

export default DashboardHome;
