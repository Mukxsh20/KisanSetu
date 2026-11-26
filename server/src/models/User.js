const Farmer = require('./Farmer');
const Consumer = require('./Consumer');
const Admin = require('./Admin');
const {
  getModelByRole,
  isUsernameTaken,
  isPhoneTaken,
  findUserByIdentifier,
  findUserById,
} = require('../utils/userHelper');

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
