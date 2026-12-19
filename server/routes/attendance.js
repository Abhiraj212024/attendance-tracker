const express = require("express");
const router = express.Router();
const attendanceController = require("../controllers/attendanceController");

router.get("/dashboard", attendanceController.getDashboardMetrics);
router.get("/", attendanceController.getAttendanceRange);
router.get("/:date", attendanceController.getAttendanceDate);
router.put("/:date", attendanceController.putAttendanceDate);
router.delete("/:date", attendanceController.deleteAttendanceDate);

module.exports = router;
