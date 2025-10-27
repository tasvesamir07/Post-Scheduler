// server/services/postScheduler.js

const cron = require("node-cron");
const { Op } = require("sequelize");
const Post = require("../models/Post");
const FacebookPage = require("../models/FacebookPage");
const User = require("../models/User");
const axios = require("axios");
const FormData = require("form-data");
const fs = require("fs");
const path = require("path");

/**
 * !IMPORTANT!
 * This is a major part of the Facebook API. A user's login access token (fbAccessToken)
 * is short-lived and CANNOT be used to post to a Page.
 *
 * After a user logs in, you MUST:
 * 1. Call `https://graph.facebook.com/me/accounts?access_token=${user.fbAccessToken}`
 * 2. This returns a list of Pages the user manages.
 * 3. Find the Page ID they want to post to.
 * 4. Save that Page's `access_token` (this is a Page Access Token) and `id` (Page ID)
 * to your `User` model (in `fbPageAccessToken` and `fbPageId`).
 *
 * This example ASSUMES you have already done this and the tokens are saved.
 */
const buildFacebookUrl = (graphId) => {
  if (!graphId) return null;
  return `https://www.facebook.com/${graphId}`;
};

const publishToFacebook = async (post, pageOverride = null) => {
  try {
    let pageRecord = null;
    let targetId = post.targetPageId;
    let accessToken = null;

    if (post.targetType === "profile") {
      const user = await User.findByPk(post.userId);
      if (!user || !user.fbAccessToken) {
        throw new Error(
          `Facebook profile token missing for user ${post.userId}.`
        );
      }
      targetId = "me";
      accessToken = user.fbAccessToken;
    } else {
      pageRecord =
        pageOverride ||
        (await FacebookPage.findOne({
          where: {
            userId: post.userId,
            pageId: post.targetPageId,
          },
        }));

      if (!pageRecord) {
        throw new Error(
          `Facebook Page credentials missing for user ${post.userId}.`
        );
      }
      targetId = post.targetPageId || pageRecord.pageId;
      accessToken = pageRecord.accessToken;
    }

    let postUrl, postData;

    // Handle media uploads
    if (post.mediaUrl) {
      const mediaPath = path.join(__dirname, "..", "uploads", post.mediaUrl);

      if (!fs.existsSync(mediaPath)) {
        throw new Error(`Media file not found at ${mediaPath}`);
      }

      const fileStream = fs.createReadStream(mediaPath);

      if (post.mediaType === "image") {
        postUrl = `https://graph.facebook.com/${targetId}/photos`;
        postData = new FormData();
        postData.append("caption", post.content);
        postData.append("access_token", accessToken);
        postData.append("source", fileStream);
      } else if (post.mediaType === "video") {
        // Video upload is more complex (init, transfer, finish)
        // See: https://developers.facebook.com/docs/graph-api/video-api/
        console.warn(
          `Video post ${post.id} skipped: Video API requires a multi-step resumable upload process.`
        );
        post.status = "failed"; // Mark as failed for this demo
        await post.save();
        return;
      }
    } else {
      // Simple text post
      postUrl = `https://graph.facebook.com/${targetId}/feed`;
      postData = {
        message: post.content,
        access_token: accessToken,
      };
    }

    // Send the post to Facebook
    let response;
    if (postData instanceof FormData) {
      response = await axios.post(postUrl, postData, {
        headers: postData.getHeaders(),
      });
    } else {
      response = await axios.post(postUrl, postData);
    }

    // Update post status
    post.status = "published";
    post.facebookPostId = response.data.id || response.data.post_id;
    post.facebookPostUrl = buildFacebookUrl(post.facebookPostId);

    let commentId = post.firstCommentId || null;

    if (post.firstComment) {
      try {
        const commentResponse = await axios.post(
          `https://graph.facebook.com/${post.facebookPostId}/comments`,
          null,
          {
            params: {
              message: post.firstComment,
              access_token: accessToken,
            },
          }
        );
        commentId = commentResponse.data?.id || commentId;
      } catch (commentError) {
        const commentMessage = commentError.response
          ? JSON.stringify(commentError.response.data)
          : commentError.message;
        console.error(
          `Failed to publish first comment for post ${post.id}:`,
          commentMessage
        );
      }
    } else if (commentId) {
      // If no first comment provided, ensure we don't keep a stale reference
      commentId = null;
    }

    post.firstCommentId = commentId;
    await post.save();
    console.log(
      `Post ${post.id} published successfully. FB ID: ${post.facebookPostId}`
    );

    // Optional: Clean up uploaded file
    if (post.mediaUrl) {
      const mediaPath = path.join(__dirname, "..", "uploads", post.mediaUrl);
      const remaining = await Post.count({
        where: {
          id: { [Op.ne]: post.id },
          mediaUrl: post.mediaUrl,
          status: { [Op.in]: ["scheduled", "publishing"] },
        },
      });
      if (remaining === 0) {
        fs.unlink(mediaPath, (err) => {
          if (err)
            console.error(`Failed to delete media file: ${mediaPath}`, err);
        });
      }
    }
  } catch (error) {
    try {
      post.status = "failed";
      await post.save();
    } catch (persistError) {
      console.error("Failed to persist post failure status", persistError);
    }
    const errorMessage = error.response
      ? JSON.stringify(error.response.data)
      : error.message;
    console.error(`Failed to publish post ${post.id}:`, errorMessage);
  }
};

// Cron job runs every minute
const startScheduler = () => {
  cron.schedule("* * * * *", async () => {
    console.log("Checking for scheduled posts...");

    const now = new Date();
    const postsToPublish = await Post.findAll({
      where: {
        status: "scheduled",
        postTime: {
          [Op.lte]: now, // Less than or equal to current time
        },
      },
    });

    if (postsToPublish.length > 0) {
      console.log(`Found ${postsToPublish.length} posts to publish.`);
      // Run promises sequentially to avoid rate limiting
      for (const post of postsToPublish) {
        post.status = "publishing";
        await post.save();
        await publishToFacebook(post);
      }
    } else {
      console.log("No posts to publish right now.");
    }
  });
};

module.exports = { startScheduler, publishToFacebook };



