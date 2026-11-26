const seedData = {
  users: [
    // --- FARMERS ---
    {
      username: 'ramesh_patel',
      name: 'Ramesh Patel',
      phone: '9876543210',
      password: 'password123',
      role: 'farmer',
      location: {
        village: 'Khed Shivapur',
        district: 'Pune',
        state: 'Maharashtra',
        geo: { type: 'Point', coordinates: [73.8567, 18.5204] },
      },
      verified: true,
      farmerDetails: {
        farmSizeAcres: 8.5,
        primaryCrops: ['Wheat', 'Tomato', 'Onion'],
        farmingType: 'Organic',
        kycDocumentNote: 'Aadhaar & Land Registry 7/12 extract verified by Taluka Officer.',
        verifiedAt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
      },
    },
    {
      username: 'sunita_deshmukh',
      name: 'Sunita Deshmukh',
      phone: '9876543211',
      password: 'password123',
      role: 'farmer',
      location: {
        village: 'Pimpalgaon',
        district: 'Nashik',
        state: 'Maharashtra',
        geo: { type: 'Point', coordinates: [73.7898, 19.9975] },
      },
      verified: true,
      farmerDetails: {
        farmSizeAcres: 12,
        primaryCrops: ['Onion', 'Tomato', 'Grapes'],
        farmingType: 'Natural',
        kycDocumentNote: 'FPO Member & MahaAgri certified.',
        verifiedAt: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000),
      },
    },
    {
      username: 'gurpreet_singh',
      name: 'Gurpreet Singh',
      phone: '9876543212',
      password: 'password123',
      role: 'farmer',
      location: {
        village: 'Gharaunda',
        district: 'Karnal',
        state: 'Haryana',
        geo: { type: 'Point', coordinates: [76.9848, 29.6857] },
      },
      verified: true,
      farmerDetails: {
        farmSizeAcres: 25,
        primaryCrops: ['Basmati Rice', 'Wheat', 'Mustard'],
        farmingType: 'Conventional',
        kycDocumentNote: 'Kisan Credit Card & Mandi Gate Pass verified.',
        verifiedAt: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000),
      },
    },
    {
      username: 'ramakant_tiwari',
      name: 'Ramakant Tiwari',
      phone: '9876543213',
      password: 'password123',
      role: 'farmer',
      location: {
        village: 'Cholapur',
        district: 'Varanasi',
        state: 'Uttar Pradesh',
        geo: { type: 'Point', coordinates: [82.9739, 25.3176] },
      },
      verified: false, // Pending KYC
      farmerDetails: {
        farmSizeAcres: 4.2,
        primaryCrops: ['Potato', 'Mustard', 'Wheat'],
        farmingType: 'Conventional',
        kycDocumentNote: 'Awaiting village Pradhan verification stamp.',
      },
    },
    {
      username: 'devraj_hegde',
      name: 'Devraj Hegde',
      phone: '9876543214',
      password: 'password123',
      role: 'farmer',
      location: {
        village: 'Sulthan Bathery',
        district: 'Wayanad',
        state: 'Kerala',
        geo: { type: 'Point', coordinates: [76.132, 11.6854] },
      },
      verified: true,
      farmerDetails: {
        farmSizeAcres: 15,
        primaryCrops: ['Cardamom', 'Ginger', 'Turmeric'],
        farmingType: 'Organic',
        kycDocumentNote: 'Spices Board Registered Organic Grower.',
        verifiedAt: new Date(Date.now() - 45 * 24 * 60 * 60 * 1000),
      },
    },
    {
      username: 'kailash_verma',
      name: 'Kailash Verma',
      phone: '9876543215',
      password: 'password123',
      role: 'farmer',
      location: {
        village: 'Kotkhai',
        district: 'Shimla',
        state: 'Himachal Pradesh',
        geo: { type: 'Point', coordinates: [77.1734, 31.1048] },
      },
      verified: true,
      farmerDetails: {
        farmSizeAcres: 6,
        primaryCrops: ['Apple', 'Garlic'],
        farmingType: 'Natural',
        kycDocumentNote: 'HPMC grower identity verified.',
        verifiedAt: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000),
      },
    },
    {
      username: 'shivaji_gaikwad',
      name: 'Shivaji Gaikwad',
      phone: '9876543216',
      password: 'password123',
      role: 'farmer',
      location: {
        village: 'Saswad',
        district: 'Pune',
        state: 'Maharashtra',
        geo: { type: 'Point', coordinates: [73.985, 18.345] },
      },
      verified: false, // Pending KYC & Outlier listing seller
      farmerDetails: {
        farmSizeAcres: 3,
        primaryCrops: ['Tomato', 'Onion'],
        farmingType: 'Conventional',
        kycDocumentNote: 'New applicant — submitted land receipt 2 days ago.',
      },
    },

    // --- BUYERS / CONSUMERS ---
    {
      username: 'priya_sharma',
      name: 'Priya Sharma',
      phone: '9123456780',
      password: 'password123',
      role: 'buyer',
      location: {
        village: 'Kothrud',
        district: 'Pune',
        state: 'Maharashtra',
        geo: { type: 'Point', coordinates: [73.815, 18.5074] },
      },
      verified: true,
    },
    {
      username: 'amit_retailer',
      name: 'Amit Verma (FPO Retailer)',
      phone: '9123456781',
      password: 'password123',
      role: 'buyer',
      location: {
        village: 'Vashi Wholesale Hub',
        district: 'Mumbai',
        state: 'Maharashtra',
        geo: { type: 'Point', coordinates: [72.9982, 19.0771] },
      },
      verified: true,
    },
    {
      username: 'urban_fresh',
      name: 'Urban Fresh Direct',
      phone: '9123456782',
      password: 'password123',
      role: 'buyer',
      location: {
        village: 'Connaught Market',
        district: 'Delhi',
        state: 'Delhi',
        geo: { type: 'Point', coordinates: [77.2167, 28.6333] },
      },
      verified: true,
    },

    // --- ADMIN ---
    {
      username: 'admin_officer',
      name: 'KisanSetu Admin Officer',
      phone: '9999999999',
      password: 'admin123',
      role: 'admin',
      location: {
        village: 'Krishi Bhawan',
        district: 'Delhi',
        state: 'Delhi',
        geo: { type: 'Point', coordinates: [77.209, 28.6139] },
      },
      verified: true,
    },
  ],

  cropsPriceHistory: [
    // Pune Price History (6 months)
    { crop: 'Wheat', district: 'Pune', state: 'Maharashtra', basePrice: 32 },
    { crop: 'Tomato', district: 'Pune', state: 'Maharashtra', basePrice: 36 },
    { crop: 'Onion', district: 'Pune', state: 'Maharashtra', basePrice: 35 },
    { crop: 'Potato', district: 'Pune', state: 'Maharashtra', basePrice: 28 },
    { crop: 'Soybean', district: 'Pune', state: 'Maharashtra', basePrice: 48 },

    // Nashik Price History
    { crop: 'Onion', district: 'Nashik', state: 'Maharashtra', basePrice: 32 },
    { crop: 'Tomato', district: 'Nashik', state: 'Maharashtra', basePrice: 34 },
    { crop: 'Grapes', district: 'Nashik', state: 'Maharashtra', basePrice: 85 },

    // Karnal Price History
    { crop: 'Basmati Rice', district: 'Karnal', state: 'Haryana', basePrice: 78 },
    { crop: 'Wheat', district: 'Karnal', state: 'Haryana', basePrice: 30 },
    { crop: 'Mustard', district: 'Karnal', state: 'Haryana', basePrice: 56 },

    // Varanasi Price History
    { crop: 'Potato', district: 'Varanasi', state: 'Uttar Pradesh', basePrice: 24 },
    { crop: 'Wheat', district: 'Varanasi', state: 'Uttar Pradesh', basePrice: 31 },

    // Shimla Price History
    { crop: 'Apple', district: 'Shimla', state: 'Himachal Pradesh', basePrice: 135 },
    { crop: 'Garlic', district: 'Shimla', state: 'Himachal Pradesh', basePrice: 140 },

    // Wayanad Price History
    { crop: 'Cardamom', district: 'Wayanad', state: 'Kerala', basePrice: 1850 },
    { crop: 'Ginger', district: 'Wayanad', state: 'Kerala', basePrice: 115 },
  ],

  sampleListings: [
    {
      farmerPhone: '9876543210', // Ramesh Patel (Pune)
      crop: 'Wheat',
      variety: 'Sharbati Gold',
      category: 'Grains',
      quantityKg: 1200,
      pricePerKg: 34,
      harvestDaysAgo: 5,
      farmingType: 'Organic',
      description: '100% Organically grown MP-lineage Sharbati golden wheat. Sun-dried, cleaned, ready for milling into sweet rotis.',
      village: 'Khed Shivapur',
      district: 'Pune',
      state: 'Maharashtra',
      coordinates: [73.8567, 18.5204],
      images: [
        'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?w=700&auto=format&fit=crop&q=80',
        'https://images.unsplash.com/photo-1508746829417-e6f548d8d6ed?w=700&auto=format&fit=crop&q=80',
      ],
    },
    {
      farmerPhone: '9876543210', // Ramesh Patel (Pune)
      crop: 'Tomato',
      variety: 'Desi Hybrid Red',
      category: 'Vegetables',
      quantityKg: 450,
      pricePerKg: 36,
      harvestDaysAgo: 1,
      farmingType: 'Organic',
      description: 'Plump, naturally ripened farm-fresh tomatoes with high pulp content and tangy flavor. Harvested yesterday morning.',
      village: 'Khed Shivapur',
      district: 'Pune',
      state: 'Maharashtra',
      coordinates: [73.8567, 18.5204],
      images: [
        'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?w=700&auto=format&fit=crop&q=80',
        'https://images.unsplash.com/photo-1518977676601-b53f82aba655?w=700&auto=format&fit=crop&q=80',
      ],
    },
    {
      farmerPhone: '9876543211', // Sunita Deshmukh (Nashik)
      crop: 'Onion',
      variety: 'Nashik Red Garwa',
      category: 'Vegetables',
      quantityKg: 2500,
      pricePerKg: 33,
      harvestDaysAgo: 8,
      farmingType: 'Natural',
      description: 'Famous Lasalgaon-style red storage onions with long shelf life (up to 4 months in ventilated storage). High pungency.',
      village: 'Pimpalgaon',
      district: 'Nashik',
      state: 'Maharashtra',
      coordinates: [73.7898, 19.9975],
      images: [
        'https://images.unsplash.com/photo-1618512496248-a07fe83aa8cb?w=700&auto=format&fit=crop&q=80',
      ],
    },
    {
      farmerPhone: '9876543212', // Gurpreet Singh (Karnal)
      crop: 'Basmati Rice',
      variety: 'Traditional Pusa 1121',
      category: 'Grains',
      quantityKg: 3000,
      pricePerKg: 82,
      harvestDaysAgo: 20,
      farmingType: 'Conventional',
      description: 'Extra long grain aged Pusa 1121 Basmati Rice. High aroma, non-sticky when cooked, perfect for biryani and commercial kitchens.',
      village: 'Gharaunda',
      district: 'Karnal',
      state: 'Haryana',
      coordinates: [76.9848, 29.6857],
      images: [
        'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=700&auto=format&fit=crop&q=80',
      ],
    },
    {
      farmerPhone: '9876543215', // Kailash Verma (Shimla)
      crop: 'Apple',
      variety: 'Royal Delicious',
      category: 'Fruits',
      quantityKg: 800,
      pricePerKg: 138,
      harvestDaysAgo: 3,
      farmingType: 'Natural',
      description: 'Crunchy high-altitude Himalayan apples from 7,500 ft Kotkhai orchards. Zero wax, pesticide-controlled orchard fresh.',
      village: 'Kotkhai',
      district: 'Shimla',
      state: 'Himachal Pradesh',
      coordinates: [77.1734, 31.1048],
      images: [
        'https://images.unsplash.com/photo-1560806887-1e4cd0b6cbd6?w=700&auto=format&fit=crop&q=80',
      ],
    },
    {
      farmerPhone: '9876543214', // Devraj Hegde (Wayanad)
      crop: 'Cardamom',
      variety: 'Malabar 8mm Extra Bold',
      category: 'Spices',
      quantityKg: 120,
      pricePerKg: 1820,
      harvestDaysAgo: 10,
      farmingType: 'Organic',
      description: 'GI-tagged Wayanad green cardamom, sun-cured with intact essential oil pods. Direct from shade-grown forest plantations.',
      village: 'Sulthan Bathery',
      district: 'Wayanad',
      state: 'Kerala',
      coordinates: [76.132, 11.6854],
      images: [
        'https://images.unsplash.com/photo-1599940824399-b87987ceb72a?w=700&auto=format&fit=crop&q=80',
      ],
    },
    {
      farmerPhone: '9876543213', // Ramakant Tiwari (Varanasi)
      crop: 'Potato',
      variety: 'Kufri Jyoti',
      category: 'Vegetables',
      quantityKg: 1800,
      pricePerKg: 25,
      harvestDaysAgo: 4,
      farmingType: 'Conventional',
      description: 'Medium-to-large size smooth skin Kufri Jyoti potatoes. Direct from fertile Gangetic plains with low sugar content.',
      village: 'Cholapur',
      district: 'Varanasi',
      state: 'Uttar Pradesh',
      coordinates: [82.9739, 25.3176],
      images: [
        'https://images.unsplash.com/photo-1518977676601-b53f82aba655?w=700&auto=format&fit=crop&q=80',
      ],
    },
    // FLAG DISTRESS SALE CANDIDATE (Demonstrating ML/Anomaly Flagging)
    {
      farmerPhone: '9876543216', // Shivaji Gaikwad (Pune)
      crop: 'Tomato',
      variety: 'Desi Red',
      category: 'Vegetables',
      quantityKg: 600,
      pricePerKg: 14, // Pune benchmark is ~₹36/kg. At ₹14, it is > 60% below district average!
      harvestDaysAgo: 2,
      farmingType: 'Conventional',
      description: 'Urgent harvest clearance sale. Need quick liquidity due to post-monsoon storage shortage.',
      village: 'Saswad',
      district: 'Pune',
      state: 'Maharashtra',
      coordinates: [73.985, 18.345],
      images: [
        'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?w=700&auto=format&fit=crop&q=80',
      ],
    },
  ],
};

module.exports = seedData;
