const fs = require("fs");
const path = require("path");
const axios = require("axios");
const { Op } = require("sequelize");
const Post = require("../models/Post");
const User = require("../models/User");
const FacebookPage = require("../models/FacebookPage");
const { publishToFacebook } = require("../services/postScheduler");

const uploadsDir = path.join(__dirname, "..", "uploads");

const parsePageIds = (rawPageIds) => {
  if (!rawPageIds) return [];
  if (Array.isArray(rawPageIds)) {
    return rawPageIds
      .flat()
      .map((value) => value && value.toString().trim())
      .filter(Boolean);
  }
  if (typeof rawPageIds === "string") {
    try {
      const parsed = JSON.parse(rawPageIds);
      if (Array.isArray(parsed)) {
        return parsed
          .map((value) => value && value.toString().trim())
          .filter(Boolean);
      }
    } catch {
      return rawPageIds
        .split(",")
        .map((value) => value && value.toString().trim())
        .filter(Boolean);
    }
  }
  return [];
};

const cleanupMediaFileIfUnused = async (filename, excludePostId = null) => {
  if (!filename) return;
  try {
    const whereClause = {
      mediaUrl: filename,
      status: { [Op.in]: ["scheduled", "publishing"] },
    };
    if (excludePostId) {
      whereClause.id = { [Op.ne]: excludePostId };
    }

    const remaining = await Post.count({ where: whereClause });
    if (remaining === 0) {
      const mediaPath = path.join(uploadsDir, filename);
      fs.unlink(mediaPath, (err) => {
        if (err && err.code !== "ENOENT") {
          console.error(`Failed to remove media file ${mediaPath}`, err);
        }
      });
    }
  } catch (error) {
    console.error(`Failed to verify media usage for ${filename}`, error);
  }
};

exports.createPost = async (req, res) => {
  try {
    const { content, postTime, postNow } = req.body;
    const rawFirstComment =
      typeof req.body.firstComment === "string"
        ? req.body.firstComment.trim()
        : "";
    const user = req.user;

    if (!content && !req.file) {
      return res.status(400).json({ message: "Content or media is required." });
    }

    const postNowFlag =
      typeof postNow === "string"
        ? postNow.toLowerCase() === "true"
        : Boolean(postNow);

    if (!postNowFlag && !postTime) {
      return res.status(400).json({
        message: "Please provide a scheduled time or choose Post Now.",
      });
    }

    const dbUser = await User.findByPk(user.id);
    if (!dbUser) {
      return res.status(401).json({ message: "User session is invalid." });
    }

    const availablePages = await FacebookPage.findAll({
      where: { userId: user.id },
      order: [
        ["isDefault", "DESC"],
        ["name", "ASC"],
      ],
    });

    const selectedInput = parsePageIds(req.body.pageIds);
    let selectedPageIds = [...selectedInput];
    const includeProfile = selectedPageIds.includes("profile");

    if (includeProfile) {
      return res.status(400).json({
        message:
          "Facebook no longer allows third-party apps to post to personal profiles. Please select a Facebook Page instead.",
      });
    }

    if (selectedPageIds.length === 0) {
      if (availablePages.length > 0) {
        const defaultPage =
          availablePages.find((page) => page.isDefault) || availablePages[0];
        selectedPageIds = [defaultPage.pageId];
      } else {
        return res.status(400).json({
          message:
            "No Facebook Pages connected. Please connect a Page to schedule posts.",
        });
      }
    }

    const pageIdsOnly = selectedPageIds.filter((id) => id !== "profile");

    const pageRecords = pageIdsOnly.length
      ? await FacebookPage.findAll({
          where: {
            userId: user.id,
            pageId: {
              [Op.in]: pageIdsOnly,
            },
          },
        })
      : [];

    if (pageRecords.length !== pageIdsOnly.length) {
      return res.status(400).json({
        message:
          "One or more selected Facebook Pages are not connected to your account.",
      });
    }

    const scheduledTime = postNowFlag ? new Date() : new Date(postTime);
    if (Number.isNaN(scheduledTime.getTime())) {
      return res
        .status(400)
        .json({ message: "Please provide a valid date and time." });
    }

    const mediaFileName = req.file ? req.file.filename : null;
    const createdPosts = [];

    for (let index = 0; index < selectedPageIds.length; index++) {
      const pageId = selectedPageIds[index];
      const pageRecord = pageRecords.find((page) => page.pageId === pageId);
      if (!pageRecord) {
        continue;
      }

      let mediaForThisPost = null;
      if (mediaFileName) {
        if (index === 0) {
          mediaForThisPost = mediaFileName;
        } else {
          const ext = path.extname(mediaFileName);
          const base = path.basename(mediaFileName, ext);
          const copyName = `${base}-${index}${ext}`;
          const sourcePath = path.join(uploadsDir, mediaFileName);
          const destinationPath = path.join(uploadsDir, copyName);
          try {
            fs.copyFileSync(sourcePath, destinationPath);
            mediaForThisPost = copyName;
          } catch (error) {
            console.error(
              "Failed to duplicate media for multi-page post",
              error
            );
            mediaForThisPost = mediaFileName;
          }
        }
      }

      const post = await Post.create({
        content: content || "",
        firstComment: rawFirstComment || null,
        postTime: scheduledTime,
        userId: user.id,
        mediaUrl: mediaForThisPost,
        mediaType: req.file
          ? req.file.mimetype.startsWith("image")
            ? "image"
            : "video"
          : null,
        status: postNowFlag ? "publishing" : "scheduled",
        targetType: "page",
        targetPageId: pageRecord.pageId,
        targetPageName: pageRecord.name,
      });

      createdPosts.push({ post, pageRecord });
    }

    if (createdPosts.length === 0) {
      return res.status(400).json({
        message:
          "No posts were created. Please verify your selected Facebook Pages.",
      });
    }

    if (postNowFlag) {
      for (const entry of createdPosts) {
        await publishToFacebook(entry.post, entry.pageRecord);
      }
    }

    const refreshedPosts = await Promise.all(
      createdPosts.map((entry) => entry.post.reload())
    );

    const postsPayload = refreshedPosts.map((entry) => entry.toJSON());

    res.status(postNowFlag ? 200 : 201).json({
      message: postNowFlag
        ? "Post published successfully!"
        : "Post scheduled successfully!",
      posts: postsPayload,
    });
  } catch (error) {
    res
      .status(500)
      .json({ message: "Error scheduling post", error: error.message });
  }
};

