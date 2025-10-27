const express = require("express");
const passport = require("passport");
const { URLSearchParams } = require("url");
const router = express.Router();
const authController = require("../controllers/authController");
const { authJwt } = require("../middleware/authJwt");
require("dotenv").config();

// Local auth
router.post("/register", authController.register);
router.post("/login", authController.login);
router.get("/me", authJwt, authController.getProfile);
router.get("/facebook/pages", authJwt, authController.getFacebookPages);
router.post("/facebook/pages", authJwt, authController.saveFacebookPage);

// Kick off Facebook auth (login or connect). Token from query becomes OAuth "state".
router.get("/facebook", (req, res, next) => {
  const { token } = req.query;
  const options = {
    scope: [
      "email",
      "pages_manage_posts",
      "pages_read_engagement",
      "pages_show_list",
    ],
  };

  if (token) {
    options.state = token;
  }

  passport.authenticate("facebook", options)(req, res, next);
});

// Facebook callback
router.get(
  "/facebook/callback",
  passport.authenticate("facebook", {
    failureRedirect: `${process.env.CLIENT_URL}/login/failed`,
    session: false, // We are using JWT, not sessions
  }),
  (req, res) => {
    const user = req.user;
    const token = authController.generateToken(user);
    const redirectBase =
      process.env.CLIENT_URL?.replace(/\/+$/, "") || "http://localhost:3000";
    const params = new URLSearchParams();

    params.append("token", token);
    if (req.query.state) {
      params.append("connected", "true");
    }

    const redirectUrl = `${redirectBase}/auth/callback${
      params.toString() ? `?${params.toString()}` : ""
    }`;
    res.redirect(redirectUrl);
  }
);

module.exports = router;
