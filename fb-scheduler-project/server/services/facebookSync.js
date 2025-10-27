const axios = require("axios");
const { Op } = require("sequelize");
const FacebookPage = require("../models/FacebookPage");

const syncFacebookPages = async (user) => {
  if (!user || !user.fbAccessToken) {
    return [];
  }

  try {
    const response = await axios.get(
      "https://graph.facebook.com/me/accounts",
      {
        params: {
          access_token: user.fbAccessToken,
          fields: "id,name,category,access_token",
        },
      }
    );

    const pages = response.data?.data || [];
    const pageIds = pages.map((page) => page.id);
    const savedPages = [];

    for (const page of pages) {
      if (!page.access_token) {
        continue;
      }

      const [pageRecord] = await FacebookPage.findOrCreate({
        where: { userId: user.id, pageId: page.id },
        defaults: {
          name: page.name,
          category: page.category,
          accessToken: page.access_token,
        },
      });

      pageRecord.name = page.name;
      pageRecord.category = page.category;
      pageRecord.accessToken = page.access_token;
      await pageRecord.save();

      savedPages.push(pageRecord);
    }

    // Remove pages no longer accessible
    await FacebookPage.destroy({
      where: {
        userId: user.id,
        pageId: {
          [Op.notIn]: pageIds.length > 0 ? pageIds : ["__none__"],
        },
      },
    });

    if (savedPages.length > 0) {
      const hasDefault = savedPages.some((page) => page.isDefault);
      if (!hasDefault) {
        savedPages[0].isDefault = true;
        await savedPages[0].save();
      }
    }

    return savedPages;
  } catch (error) {
    console.error("Failed to sync Facebook pages:", error.message);
    return [];
  }
};

module.exports = { syncFacebookPages };
