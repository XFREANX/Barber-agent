const express = require('express');
const { register, login, getMe, updateProfile, forgotPassword, resetPassword } = require('../controllers/authController');
const { protect } = require('../middlewares/auth');
const { validate, registerSchema, loginSchema, updateUserSchema, forgotPasswordSchema, resetPasswordSchema } = require('../middlewares/validators');

const router = express.Router();

router.post('/register', validate(registerSchema), register);
router.post('/login', validate(loginSchema), login);
router.post('/forgot-password', validate(forgotPasswordSchema), forgotPassword);
router.put('/reset-password/:token', validate(resetPasswordSchema), resetPassword);
router.get('/me', protect, getMe);
router.put('/profile', protect, validate(updateUserSchema), updateProfile);

module.exports = router;