exports.getUserPosts = async (req, res) => {
  try {
    const user = req.user;
    const posts = await Post.findAll({
      where: { userId: user.id },
      order: [
        ["status", "ASC"],
        ["postTime", "DESC"],
      ],
    });
    res.json(posts);
  } catch (error) {
    res
      .status(500)
      .json({ message: "Error fetching posts", error: error.message });
  }
};

exports.deleteScheduledPost = async (req, res) => {
  try {
    const { postId } = req.params;
    const userId = req.user.id;

    const post = await Post.findOne({
      where: { id: postId, userId: userId },
    });

    if (!post) {
      return res.status(404).json({ message: "Post not found." });
    }

    if (!["scheduled", "publishing", "failed"].includes(post.status)) {
      return res.status(400).json({
        message: "Cannot delete a post that is already published.",
      });
    }

    if (post.mediaUrl) {
      await cleanupMediaFileIfUnused(post.mediaUrl, post.id);
    }

    await post.destroy();
    res.status(200).json({ message: "Post deleted successfully." });
  } catch (error) {
    res
      .status(500)
      .json({ message: "Error deleting post", error: error.message });
  }
};

exports.updateScheduledPost = async (req, res) => {
  try {
    const { postId } = req.params;
    const userId = req.user.id;
    const { content, postTime, postNow } = req.body;

    const post = await Post.findOne({
      where: { id: postId, userId },
    });

    if (!post) {
      return res.status(404).json({ message: "Post not found." });
    }

    if (!["scheduled", "publishing"].includes(post.status)) {
      return res.status(400).json({
        message: "Only scheduled or publishing posts can be edited this way.",
      });
    }

    if (!content && !req.file && !post.mediaUrl) {
      return res.status(400).json({ message: "Content or media is required." });
    }

    post.content = content || "";

    const removeMediaFlag =
      typeof req.body.removeMedia === "string"
        ? req.body.removeMedia.toLowerCase() === "true"
        : Boolean(req.body.removeMedia);

    const previousMedia = post.mediaUrl;
    let mediaChanged = false;

    if (req.file) {
      post.mediaUrl = req.file.filename;
      if (req.file.mimetype.startsWith("image/")) {
        post.mediaType = "image";
      } else if (req.file.mimetype.startsWith("video/")) {
        post.mediaType = "video";
      } else {
        post.mediaType = null;
      }
      if (previousMedia && previousMedia !== post.mediaUrl) {
        mediaChanged = true;
      }
    } else if (removeMediaFlag && post.mediaUrl) {
      post.mediaUrl = null;
      post.mediaType = null;
      mediaChanged = Boolean(previousMedia);
    }

    if (typeof req.body.firstComment === "string") {
      const trimmedComment = req.body.firstComment.trim();
      post.firstComment = trimmedComment ? trimmedComment : null;
    }

    const postNowFlag =
      typeof postNow === "string"
        ? postNow.toLowerCase() === "true"
        : Boolean(postNow);

    if (postNowFlag) {
      post.status = "publishing";
      post.postTime = new Date();
    } else if (postTime) {
      const newTime = new Date(postTime);
      if (Number.isNaN(newTime.getTime())) {
        return res
          .status(400)
          .json({ message: "Please provide a valid date and time." });
      }
      if (newTime <= new Date()) {
        return res
          .status(400)
          .json({ message: "Scheduled time must be in the future." });
      }
      post.postTime = newTime;
      if (post.status === "publishing" && newTime > new Date()) {
        post.status = "scheduled";
      }
    } else if (!post.postTime) {
      return res
        .status(400)
        .json({ message: "Missing scheduled time for non-instant post." });
    }

    await post.save();

    if (mediaChanged && previousMedia) {
      await cleanupMediaFileIfUnused(previousMedia, post.id);
    }

    if (postNowFlag) {
      await publishToFacebook(post);
    }

    const refreshed = await post.reload();
    res.json({
      message: postNowFlag
        ? "Post published successfully!"
        : "Post updated successfully.",
      post: refreshed.toJSON(),
    });
  } catch (error) {
    res
      .status(500)
      .json({ message: "Error updating post", error: error.message });
  }
};

