const Farmer = require('../models/Farmer');
const Consumer = require('../models/Consumer');
const Admin = require('../models/Admin');

/**
 * Get the appropriate Mongoose model based on the role string.
 */
function getModelByRole(role) {
  if (!role) return null;
  const normalized = role.toLowerCase().trim();
  if (normalized === 'farmer') return Farmer;
  if (normalized === 'consumer' || normalized === 'buyer') return Consumer;
  if (normalized === 'admin') return Admin;
  return null;
}

/**
 * Check if a username is already taken across ANY collection (farmers, consumers, admins).
 */
async function isUsernameTaken(username, excludeId = null) {
  if (!username) return false;
  const lowerUsername = username.toLowerCase().trim();
  const query = { username: lowerUsername };

  const [farmer, consumer, admin] = await Promise.all([
    Farmer.findOne(query),
    Consumer.findOne(query),
    Admin.findOne(query),
  ]);

  const matches = [farmer, consumer, admin].filter(Boolean);
  if (matches.length === 0) return false;

  if (excludeId) {
    return matches.some((doc) => doc._id.toString() !== excludeId.toString());
  }
  return true;
}

/**
 * Check if a phone number is already registered across ANY collection (farmers, consumers, admins).
 */
async function isPhoneTaken(phone, excludeId = null) {
  if (!phone) return false;
  const trimmedPhone = phone.trim();
  const query = { phone: trimmedPhone };

  const [farmer, consumer, admin] = await Promise.all([
    Farmer.findOne(query),
    Consumer.findOne(query),
    Admin.findOne(query),
  ]);

  const matches = [farmer, consumer, admin].filter(Boolean);
  if (matches.length === 0) return false;

  if (excludeId) {
    return matches.some((doc) => doc._id.toString() !== excludeId.toString());
  }
  return true;
}

/**
 * Find user across all 3 collections by username or phone number.
 */
async function findUserByIdentifier(identifier) {
  if (!identifier) return null;
  const trimmed = identifier.trim();
  const lower = trimmed.toLowerCase();
  if (lower.includes('@')) return Admin.findOne({ email: lower });

  const query = {
    $or: [{ username: lower }, { phone: trimmed }],
  };

  const [farmer, consumer, admin] = await Promise.all([
    Farmer.findOne(query),
    Consumer.findOne(query),
    Admin.findOne(query),
  ]);

  return farmer || consumer || admin || null;
}

/**
 * Find user by ID and optional role across collections.
 */
async function findUserById(id, role = null) {
  if (!id) return null;

  if (role) {
    const Model = getModelByRole(role);
    if (Model) {
      const user = await Model.findById(id);
      if (user) return user;
    }
  }

  // Fallback to checking all 3 collections
  const [farmer, consumer, admin] = await Promise.all([
    Farmer.findById(id),
    Consumer.findById(id),
    Admin.findById(id),
  ]);

  return farmer || consumer || admin || null;
}

module.exports = {
  Farmer,
  Consumer,
  Admin,
  getModelByRole,
  isUsernameTaken,
  isPhoneTaken,
  findUserByIdentifier,
  findUserById,
};
