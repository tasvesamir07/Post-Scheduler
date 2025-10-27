const passport = require("passport");
const FacebookStrategy = require("passport-facebook").Strategy;
const JwtStrategy = require("passport-jwt").Strategy;
const ExtractJwt = require("passport-jwt").ExtractJwt;
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { syncFacebookPages } = require("../services/facebookSync");
require("dotenv").config();

// Facebook Strategy
passport.use(
  new FacebookStrategy(
    {
      clientID: process.env.FACEBOOK_APP_ID,
      clientSecret: process.env.FACEBOOK_APP_SECRET,
      callbackURL:
        process.env.FACEBOOK_CALLBACK_URL ||
        "http://localhost:5000/auth/facebook/callback",
      profileFields: ["id", "displayName", "emails"],
      passReqToCallback: true,
    },
    async (req, accessToken, refreshToken, profile, done) => {
      try {
        let user = null;
        const stateToken = req.query?.state;

        if (stateToken) {
          try {
            const decoded = jwt.verify(stateToken, process.env.JWT_SECRET);
            user = await User.findByPk(decoded.id);
          } catch (error) {
            console.warn("Invalid state token supplied for Facebook connect.");
          }
        }

        if (!user) {
          user = await User.findOne({ where: { facebookId: profile.id } });
        }

        if (!user) {
          user = await User.create({
            facebookId: profile.id,
            name: profile.displayName,
            email: profile.emails ? profile.emails[0].value : null,
            fbAccessToken: accessToken,
          });
          await syncFacebookPages(user);
          return done(null, user);
        }

        user.facebookId = profile.id;
        user.fbAccessToken = accessToken;
        if (!user.name && profile.displayName) {
          user.name = profile.displayName;
        }
        if (!user.email && profile.emails && profile.emails.length > 0) {
          user.email = profile.emails[0].value;
        }

        try {
          await user.save();
          await syncFacebookPages(user);
          return done(null, user);
        } catch (saveError) {
          if (
            saveError.name === "SequelizeUniqueConstraintError" &&
            saveError.fields &&
            Object.prototype.hasOwnProperty.call(
              saveError.fields,
              "facebookId"
            )
          ) {
            const existingFacebookUser = await User.findOne({
              where: { facebookId: profile.id },
            });
            if (existingFacebookUser) {
              existingFacebookUser.fbAccessToken = accessToken;
              if (
                !existingFacebookUser.name &&
                profile.displayName
              ) {
                existingFacebookUser.name = profile.displayName;
              }
              if (
                !existingFacebookUser.email &&
                profile.emails &&
                profile.emails.length > 0
              ) {
                existingFacebookUser.email = profile.emails[0].value;
              }
              await existingFacebookUser.save();
              await syncFacebookPages(existingFacebookUser);
              return done(null, existingFacebookUser);
            }
          }
          return done(saveError, false);
        }
      } catch (err) {
        return done(err, false);
      }
    }
  )
);

// JWT Strategy (for protecting our own API routes)
const opts = {
  jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
  secretOrKey: process.env.JWT_SECRET,
};

passport.use(
  new JwtStrategy(opts, async (jwt_payload, done) => {
    try {
      const user = await User.findByPk(jwt_payload.id);
      if (user) {
        return done(null, user);
      }
      return done(null, false);
    } catch (err) {
      return done(err, false);
    }
  })
);

passport.serializeUser((user, done) => {
  done(null, user.id);
});

passport.deserializeUser(async (id, done) => {
  try {
    const user = await User.findByPk(id);
    done(null, user);
  } catch (err) {
    done(err, null);
  }
});
