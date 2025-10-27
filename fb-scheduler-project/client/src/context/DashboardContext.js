import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import api from "../services/api";

const DashboardContext = createContext(null);

export const DashboardProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [posts, setPosts] = useState([]);
  const [loadingUser, setLoadingUser] = useState(true);
  const [loadingPosts, setLoadingPosts] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const loadUser = useCallback(async () => {
    setLoadingUser(true);
    try {
      const res = await api.get("/auth/me");
      setUser(res.data.user);
      setErrorMessage("");
    } catch (err) {
      console.error("Auth failed", err);
      localStorage.removeItem("token");
      window.location.href = "/login";
    } finally {
      setLoadingUser(false);
    }
  }, []);

  const loadPosts = useCallback(async () => {
    if (!user) return;
    setLoadingPosts(true);
    try {
      const res = await api.get("/api/posts");
      setPosts(res.data);
    } catch (err) {
      const message =
        err.response?.data?.message || "Failed to load scheduled posts.";
      setErrorMessage(message);
    } finally {
      setLoadingPosts(false);
    }
  }, [user]);

  useEffect(() => {
    loadUser();
  }, [loadUser]);

  useEffect(() => {
    if (user) {
      loadPosts();
    } else {
      setPosts([]);
    }
  }, [user, loadPosts]);

  const addPosts = useCallback((newPosts) => {
    setPosts((prev) => {
      const existingIds = new Set(prev.map((post) => post.id));
      const filtered = newPosts.filter((post) => !existingIds.has(post.id));
      return [...filtered, ...prev];
    });
  }, []);

  const updatePost = useCallback((updatedPost) => {
    setPosts((prev) =>
      prev.map((post) => (post.id === updatedPost.id ? updatedPost : post))
    );
  }, []);

  const removePost = useCallback((postId) => {
    setPosts((prev) => prev.filter((post) => post.id !== postId));
  }, []);

  const contextValue = useMemo(
    () => ({
      user,
      setUser,
      posts,
      setPosts,
      loadingUser,
      loadingPosts,
      successMessage,
      errorMessage,
      setSuccessMessage,
      setErrorMessage,
      clearMessages: () => {
        setSuccessMessage("");
        setErrorMessage("");
      },
      refreshUser: loadUser,
      refreshPosts: loadPosts,
      addPosts,
      updatePost,
      removePost,
    }),
    [
      user,
      posts,
      loadingUser,
      loadingPosts,
      successMessage,
      errorMessage,
      loadUser,
      loadPosts,
      addPosts,
      updatePost,
      removePost,
    ]
  );

  return (
    <DashboardContext.Provider value={contextValue}>
      {children}
    </DashboardContext.Provider>
  );
};

export const useDashboard = () => {
  const context = useContext(DashboardContext);
  if (!context) {
    throw new Error("useDashboard must be used within a DashboardProvider");
  }
  return context;
};
