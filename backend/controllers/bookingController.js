// controllers/bookingController.js
const Booking = require("../models/Booking");
const Property = require("../models/Property");

// POST /api/bookings — client requests a booking
exports.createBooking = async (req, res) => {
  try {
    const { propertyId, bookingType, message, visitDate } = req.body;

    const property = await Property.findById(propertyId);
    if (!property)
      return res.status(404).json({ success: false, message: "Property not found" });

    if (property.status !== "available")
      return res.status(400).json({ success: false, message: "Property is not available" });

    // Check if client already has a pending booking for this property
    const existing = await Booking.findOne({
      property: propertyId,
      client: req.user._id,
      status: "pending",
    });
    if (existing)
      return res.status(400).json({ success: false, message: "You already have a pending request for this property" });

    const booking = await Booking.create({
      property: propertyId,
      client: req.user._id,
      agent: property.listedBy,
      bookingType,
      message,
      visitDate,
    });

    await booking.populate([
      { path: "property", select: "title address price priceType" },
      { path: "client", select: "name email phone" },
    ]);

    res.status(201).json({ success: true, booking });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/bookings/my — client sees their own bookings
exports.getMyBookings = async (req, res) => {
  try {
    const bookings = await Booking.find({ client: req.user._id })
      .populate("property", "title address price priceType media status")
      .populate("agent", "name email phone")
      .sort({ createdAt: -1 });

    res.json({ success: true, bookings });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/bookings/agent — agent sees all booking requests for their properties
exports.getAgentBookings = async (req, res) => {
  try {
    const bookings = await Booking.find({ agent: req.user._id })
      .populate("property", "title address price priceType media status")
      .populate("client", "name email phone")
      .sort({ createdAt: -1 });

    res.json({ success: true, bookings });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// PUT /api/bookings/:id/approve — agent approves → property status → rented/sold
exports.approveBooking = async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id).populate("property");

    if (!booking)
      return res.status(404).json({ success: false, message: "Booking not found" });

    if (booking.agent.toString() !== req.user._id.toString() && req.user.role !== "admin")
      return res.status(403).json({ success: false, message: "Not authorised" });

    if (booking.status !== "pending")
      return res.status(400).json({ success: false, message: "Booking is already " + booking.status });

    // Approve booking
    booking.status = "approved";
    booking.agentNote = req.body.agentNote || "";
    booking.approvedAt = new Date();
    await booking.save();

    // Update property status based on booking type
    const newStatus = booking.bookingType === "rent" ? "rented" : "sold";
    await Property.findByIdAndUpdate(booking.property._id, { status: newStatus });

    // Reject all other pending bookings for same property
    await Booking.updateMany(
      { property: booking.property._id, status: "pending", _id: { $ne: booking._id } },
      { status: "rejected", agentNote: "Property has been " + newStatus + " to another client." }
    );

    const updated = await Booking.findById(req.params.id)
      .populate("property", "title address price status")
      .populate("client", "name email phone");

    res.json({ success: true, message: `Booking approved! Property marked as ${newStatus}.`, booking: updated });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// PUT /api/bookings/:id/reject — agent rejects
exports.rejectBooking = async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);

    if (!booking)
      return res.status(404).json({ success: false, message: "Booking not found" });

    if (booking.agent.toString() !== req.user._id.toString() && req.user.role !== "admin")
      return res.status(403).json({ success: false, message: "Not authorised" });

    booking.status = "rejected";
    booking.agentNote = req.body.agentNote || "";
    booking.rejectedAt = new Date();
    await booking.save();

    const updated = await Booking.findById(req.params.id)
      .populate("property", "title address")
      .populate("client", "name email");

    res.json({ success: true, message: "Booking rejected.", booking: updated });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// PUT /api/bookings/:id/cancel — client cancels their own pending booking
exports.cancelBooking = async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);

    if (!booking)
      return res.status(404).json({ success: false, message: "Booking not found" });

    if (booking.client.toString() !== req.user._id.toString())
      return res.status(403).json({ success: false, message: "Not authorised" });

    if (booking.status !== "pending")
      return res.status(400).json({ success: false, message: "Can only cancel pending bookings" });

    booking.status = "cancelled";
    await booking.save();

    res.json({ success: true, message: "Booking cancelled." });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/bookings/all — admin sees everything
exports.getAllBookings = async (req, res) => {
  try {
    const bookings = await Booking.find()
      .populate("property", "title address price status")
      .populate("client", "name email")
      .populate("agent", "name email")
      .sort({ createdAt: -1 });

    res.json({ success: true, bookings });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
