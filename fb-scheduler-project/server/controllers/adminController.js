const Post = require("../models/Post");
const User = require("../models/User");
const FacebookPage = require("../models/FacebookPage");

exports.getOverview = async (req, res) => {
  try {
    const [
      totalUsers,
      totalPosts,
      scheduledPosts,
      publishingPosts,
      publishedPosts,
      failedPosts,
      connectedPages,
      recentUsers,
      recentPosts,
    ] = await Promise.all([
      User.count(),
      Post.count(),
      Post.count({ where: { status: "scheduled" } }),
      Post.count({ where: { status: "publishing" } }),
      Post.count({ where: { status: "published" } }),
      Post.count({ where: { status: "failed" } }),
      FacebookPage.count(),
      User.findAll({
        order: [["createdAt", "DESC"]],
        limit: 6,
        attributes: ["id", "name", "email", "role", "createdAt"],
      }),
      Post.findAll({
        order: [["createdAt", "DESC"]],
        limit: 6,
        attributes: [
          "id",
          "status",
          "content",
          "postTime",
          "targetPageName",
          "createdAt",
        ],
      }),
    ]);

    res.json({
      stats: {
        users: totalUsers,
        posts: totalPosts,
        scheduledPosts,
        publishingPosts,
        publishedPosts,
        failedPosts,
        connectedPages,
      },
      recentUsers: recentUsers.map((user) => ({
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        createdAt: user.createdAt,
      })),
      recentPosts: recentPosts.map((post) => ({
        id: post.id,
        status: post.status,
        snippet: post.content ? post.content.slice(0, 120) : "",
        postTime: post.postTime,
        targetPageName: post.targetPageName,
        createdAt: post.createdAt,
      })),
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to load admin overview.",
      error: error.message,
    });
  }
};
