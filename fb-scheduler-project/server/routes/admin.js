const express = require("express");
const router = express.Router();
const adminController = require("../controllers/adminController");
const { authJwt, isAdmin } = require("../middleware/authJwt");

router.get("/overview", [authJwt, isAdmin], adminController.getOverview);

module.exports = router;
