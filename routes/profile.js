"use strict";
const express = require("express");
const { authenticateToken } = require("../middleware/auth");
const { saveProfileImage } = require("./profile-image");
const router = express.Router();
router.use(authenticateToken);
router.post("/avatar", (req, res) => saveProfileImage(req, res, ["student", "faculty", "admin"]));
module.exports = router;