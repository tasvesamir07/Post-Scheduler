import React from "react";
import { useNavigate } from "react-router-dom";
import PostForm from "../components/PostForm";
import { useDashboard } from "../context/DashboardContext";

const CreatePostPage = () => {
  const navigate = useNavigate();
  const {
    user,
    addPosts,
    setSuccessMessage,
    setErrorMessage,
  } = useDashboard();

  const handlePostCreated = (createdPosts) => {
    addPosts(createdPosts);
    setErrorMessage("");
    setSuccessMessage(
      createdPosts.length > 1
        ? "Posts queued across your destinations."
        : "Post queued successfully."
    );
    navigate("/dashboard");
  };

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h2 className="text-2xl font-semibold text-slate-900 dark:text-white">
          Create post
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Build a post, choose destinations, and optionally add a first comment.
        </p>
      </header>

      <PostForm
        pages={user?.facebookPages || []}
        profile={user?.facebookProfile || null}
        defaultPageId={user?.defaultFacebookPageId || null}
        onPostCreated={handlePostCreated}
        onError={(message) => setErrorMessage(message)}
      />
    </div>
  );
};

export default CreatePostPage;



