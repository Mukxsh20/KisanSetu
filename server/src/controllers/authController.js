const { saveAccount } = require('../models/Identity');
const bcrypt = require('bcryptjs');
const { startSession, allowed, production } = require('../middleware/auth');
const {
  Farmer,
  Consumer,
  isUsernameTaken,
  isPhoneTaken,
  findUserByIdentifier,
} = require('../utils/userHelper');

// District coordinates helper
const DISTRICT_COORDS = {
  ...Object.fromEntries(require('../../../client/src/cities.json').map((c) => [c.name, c.point])),
  Pune: [73.8567, 18.5204],
  Nashik: [73.7898, 19.9975],
  Nagpur: [79.0882, 21.1458],
  Varanasi: [82.9739, 25.3176],
  Karnal: [76.9848, 29.6857],
  Shimla: [77.1734, 31.1048],
  Indore: [75.8577, 22.7196],
  Guntur: [80.4365, 16.3067],
  Wayanad: [76.132, 11.6854],
  Ahmedabad: [72.5714, 23.0225],
  default: [73.8567, 18.5204],
};

// POST /api/auth/register
const register = async (req, res) => {
  try {
    const { username, name, phone, password, role = 'buyer', location, farmerDetails } = req.body;

    const normalizedUsername = (username || '').toLowerCase().trim();
    if (!['buyer', 'consumer', 'farmer'].includes(role)) {
      return res.status(403).json({ success: false, message: 'Invalid account type.' });
    }
    const normalizedPhone = (phone || '').trim();

    if (!normalizedUsername) {
      return res.status(400).json({
        success: false,
        message: 'Username is required.',
      });
    }

    // 1. Enforce global username uniqueness across all collections
    const usernameTaken = await isUsernameTaken(normalizedUsername);
    if (usernameTaken) {
      return res.status(409).json({
        success: false,
        message: `Username '${normalizedUsername}' is already taken. Please choose another username.`,
      });
    }

    // 2. Enforce global phone uniqueness across all collections
    const phoneTaken = await isPhoneTaken(normalizedPhone);
    if (phoneTaken) {
      return res.status(409).json({
        success: false,
        message: 'A user with this phone number already exists. Please log in instead.',
      });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    // Determine coordinates
    let coords;
    if (location && location.coordinates && location.coordinates.length === 2) {
      coords = location.coordinates;
    } else if (location && location.district && DISTRICT_COORDS[location.district]) {
      coords = DISTRICT_COORDS[location.district];
    }

    const locationData = {
      village: location?.village || '',
      district: location?.district || 'Pune',
      state: location?.state || 'Maharashtra',
      geo: coords ? { type: 'Point', coordinates: coords } : undefined,
    };

    let user;
    const normalizedRole = role.toLowerCase().trim();

    if (normalizedRole === 'farmer') {
      user = new Farmer({
        username: normalizedUsername,
        name,
        phone: normalizedPhone,
        passwordHash,
        role: 'farmer',
        location: locationData,
        verified: false,
        farmerDetails: farmerDetails || {},
      });
    } else {
      // Default: Consumer / Buyer
      user = new Consumer({
        username: normalizedUsername,
        name,
        phone: normalizedPhone,
        passwordHash,
        role: normalizedRole === 'consumer' ? 'consumer' : 'buyer',
        location: locationData,
        verified: true,
      });
    }

    await saveAccount(user);
    await startSession(req, res, user);

    return res.status(201).json({
      success: true,
      message: 'Registration successful!',
      user: user.toSafeObject(),
    });
  } catch (error) {
    if (error.code === 11000)
      return res.status(409).json({ message: 'Username or phone already registered.' });
    console.error('Registration error:', error.name);
    return res.status(500).json({
      success: false,
      message: 'Server error during registration',
    });
  }
};

// POST /api/auth/login
const login = async (req, res) => {
  try {
    const { identifier, phone, username, password } = req.body;
    const loginId = identifier || username || phone;

    if (!loginId || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide your username or phone number and password',
      });
    }

    // Look up user across Farmers, Consumers, and Admins
    const user = await findUserByIdentifier(loginId);
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials.',
      });
    }

    const isMatch = await user.comparePassword(password);
    if (
      !isMatch ||
      !allowed(user) ||
      (production && ['password123', 'admin123'].includes(password))
    ) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials.',
      });
    }

    await startSession(req, res, user);

    return res.status(200).json({
      success: true,
      message: `Welcome back, ${user.name}!`,
      user: user.toSafeObject(),
    });
  } catch (error) {
    console.error('Login error:', error.name, error.code);
    return res.status(500).json({
      success: false,
      message: 'Server error during login',
    });
  }
};

// GET /api/auth/me
const getMe = async (req, res) => {
  try {
    return res.status(200).json({
      success: true,
      user: req.user.toSafeObject(),
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Error fetching user profile',
    });
  }
};

// PUT /api/auth/profile
const updateProfile = async (req, res) => {
  try {
    const { username, name, location, farmerDetails } = req.body;
    const user = req.user;

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (username) {
      const normalizedUsername = username.toLowerCase().trim();
      if (normalizedUsername !== user.username) {
        const usernameTaken = await isUsernameTaken(normalizedUsername, user._id);
        if (usernameTaken) {
          return res.status(409).json({
            success: false,
            message: `Username '${normalizedUsername}' is already taken.`,
          });
        }
        user.username = normalizedUsername;
      }
    }

    if (name) user.name = name;
    if (location) {
      if (location.village !== undefined) user.location.village = location.village;
      if (location.district) user.location.district = location.district;
      if (location.state) user.location.state = location.state;
      if (location.coordinates && location.coordinates.length === 2) {
        user.location.geo = {
          type: 'Point',
          coordinates: location.coordinates,
        };
      }
    }
    if (farmerDetails && user.role === 'farmer') {
      user.farmerDetails = { ...user.farmerDetails, ...farmerDetails };
    }

    if (user.isModified('username')) await saveAccount(user);
    else await user.save();

    return res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      user: user.toSafeObject(),
    });
  } catch (error) {
    if (error.code === 11000)
      return res.status(409).json({ message: 'Username or phone already registered.' });
    return res.status(500).json({
      success: false,
      message: 'Error updating profile',
    });
  }
};

module.exports = {
  register,
  login,
  getMe,
  updateProfile,
  DISTRICT_COORDS,
};
