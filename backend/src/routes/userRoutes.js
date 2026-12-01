const express = require('express');
const userController = require('../controllers/userController');
const authenticate = require('../middleware/authMiddleware');
const validateRequest = require('../middleware/validateMiddleware');
const { updateProfileRules, changePasswordRules } = require('../validators/userValidator');

const router = express.Router();

router.use(authenticate);

router.get('/profile', userController.getProfile);
router.put('/profile', updateProfileRules, validateRequest, userController.updateProfile);
router.put('/change-password', changePasswordRules, validateRequest, userController.changePassword);

module.exports = router;
