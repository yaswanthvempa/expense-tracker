const asyncHandler = require('../utils/asyncHandler');
const userService = require('../services/userService');

const getProfile = asyncHandler(async (req, res) => {
  const user = await userService.getUserProfile(req.user.id);
  res.status(200).json({
    success: true,
    data: { user },
  });
});

const updateProfile = asyncHandler(async (req, res) => {
  const { full_name, email, currency, monthly_income_goal } = req.body;
  const user = await userService.updateUserProfile(req.user.id, {
    full_name,
    email,
    currency,
    monthly_income_goal,
  });

  res.status(200).json({
    success: true,
    message: 'Profile updated successfully.',
    data: { user },
  });
});

const changePassword = asyncHandler(async (req, res) => {
  const { current_password, new_password } = req.body;
  const result = await userService.changeUserPassword(req.user.id, {
    current_password,
    new_password,
  });

  res.status(200).json({
    success: true,
    message: result.message,
  });
});

module.exports = {
  getProfile,
  updateProfile,
  changePassword,
};
