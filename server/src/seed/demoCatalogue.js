// Additive only. Stable identifiers keep retries from restoring stock or overwriting edits.
const mongoose = require('mongoose');
const Farmer = require('../models/Farmer');
const Listing = require('../models/Listing');
const cities = require('../../../client/src/cities.json');
const photos = new Map(require('./seedData').sampleListings.map((l) => [l.crop, l.images[0]]));
const catalogue = [
  // City, fictional grower, locality, longitude, latitude, crop / variety / price / stock / fee / days
  [
    'Pune',
    'Meera Jadhav',
    'Manjri',
    73.987,
    18.49,
    ['Tomato', 'Abhinav', 32, 65, 20, 1],
    ['Onion', 'Bhima Red', 29, 120, 15, 2],
  ],
  [
    'Mumbai',
    'Nitin Patil',
    'Gorai',
    72.784,
    19.244,
    ['Tomato', 'Cherry', 85, 8, 30, 1],
    ['Potato', 'Kufri Jyoti', 38, 75, 25, 2],
  ],
  [
    'Nashik',
    'Asha Shinde',
    'Makhmalabad',
    73.761,
    20.043,
    ['Onion', 'Nashik Red', 24, 220, 35, 2],
    ['Wheat', 'Lokwan', 39, 145, 40, 3],
  ],
  [
    'Delhi',
    'Kavita Dagar',
    'Najafgarh',
    76.978,
    28.61,
    ['Basmati Rice', 'Pusa 1121', 105, 90, 0, 2],
    ['Potato', 'Kufri Bahar', 28, 150, 20, 1],
  ],
  [
    'Bengaluru',
    'Ravi Gowda',
    'Yelahanka',
    77.6,
    13.11,
    ['Tomato', 'Arka Rakshak', 36, 84, 25, 1],
    ['Onion', 'Rose', 52, 35, 20, 2],
  ],
  [
    'Chennai',
    'Selvi Raman',
    'Madhavaram',
    80.23,
    13.15,
    ['Rice', 'Ponni', 62, 160, 30, 2],
    ['Tomato', 'Country', 34, 42, 10, 1],
  ],
  [
    'Hyderabad',
    'Lakshmi Reddy',
    'Bowenpally',
    78.47,
    17.47,
    ['Rice', 'Sona Masoori', 58, 240, 25, 2],
    ['Onion', 'Light Red', 31, 80, 20, 1],
  ],
  [
    'Ahmedabad',
    'Ketan Patel',
    'Daskroi',
    72.66,
    22.94,
    ['Wheat', 'Bhalia', 49, 175, 35, 2],
    ['Potato', 'Kufri Badshah', 26, 98, 15, 1],
  ],
  [
    'Jaipur',
    'Sunita Saini',
    'Sanganer',
    75.8,
    26.82,
    ['Onion', 'N-53', 30, 70, 20, 1],
    ['Wheat', 'Raj 4037', 35, 250, 45, 3],
  ],
  [
    'Lucknow',
    'Anil Verma',
    'Kakori',
    80.786,
    26.868,
    ['Potato', 'Kufri Pukhraj', 23, 185, 15, 1],
    ['Wheat', 'HD 2967', 34, 200, 30, 2],
  ],
  [
    'Kolkata',
    'Mita Das',
    'Dhapa',
    88.43,
    22.54,
    ['Rice', 'Gobindobhog', 98, 46, 20, 2],
    ['Tomato', 'Roma', 41, 55, 15, 1],
  ],
  [
    'Ludhiana',
    'Gurpreet Kaur',
    'Gill',
    75.85,
    30.82,
    ['Wheat', 'HD 3086', 33, 350, 50, 3],
    ['Basmati Rice', 'Pusa 1509', 88, 125, 35, 2],
  ],
  [
    'Srinagar',
    'Farah Mir',
    'Harwan',
    74.91,
    34.16,
    ['Apple', 'Red Delicious', 135, 95, 45, 2],
    ['Apple', 'Maharaji', 112, 9, 40, 1],
  ],
  [
    'Guwahati',
    'Bina Saikia',
    'Azara',
    91.59,
    26.125,
    ['Rice', 'Joha', 110, 64, 25, 2],
    ['Potato', 'Kufri Megha', 32, 85, 20, 1],
  ],
];

async function addCatalogue() {
  const id = (suffix) =>
    new mongoose.Types.ObjectId('de00ca7a10a00000' + String(suffix).padStart(8, '0'));
  const now = Date.now();
  const rows = [];
  for (const [i, [city, name, village, lng, lat, ...products]] of catalogue.entries()) {
    const { district, state } = cities.find((c) => c.name === city);
    const location = { village, district, state, geo: { type: 'Point', coordinates: [lng, lat] } };
    const farmer = new Farmer({
      _id: id(i + 1),
      demo: true,
      username: 'ks_demo_' + city.toLowerCase(),
      name: name + ' (Demo)',
      phone: '00000000' + String(i + 1).padStart(2, '0'),
      passwordHash: 'disabled',
      location,
      farmerDetails: {
        farmSizeAcres: 2 + (i % 7),
        primaryCrops: [...new Set(products.map((p) => p[0]))],
      },
    });
    rows.push(farmer);
    for (const [
      j,
      [crop, variety, pricePerKg, quantityKg, deliveryFee, deliveryDays],
    ] of products.entries()) {
      const category = ['Rice', 'Wheat', 'Basmati Rice'].includes(crop)
        ? 'Grains'
        : crop === 'Apple'
          ? 'Fruits'
          : 'Vegetables';
      const age = category === 'Grains' ? 30 + i : crop === 'Apple' ? 60 + i : (i + j) % 4;
      rows.push(
        new Listing({
          _id: id(100 + i * 10 + j),
          demo: true,
          farmerId: farmer._id,
          location,
          crop,
          variety,
          category,
          harvestDate: new Date(now - age * 86400000),
          quantityKg,
          pricePerKg,
          deliveryFee,
          deliveryDays,
          images: [photos.get(crop === 'Rice' ? 'Basmati Rice' : crop)],
          description:
            variety +
            ' ' +
            crop.toLowerCase() +
            ' from ' +
            village +
            ', near ' +
            city +
            '. Sample prices and delivery estimates for checkout testing.',
        }),
      );
    }
  }
  await Promise.all(rows.map((row) => row.validate()));
  return mongoose.connection.transaction(async (session) => {
    const counts = {};
    for (const Model of [Farmer, Listing]) {
      const docs = rows.filter((r) => r instanceof Model);
      const result = await Model.bulkWrite(
        docs.map((doc) => ({
          updateOne: {
            filter: { _id: doc._id, demo: true },
            update: {
              $setOnInsert: {
                ...doc.toObject(),
                createdAt: new Date(now),
                updatedAt: new Date(now),
                __v: 0,
              },
            },
            upsert: true,
            timestamps: false,
          },
        })),
        { session },
      );
      counts[Model.modelName] = result.upsertedCount;
    }
    return counts;
  });
}
module.exports = addCatalogue;
if (require.main === module) {
  require('dotenv').config({ path: require('path').resolve(__dirname, '../../.env'), quiet: true });
  if (process.argv[2] !== '--add-production-demos')
    throw new Error('Expected --add-production-demos');
  mongoose
    .connect(process.env.MONGO_URI, {
      dbName: 'kisan_setu_prod',
      autoIndex: false,
      autoCreate: false,
      serverSelectionTimeoutMS: 10000,
    })
    .then(() => addCatalogue())
    .then(console.log)
    .catch((e) => {
      console.error(e.name, e.code);
      process.exitCode = 1;
    })
    .finally(() => mongoose.disconnect());
}
