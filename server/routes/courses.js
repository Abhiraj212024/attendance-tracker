const express = require("express");
const router = express.Router();
const coursesController = require("../controllers/coursesController");

router.get("/", coursesController.getCourses);
router.post("/", coursesController.createCourse);
router.put("/:id", coursesController.editCourse);
router.delete("/:id", coursesController.deleteCourse);

module.exports = router;
