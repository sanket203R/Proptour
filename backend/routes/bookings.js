// routes/bookings.js
const router = require("express").Router();
const {
  createBooking, getMyBookings, getAgentBookings,
  approveBooking, rejectBooking, cancelBooking, getAllBookings,
} = require("../controllers/bookingController");
const { protect, authorize } = require("../middleware/auth");

router.post("/", protect, authorize("client"), createBooking);
router.get("/my", protect, authorize("client"), getMyBookings);
router.get("/agent", protect, authorize("agent", "admin"), getAgentBookings);
router.get("/all", protect, authorize("admin"), getAllBookings);
router.put("/:id/approve", protect, authorize("agent", "admin"), approveBooking);
router.put("/:id/reject", protect, authorize("agent", "admin"), rejectBooking);
router.put("/:id/cancel", protect, authorize("client"), cancelBooking);

module.exports = router;