exports.updatePublishedPost = async (req, res) => {
  try {
    const { postId } = req.params;
    const userId = req.user.id;

    const post = await Post.findOne({
      where: { id: postId, userId },
    });

    if (!post) {
      return res.status(404).json({ message: "Post not found." });
    }

    if (post.status !== "published") {
      return res
        .status(400)
        .json({ message: "Only published posts can be edited here." });
    }

    const trimmedContent =
      typeof req.body.content === "string" ? req.body.content.trim() : "";

    if (!trimmedContent && !post.mediaUrl) {
      return res
        .status(400)
        .json({ message: "Content is required to update a text-only post." });
    }

    const trimmedFirstComment =
      typeof req.body.firstComment === "string"
        ? req.body.firstComment.trim()
        : "";

    const pageRecord = await FacebookPage.findOne({
      where: { userId, pageId: post.targetPageId },
    });

    if (!pageRecord || !pageRecord.accessToken) {
      return res.status(400).json({
        message:
          "Unable to locate Facebook Page credentials. Please reconnect the page.",
      });
    }

    if (!post.facebookPostId) {
      return res.status(400).json({
        message:
          "This post does not have a stored Facebook post ID. Cannot update.",
      });
    }

    const accessToken = pageRecord.accessToken;
    let contentUpdatedOnFb = false;

    if (trimmedContent !== post.content || !post.mediaUrl) {
      try {
        await axios.post(
          `https://graph.facebook.com/${post.facebookPostId}`,
          null,
          {
            params: {
              message: trimmedContent,
              access_token: accessToken,
            },
          }
        );
        contentUpdatedOnFb = true;
      } catch (graphError) {
        const fbError = graphError.response?.data?.error;
        const message = fbError?.message || graphError.message;
        const code = fbError?.code;
        const statusCode = code === 200 ? 403 : 502;
        const friendly =
          code === 200
            ? "Facebook rejected the update. Reconnect your Facebook page to refresh permissions (pages_manage_posts) and try again."
            : "Failed to update the Facebook post content.";

        console.error(`FB Post Update Error (${postId}): ${message}`, fbError);

        return res.status(statusCode).json({
          message: friendly,
          error: message,
        });
      }
    } else {
      contentUpdatedOnFb = true;
    }

    let commentId = post.firstCommentId || null;
    let commentWarning = null;
    let nextFirstComment = trimmedFirstComment ? trimmedFirstComment : null;
    let commentUpdatedOnFb = false;

    try {
      if (trimmedFirstComment && trimmedFirstComment !== post.firstComment) {
        if (commentId) {
          await axios.post(`https://graph.facebook.com/${commentId}`, null, {
            params: {
              message: trimmedFirstComment,
              access_token: accessToken,
            },
          });
          commentUpdatedOnFb = true;
        } else {
          const commentResponse = await axios.post(
            `https://graph.facebook.com/${post.facebookPostId}/comments`,
            null,
            {
              params: {
                message: trimmedFirstComment,
                access_token: accessToken,
              },
            }
          );
          commentId = commentResponse.data?.id || commentId;
          commentUpdatedOnFb = true;
        }
      } else if (!trimmedFirstComment && post.firstComment && commentId) {
        await axios.delete(`https://graph.facebook.com/${commentId}`, {
          params: {
            access_token: accessToken,
          },
        });
        commentId = null;
        commentUpdatedOnFb = true;
      } else {
        commentUpdatedOnFb = true;
      }
    } catch (commentError) {
      const fbError = commentError.response?.data?.error;
      const message = fbError?.message || commentError.message;
      commentWarning =
        "Post content updated, but the first comment could not be synced to Facebook.";
      nextFirstComment = post.firstComment;
      commentId = post.firstCommentId;
      console.warn(
        `FB Comment Update Error (${postId}, commentId: ${commentId}): ${message}`,
        fbError
      );
    }

    if (contentUpdatedOnFb || commentUpdatedOnFb) {
      post.content = trimmedContent;
      post.firstComment = nextFirstComment;
      post.firstCommentId = commentId;
      await post.save();
    }

    const refreshed = await post.reload();
    res.json({
      message: commentWarning
        ? commentWarning
        : "Published post updated successfully.",
      post: refreshed.toJSON(),
      warning: commentWarning,
    });
  } catch (error) {
    const message =
      error.response && error.response.data
        ? JSON.stringify(error.response.data)
        : error.message;
    console.error("General UpdatePublishedPost Error:", error);
    res
      .status(500)
      .json({ message: "Error updating published post", error: message });
  }
};
