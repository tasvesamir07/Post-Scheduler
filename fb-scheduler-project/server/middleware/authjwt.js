const passport = require("passport");

// This is our JWT authentication middleware
const authJwt = (req, res, next) => {
  passport.authenticate("jwt", { session: false }, (err, user, info) => {
    if (err) {
      return next(err);
    }
    if (!user) {
      return res
        .status(401)
        .json({
          message: "Unauthorized: No token provided or token is invalid.",
        });
    }
    req.user = user;
    next();
  })(req, res, next);
};

// Optional: Middleware to check for Admin role
const isAdmin = (req, res, next) => {
  if (req.user && req.user.role === "admin") {
    next();
  } else {
    res.status(403).json({ message: "Forbidden: Requires admin role." });
  }
};

module.exports = { authJwt, isAdmin };
