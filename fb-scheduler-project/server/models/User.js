const { DataTypes } = require("sequelize");
const sequelize = require("../config/db");
const bcrypt = require("bcryptjs");

const User = sequelize.define("User", {
  id: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    primaryKey: true,
  },
  email: {
    type: DataTypes.STRING,
    unique: true,
    allowNull: true, // Allow null for FB login if email isn't provided
  },
  password: {
    type: DataTypes.STRING,
    allowNull: true, // Allow null for FB login
  },
  name: {
    type: DataTypes.STRING,
  },
  facebookId: {
    type: DataTypes.STRING,
    unique: true,
    allowNull: true,
  },
  fbAccessToken: {
    type: DataTypes.TEXT, // Access tokens can be long
  },
  fbPageAccessToken: {
    type: DataTypes.TEXT, // Page access token (you'll need this to post)
  },
  fbPageId: {
    type: DataTypes.STRING,
  },
  fbPageName: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  role: {
    type: DataTypes.STRING,
    defaultValue: "user", // 'user' or 'admin'
  },
});

// Hook to hash password before saving (for local auth)
User.beforeCreate(async (user) => {
  if (user.password) {
    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(user.password, salt);
  }
});

User.beforeUpdate(async (user) => {
  if (user.password && user.changed("password")) {
    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(user.password, salt);
  }
});

// Method to compare passwords
User.prototype.validPassword = async function (password) {
  return await bcrypt.compare(password, this.password);
};

module.exports = User;
