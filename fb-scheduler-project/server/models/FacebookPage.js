const { DataTypes } = require("sequelize");
const sequelize = require("../config/db");
const User = require("./User");

const FacebookPage = sequelize.define("FacebookPage", {
  id: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    primaryKey: true,
  },
  userId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: "Users",
      key: "id",
    },
    onDelete: "CASCADE",
  },
  pageId: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  name: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  accessToken: {
    type: DataTypes.TEXT,
    allowNull: false,
  },
  category: {
    type: DataTypes.STRING,
  },
  isDefault: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  },
});

User.hasMany(FacebookPage, { foreignKey: "userId", as: "facebookPages" });
FacebookPage.belongsTo(User, { foreignKey: "userId", as: "owner" });

module.exports = FacebookPage;
