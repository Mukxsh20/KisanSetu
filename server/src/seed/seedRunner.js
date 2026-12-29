const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const { env } = require('../config/env');
const { connectDB } = require('../config/db');
const Farmer = require('../models/Farmer');
const Consumer = require('../models/Consumer');
const Admin = require('../models/Admin');
const Listing = require('../models/Listing');
const Order = require('../models/Order');
const PriceHistory = require('../models/PriceHistory');
const seedData = require('./seedData');
const { evaluateListingPrice } = require('../services/fairPriceService');

async function runSeed() {
  try {
    console.log('\n🌱 Starting KisanSetu Database Seed Process...');
    if (!['development', 'test'].includes(env.NODE_ENV) || process.env.VERCEL ||
        !/^mongodb:\/\/(localhost|127\.0\.0\.1)(:\d+)?\/kisan_(demo|test)(\?replicaSet=[\w-]+)?$/.test(env.MONGO_URI) ||
        process.env.ALLOW_DEMO_RESET !== 'yes') {
      throw new Error('Seed requires an explicit reset of a local kisan_demo or kisan_test database.');
    }
    await connectDB(env.MONGO_URI);
    await mongoose.connection.collection('sessions').deleteMany({});
    await mongoose.connection.collection('produceimages').deleteMany({});

    // 1. Clean existing collections (farmers, consumers, admins, listings, orders, pricehistories)
    console.log('🧹 Resetting local demo collections...');
    
    await Promise.all([
      require('../models/Audit').Audit.deleteMany({}),
      require('../models/Shopping').deleteMany({}),
      require('../models/Identity').Identity.deleteMany({}),
      Farmer.deleteMany({}),
      Consumer.deleteMany({}),
      Admin.deleteMany({}),
      Listing.deleteMany({}),
      Order.deleteMany({}),
      PriceHistory.deleteMany({}),
    ]);
    console.log('✅ Dedicated collections (farmers, consumers, admins, listings, orders, pricehistories) cleared.');

    // 2. Insert Users into separate dedicated collections
    console.log('👤 Seeding Users into dedicated Farmer, Consumer, and Admin collections...');
    const userMap = {}; // phone & username -> userDoc

    for (const userData of seedData.users) {
      const salt = await bcrypt.genSalt(10);
      const passwordHash = await bcrypt.hash(userData.password, salt);

      let createdUser;
      if (userData.role === 'farmer') {
        createdUser = await Farmer.create({
          ...userData,
          passwordHash,
        });
      } else if (userData.role === 'admin') {
        createdUser = await Admin.create({
          ...userData,
          passwordHash,
        });
      } else {
        createdUser = await Consumer.create({
          ...userData,
          passwordHash,
        });
      }

      userMap[createdUser.phone] = createdUser;
      userMap[createdUser.username] = createdUser;
    }
    console.log(`✅ Seeded ${seedData.users.length} users into distinct collections.`);

    // 3. Seed Price History (Historical time-series over 180 days)
    console.log('📈 Generating 6-month historical price trends for Indian agricultural hubs...');
    const priceRecords = [];
    const now = new Date();

    for (const cropMeta of seedData.cropsPriceHistory) {
      // Generate 24 weekly data points (approx 6 months)
      for (let i = 24; i >= 0; i--) {
        const pointDate = new Date(now.getTime() - i * 7 * 24 * 60 * 60 * 1000);
        // Seasonal variation with gentle wave + random noise
        const seasonalFactor = 1 + 0.12 * Math.sin((i / 24) * 2 * Math.PI);
        const randomJitter = (Math.random() - 0.5) * 0.08;
        const avgPrice = Math.round(cropMeta.basePrice * (seasonalFactor + randomJitter) * 10) / 10;
        const minPrice = Math.round(avgPrice * 0.88 * 10) / 10;
        const maxPrice = Math.round(avgPrice * 1.15 * 10) / 10;

        priceRecords.push({
          crop: cropMeta.crop,
          district: cropMeta.district,
          state: cropMeta.state,
          date: pointDate,
          avgPrice,
          minPrice,
          maxPrice,
          source: 'computed',
        });
      }
    }

    await PriceHistory.insertMany(priceRecords);
    console.log(`✅ Seeded ${priceRecords.length} historical price trend data points.`);

    // 4. Seed Produce Listings with Fair-Price Evaluation
    console.log('🌾 Seeding Produce Listings with Fair-Price Anomaly Evaluation...');
    const createdListings = [];

    for (const item of seedData.sampleListings) {
      const farmer = userMap[item.farmerPhone];
      if (!farmer) {
        console.warn(`Farmer with phone ${item.farmerPhone} not found, skipping.`);
        continue;
      }

      const harvestDate = new Date(now.getTime() - item.harvestDaysAgo * 24 * 60 * 60 * 1000);

      // Evaluate price for distress sale / anomaly
      const evalResult = await evaluateListingPrice(item.crop, item.district, item.pricePerKg);

      const listing = await Listing.create({
        farmerId: farmer._id,
        crop: item.crop,
        variety: item.variety,
        category: item.category,
        quantityKg: item.quantityKg,
        initialQuantityKg: item.quantityKg,
        pricePerKg: item.pricePerKg,
        harvestDate,
        images: item.images,
        description: item.description,
        farmingType: item.farmingType,
        location: {
          village: item.village,
          district: item.district,
          state: item.state,
          geo: {
            type: 'Point',
            coordinates: item.coordinates,
          },
        },
        status: 'available',
        flagged: evalResult.flagged,
        flagReason: evalResult.flagReason,
        districtBenchmarkPrice: evalResult.benchmarkPrice,
      });

      createdListings.push(listing);
    }
    console.log(`✅ Seeded ${createdListings.length} listings linked to dedicated Farmer models.`);

    // 5. Seed Sample Orders across all lifecycle stages
    console.log('📦 Seeding sample Orders with lifecycle tracking timelines...');
    const buyer1 = userMap['9123456780']; // Priya Sharma
    const buyer2 = userMap['9123456781']; // Amit Verma

    if (createdListings.length >= 3 && buyer1 && buyer2) {
      const wheatListing = createdListings[0];
      const tomatoListing = createdListings[1];
      const onionListing = createdListings[2];

      // Order 1: Delivered Wheat Order
      await Order.create({
        listingId: wheatListing._id,
        buyerId: buyer1._id,
        farmerId: wheatListing.farmerId,
        quantityKg: 100,
        agreedPrice: wheatListing.pricePerKg,
        totalAmount: 100 * wheatListing.pricePerKg,
        status: 'delivered',
        paymentStatus: 'paid',
        paymentMethod: 'Direct UPI Transfer',
        deliveryAddress: {
          street: 'Flat 402, Green Meadows, Kothrud',
          village: 'Kothrud',
          district: 'Pune',
          state: 'Maharashtra',
          pincode: '411038',
          contactPhone: buyer1.phone,
        },
        timeline: [
          {
            status: 'pending',
            timestamp: new Date(now.getTime() - 4 * 24 * 60 * 60 * 1000),
            note: 'Order placed by buyer for 100kg Sharbati Wheat.',
            updatedBy: 'Buyer',
          },
          {
            status: 'confirmed',
            timestamp: new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000),
            note: 'Farmer confirmed order. Packaging into 50kg jute bags.',
            updatedBy: 'Farmer',
          },
          {
            status: 'in_transit',
            timestamp: new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000),
            note: 'Dispatched via local farm logistics tempo (MH-12-AB-4567).',
            updatedBy: 'Farmer',
          },
          {
            status: 'delivered',
            timestamp: new Date(now.getTime() - 1 * 24 * 60 * 60 * 1000),
            note: 'Produce received and inspected by buyer in pristine condition.',
            updatedBy: 'Farmer',
          },
        ],
      });

      // Order 2: In-Transit Tomato Order
      await Order.create({
        listingId: tomatoListing._id,
        buyerId: buyer1._id,
        farmerId: tomatoListing.farmerId,
        quantityKg: 50,
        agreedPrice: tomatoListing.pricePerKg,
        totalAmount: 50 * tomatoListing.pricePerKg,
        status: 'in_transit',
        paymentStatus: 'paid',
        paymentMethod: 'Kisan Escrow Pay',
        deliveryAddress: {
          street: 'Flat 402, Green Meadows, Kothrud',
          village: 'Kothrud',
          district: 'Pune',
          state: 'Maharashtra',
          pincode: '411038',
          contactPhone: buyer1.phone,
        },
        timeline: [
          {
            status: 'pending',
            timestamp: new Date(now.getTime() - 12 * 60 * 60 * 1000),
            note: 'Order placed for 50kg fresh tomatoes.',
            updatedBy: 'Buyer',
          },
          {
            status: 'confirmed',
            timestamp: new Date(now.getTime() - 8 * 60 * 60 * 1000),
            note: 'Fresh morning harvest sorted into ventilated crates.',
            updatedBy: 'Farmer',
          },
          {
            status: 'in_transit',
            timestamp: new Date(now.getTime() - 3 * 60 * 60 * 1000),
            note: 'Vehicle out for direct doorstep delivery.',
            updatedBy: 'Farmer',
          },
        ],
      });

      // Order 3: Pending Large Bulk Onion Order
      await Order.create({
        listingId: onionListing._id,
        buyerId: buyer2._id,
        farmerId: onionListing.farmerId,
        quantityKg: 500,
        agreedPrice: onionListing.pricePerKg,
        totalAmount: 500 * onionListing.pricePerKg,
        status: 'pending',
        paymentStatus: 'pending',
        paymentMethod: 'Bank Transfer',
        deliveryAddress: {
          street: 'Warehouse 14, APMC Sector 19, Vashi',
          village: 'Vashi',
          district: 'Mumbai',
          state: 'Maharashtra',
          pincode: '400703',
          contactPhone: buyer2.phone,
        },
        timeline: [
          {
            status: 'pending',
            timestamp: new Date(now.getTime() - 2 * 60 * 60 * 1000),
            note: 'Bulk purchase order placed by FPO Retailer.',
            updatedBy: 'Buyer',
          },
        ],
      });

      console.log('✅ Seeded 3 multi-state sample orders.');
    }

    // Ensure 2dsphere indexes are built
    console.log('🗺️ Rebuilding geospatial 2dsphere indexes on MongoDB...');
    await Listing.ensureIndexes();
    await Farmer.ensureIndexes();
    await Consumer.ensureIndexes();
    await Admin.ensureIndexes();

    console.log('\n✨ Database seeding completed successfully!');
    console.log('----------------------------------------------------');
    console.log('🔑 DEMO CREDENTIALS:');
    console.log('👨‍🌾 Farmer (Ramesh Patel, Pune):  Username: ramesh_patel | Phone: 9876543210 | Pass: password123');
    console.log('🛒 Buyer (Priya Sharma, Pune):    Username: priya_sharma | Phone: 9123456780 | Pass: password123');
    console.log('👮 Admin (KisanSetu Officer):     Username: admin_officer | Phone: 9999999999 | Pass: admin123');
    console.log('----------------------------------------------------\n');

    await mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error('❌ Seed failed:', error);
    process.exit(1);
  }
}

runSeed();
