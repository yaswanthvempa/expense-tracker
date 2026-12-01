const express = require('express');
const authController = require('../controllers/authController');
const authenticate = require('../middleware/authMiddleware');
const validateRequest = require('../middleware/validateMiddleware');
const { authRateLimiter } = require('../middleware/rateLimitMiddleware');
const { registerRules, loginRules } = require('../validators/authValidator');

const router = express.Router();

router.post('/register', authRateLimiter, registerRules, validateRequest, authController.register);
router.post('/login', authRateLimiter, loginRules, validateRequest, authController.login);
router.get('/me', authenticate, authController.getMe);

module.exports = router;
