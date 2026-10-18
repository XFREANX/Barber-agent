const Appointment = require('../models/Appointment');
const AppointmentService = require('../services/appointmentService');

// @desc    Get all appointments
// @route   GET /api/appointments
exports.getAppointments = async (req, res, next) => {
  try {
    const appointments = await Appointment.find()
      .populate('barber', 'name image')
      .populate('service', 'name price duration');
    res.status(200).json({ success: true, count: appointments.length, data: appointments });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single appointment
// @route   GET /api/appointments/:id
exports.getAppointment = async (req, res, next) => {
  try {
    const appointment = await Appointment.findById(req.params.id)
      .populate('barber', 'name image')
      .populate('service', 'name price duration');

    if (!appointment) {
      return res.status(404).json({ success: false, error: 'Appointment not found' });
    }

    // Security check: Only admins or the appointment owner can view the appointment
    if (req.user.role !== 'admin' && appointment.clientEmail !== req.user.email) {
      return res.status(403).json({ success: false, error: 'Not authorized to access this appointment' });
    }

    res.status(200).json({ success: true, data: appointment });
  } catch (error) {
    next(error);
  }
};

// @desc    Create new appointment
// @route   POST /api/appointments
exports.createAppointment = async (req, res, next) => {
  try {
    const appointment = await AppointmentService.createAppointment(req.body);
    res.status(201).json({ success: true, data: appointment });
  } catch (error) {
    next(error);
  }
};

// @desc    Update appointment
// @route   PUT /api/appointments/:id
exports.updateAppointment = async (req, res, next) => {
  try {
    const ALLOWED_UPDATES = ['status', 'notes', 'totalPrice'];
    const updates = {};

    Object.keys(req.body).forEach((key) => {
      if (ALLOWED_UPDATES.includes(key)) {
        updates[key] = req.body[key];
      }
    });

    const appointment = await Appointment.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    });

    if (!appointment) {
      return res.status(404).json({ success: false, error: 'Appointment not found' });
    }
    res.status(200).json({ success: true, data: appointment });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete appointment
// @route   DELETE /api/appointments/:id
exports.deleteAppointment = async (req, res, next) => {
  try {
    const appointment = await Appointment.findByIdAndDelete(req.params.id);
    if (!appointment) {
      return res.status(404).json({ success: false, error: 'Appointment not found' });
    }
    res.status(200).json({ success: true, data: {} });
  } catch (error) {
    next(error);
  }
};

// @desc    Get user's own appointments
// @route   GET /api/appointments/my
exports.getMyAppointments = async (req, res, next) => {
  try {
    const appointments = await Appointment.find({ clientEmail: req.user.email })
      .populate('barber', 'name image')
      .populate('service', 'name price duration')
      .sort({ date: -1 });
    res.status(200).json({ success: true, count: appointments.length, data: appointments });
  } catch (error) {
    next(error);
  }
};

// @desc    Cancel appointment (client or admin)
// @route   PUT /api/appointments/:id/cancel
exports.cancelAppointment = async (req, res, next) => {
  try {
    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) {
      return res.status(404).json({ success: false, error: 'Appointment not found' });
    }

    if (req.user.role !== 'admin' && appointment.clientEmail !== req.user.email) {
      return res.status(403).json({ success: false, error: 'Not authorized to cancel this appointment' });
    }

    appointment.status = 'cancelled';
    await appointment.save();

    res.status(200).json({ success: true, data: appointment });
  } catch (error) {
    next(error);
  }
};


// @desc    Get booked time slots for a barber on a given date
// @route   GET /api/appointments/availability?barber=<id>&date=YYYY-MM-DD
exports.getAvailability = async (req, res, next) => {
  try {
    const { barber, date } = req.query;

    if (typeof barber !== 'string' || !/^[0-9a-fA-F]{24}$/.test(barber)) {
      return res.status(400).json({ success: false, error: 'Invalid Barber ID' });
    }
    if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date) || isNaN(new Date(date).getTime())) {
      return res.status(400).json({ success: false, error: 'Date must be in YYYY-MM-DD format' });
    }

    // Only expose the times, never client details (this endpoint is public)
    const booked = await Appointment.find({
      barber,
      date: new Date(date),
      status: { $in: ['pending', 'confirmed'] },
    }).select('time -_id');

    res.status(200).json({ success: true, data: booked.map((a) => a.time) });
  } catch (error) {
    next(error);
  }
};
