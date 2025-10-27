const jwt = require("jsonwebtoken");
const axios = require("axios");
const User = require("../models/User");
const FacebookPage = require("../models/FacebookPage");
const { syncFacebookPages } = require("../services/facebookSync");
require("dotenv").config();

const generateToken = (user) =>
  jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );

const sanitizePage = (pageInstance) => {
  if (!pageInstance) return null;
  const page = pageInstance.toJSON ? pageInstance.toJSON() : pageInstance;
  return {
    id: page.id,
    pageId: page.pageId,
    name: page.name,
    category: page.category || null,
    isDefault: Boolean(page.isDefault),
  };
};

const sanitizeUser = (user, pagesOverride = null) => {
  const pages =
    pagesOverride ??
    (Array.isArray(user.facebookPages) ? user.facebookPages : []);
  const defaultPage =
    pages.find((p) => p.isDefault) ||
    (user.fbPageId
      ? { pageId: user.fbPageId, name: user.fbPageName || null }
      : null);

  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    facebookConnected: Boolean(user.facebookId && user.fbAccessToken),
    facebookPagesConnected: pages.length > 0 || Boolean(user.fbPageId),
    defaultFacebookPageId: defaultPage ? defaultPage.pageId : null,
    defaultFacebookPageName: defaultPage ? defaultPage.name : null,
    facebookProfileConnected: Boolean(user.facebookId && user.fbAccessToken),
  };
};

exports.register = async (req, res) => {
  try {
    const { email, password, name } = req.body;

    if (!email || !password || !name) {
      return res
        .status(400)
        .json({ message: "Name, email, and password are required." });
    }

    const existing = await User.findOne({ where: { email } });
    if (existing) {
      return res.status(409).json({ message: "Email already in use." });
    }

    const user = await User.create({ email, password, name });
    const token = generateToken(user);

    res.status(201).json({ token, user: sanitizeUser(user) });
  } catch (error) {
    res
      .status(500)
      .json({ message: "Failed to register user.", error: error.message });
  }
};

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res
        .status(400)
        .json({ message: "Email and password are required." });
    }

    const user = await User.findOne({ where: { email } });
    if (!user || !user.password) {
      return res
        .status(401)
        .json({ message: "Invalid email or password supplied." });
    }

    const isMatch = await user.validPassword(password);
    if (!isMatch) {
      return res
        .status(401)
        .json({ message: "Invalid email or password supplied." });
    }

    const token = generateToken(user);
    res.json({ token, user: sanitizeUser(user) });
  } catch (error) {
    res
      .status(500)
      .json({ message: "Failed to login user.", error: error.message });
  }
};

exports.getProfile = async (req, res) => {
  try {
    const freshUser = await req.user.reload();
    await syncFacebookPages(freshUser);
    const pages = await FacebookPage.findAll({
      where: { userId: freshUser.id },
      order: [
        ["isDefault", "DESC"],
        ["name", "ASC"],
      ],
    });
    res.json({
      user: {
        ...sanitizeUser(freshUser, pages),
        facebookPages: pages.map(sanitizePage),
        facebookProfile:
          freshUser.facebookId && freshUser.fbAccessToken
            ? {
                pageId: freshUser.facebookId,
                name: freshUser.name || "My Facebook Profile",
                isDefault: false,
                targetType: "profile",
              }
            : null,
      },
    });
  } catch (error) {
    res
      .status(500)
      .json({ message: "Failed to load profile.", error: error.message });
  }
};

exports.getFacebookPages = async (req, res) => {
  try {
    const user = req.user;
    if (!user.fbAccessToken) {
      return res.status(400).json({
        message:
          "Facebook access token missing. Please connect your Facebook account.",
      });
    }

    const savedPages = await syncFacebookPages(user);

    const response = await axios.get(
      "https://graph.facebook.com/me/accounts",
      {
        params: {
          access_token: user.fbAccessToken,
          fields: "id,name,category,access_token",
        },
      }
    );

    const availablePages = (response.data.data || []).map((page) => ({
      pageId: page.id,
      name: page.name,
      category: page.category || null,
      connected: savedPages.some((saved) => saved.pageId === page.id),
    }));

    res.json({
      savedPages: savedPages.map(sanitizePage),
      availablePages,
      facebookProfile:
        user.facebookId && user.fbAccessToken
          ? {
              pageId: user.facebookId,
              name: user.name || "My Facebook Profile",
              targetType: "profile",
            }
          : null,
    });
  } catch (error) {
    const message =
      error.response && error.response.data
        ? JSON.stringify(error.response.data)
        : error.message;
    res
      .status(500)
      .json({ message: "Failed to fetch Facebook pages.", error: message });
  }
};

exports.saveFacebookPage = async (req, res) => {
  try {
    const user = req.user;
    const { pageIds, defaultPageId } = req.body;

    if (!Array.isArray(pageIds) && !defaultPageId) {
      return res.status(400).json({
        message:
          "You must provide at least one pageId or a defaultPageId to update.",
      });
    }

    if (!user.fbAccessToken) {
      return res.status(400).json({
        message:
          "Facebook access token missing. Please connect your Facebook account.",
      });
    }

    const updatedPages = [];

    if (Array.isArray(pageIds) && pageIds.length > 0) {
      for (const pageId of pageIds) {
        const response = await axios.get(
          `https://graph.facebook.com/${pageId}`,
          {
            params: {
              fields: "name,access_token,category",
              access_token: user.fbAccessToken,
            },
          }
        );

        const pageAccessToken = response.data.access_token;
        const pageName = response.data.name;
        const pageCategory = response.data.category;
        if (!pageAccessToken) {
          return res.status(400).json({
            message:
              "Unable to retrieve a Page access token. Ensure the connected Facebook account manages this Page.",
          });
        }

        const [pageRecord] = await FacebookPage.findOrCreate({
          where: { userId: user.id, pageId },
          defaults: {
            name: pageName,
            accessToken: pageAccessToken,
            category: pageCategory,
          },
        });

        pageRecord.name = pageName;
        pageRecord.accessToken = pageAccessToken;
        pageRecord.category = pageCategory;
        if (defaultPageId && defaultPageId === pageId) {
          pageRecord.isDefault = true;
        }
        await pageRecord.save();
        updatedPages.push(pageRecord);
      }
    }

    if (defaultPageId) {
      await FacebookPage.update(
        { isDefault: false },
        { where: { userId: user.id } }
      );
      const defaultPage = await FacebookPage.findOne({
        where: { userId: user.id, pageId: defaultPageId },
      });
      if (defaultPage) {
        defaultPage.isDefault = true;
        await defaultPage.save();
      }
    } else if (updatedPages.length > 0) {
      const hasDefault = updatedPages.some((page) => page.isDefault);
      if (!hasDefault) {
        const existingDefault = await FacebookPage.findOne({
          where: { userId: user.id, isDefault: true },
        });
        if (!existingDefault) {
          updatedPages[0].isDefault = true;
          await updatedPages[0].save();
        }
      }
    }

    const savedPages = await FacebookPage.findAll({
      where: { userId: user.id },
      order: [
        ["isDefault", "DESC"],
        ["name", "ASC"],
      ],
    });

    res.json({
      message: "Facebook Pages updated successfully.",
      user: {
        ...sanitizeUser(user, savedPages),
        facebookPages: savedPages.map(sanitizePage),
      },
    });
  } catch (error) {
    const message =
      error.response && error.response.data
        ? JSON.stringify(error.response.data)
        : error.message;
    res
      .status(500)
      .json({ message: "Failed to save Facebook page.", error: message });
  }
};

exports.generateToken = generateToken;
