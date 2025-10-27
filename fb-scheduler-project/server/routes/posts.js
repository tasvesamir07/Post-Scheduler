const express = require("express");
const router = express.Router();
const postController = require("../controllers/postController");
const { authJwt } = require("../middleware/authJwt");
const upload = require("../middleware/upload");

// POST /api/posts
// Create a new scheduled post. `authJwt` protects the route.
// `upload.single('media')` handles the file.
router.post("/", [authJwt, upload.single("media")], postController.createPost);

// GET /api/posts
// Get all of a user's posts
router.get("/", authJwt, postController.getUserPosts);

// PUT /api/posts/:postId/published
// Update a published post
router.put("/:postId/published", authJwt, postController.updatePublishedPost);

// PUT /api/posts/:postId
// Update a scheduled post
router.put(
  "/:postId",
  [authJwt, upload.single("media")],
  postController.updateScheduledPost
);

// DELETE /api/posts/:postId
// Delete a specific scheduled post
router.delete("/:postId", authJwt, postController.deleteScheduledPost);

module.exports = router;

