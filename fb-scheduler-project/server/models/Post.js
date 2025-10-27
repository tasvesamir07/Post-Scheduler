const { DataTypes } = require("sequelize");
const sequelize = require("../config/db");

const Post = sequelize.define("Post", {
  id: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    primaryKey: true,
  },
  content: {
    type: DataTypes.TEXT,
    allowNull: false,
  },
  mediaUrl: {
    type: DataTypes.STRING, // URL to the uploaded image/video
    allowNull: true,
  },
  mediaType: {
    type: DataTypes.STRING, // 'image' or 'video'
    allowNull: true,
  },
  postTime: {
    type: DataTypes.DATE,
    allowNull: false,
  },
  status: {
    type: DataTypes.STRING,
    defaultValue: "scheduled", // scheduled, published, failed
  },
  facebookPostId: {
    type: DataTypes.STRING, // ID from Facebook after publishing
  },
  facebookPostUrl: {
    type: DataTypes.STRING,
  },
  firstCommentId: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  firstComment: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  targetType: {
    type: DataTypes.STRING,
    defaultValue: "page", // 'page' or 'profile'
  },
  targetPageId: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  targetPageName: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  // Foreign Key
  userId: {
    type: DataTypes.INTEGER,
    references: {
      model: "Users", // 'Users' is the table name
      key: "id",
    },
  },
});

module.exports = Post;

