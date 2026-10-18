const Barber = require('../models/Barber');
const Review = require('../models/Review');

// @desc    Get all barbers
// @route   GET /api/barbers
exports.getBarbers = async (req, res, next) => {
  try {
    const [barbers, ratings] = await Promise.all([
      Barber.find().populate('specialties').lean(),
      Review.aggregate([
        { $group: { _id: '$barber', rating: { $avg: '$rating' }, reviewCount: { $sum: 1 } } },
      ]),
    ]);

    const ratingByBarber = new Map(ratings.map((r) => [String(r._id), r]));
    const data = barbers.map((b) => {
      const r = ratingByBarber.get(String(b._id));
      return { ...b, rating: r ? Math.round(r.rating * 10) / 10 : null, reviewCount: r ? r.reviewCount : 0 };
    });

    res.status(200).json({ success: true, count: data.length, data });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single barber
// @route   GET /api/barbers/:id
exports.getBarber = async (req, res, next) => {
  try {
    const barber = await Barber.findById(req.params.id).populate('specialties');
    if (!barber) {
      return res.status(404).json({ success: false, error: 'Barber not found' });
    }
    res.status(200).json({ success: true, data: barber });
  } catch (error) {
    next(error);
  }
};

// @desc    Create new barber
// @route   POST /api/barbers
exports.createBarber = async (req, res, next) => {
  try {
    const { name, bio, image, specialties, isActive } = req.body;
    const barber = await Barber.create({ name, bio, image, specialties, isActive });
    res.status(201).json({ success: true, data: barber });
  } catch (error) {
    next(error);
  }
};

// @desc    Update barber
// @route   PUT /api/barbers/:id
exports.updateBarber = async (req, res, next) => {
  try {
    const ALLOWED_UPDATES = ['name', 'bio', 'image', 'specialties', 'isActive'];
    const updates = {};

    Object.keys(req.body).forEach((key) => {
      if (ALLOWED_UPDATES.includes(key)) {
        updates[key] = req.body[key];
      }
    });

    const barber = await Barber.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    });
    if (!barber) {
      return res.status(404).json({ success: false, error: 'Barber not found' });
    }
    res.status(200).json({ success: true, data: barber });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete barber
// @route   DELETE /api/barbers/:id
exports.deleteBarber = async (req, res, next) => {
  try {
    const barber = await Barber.findByIdAndDelete(req.params.id);
    if (!barber) {
      return res.status(404).json({ success: false, error: 'Barber not found' });
    }
    await Review.deleteMany({ barber: barber._id });
    res.status(200).json({ success: true, data: {} });
  } catch (error) {
    next(error);
  }
};

