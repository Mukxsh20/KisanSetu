const { z } = require('zod');

const registerSchema = z.object({
  username: z
    .string()
    .min(3, 'Username must be at least 3 characters')
    .max(30, 'Username cannot exceed 30 characters')
    .regex(/^[a-zA-Z0-9_]+$/, 'Username can only contain letters, numbers, and underscores'),
  name: z.string().min(2, 'Name must be at least 2 characters').max(80),
  phone: z
    .string()
    .min(10, 'Phone must be at least 10 digits')
    .max(15, 'Phone cannot exceed 15 digits'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  role: z.enum(['farmer', 'consumer', 'buyer', 'admin']).default('buyer'),
  location: z
    .object({
      village: z.string().optional().default(''),
      district: z.string().min(1, 'District is required').default('Pune'),
      state: z.string().min(1, 'State is required').default('Maharashtra'),
      coordinates: z.array(z.number()).length(2).optional(), // [lng, lat]
    })
    .optional(),
  farmerDetails: z
    .object({
      farmSizeAcres: z.number().optional(),
      primaryCrops: z.array(z.string()).optional(),
      farmingType: z.enum(['Organic', 'Natural', 'Conventional', 'Hydroponic']).optional(),
      kycDocumentNote: z.string().optional(),
    })
    .optional(),
});

const loginSchema = z
  .object({
    identifier: z.string().optional(),
    phone: z.string().optional(),
    username: z.string().optional(),
    password: z.string().min(1, 'Password is required'),
  })
  .refine((data) => data.identifier || data.phone || data.username, {
    message: 'Please provide either username or phone number',
  });

const createListingSchema = z.object({
  crop: z.string().min(2, 'Crop name is required'),
  variety: z.string().optional().default('Standard'),
  category: z
    .enum(['Grains', 'Vegetables', 'Fruits', 'Pulses', 'Spices', 'Oilseeds', 'Dairy & Other'])
    .default('Vegetables'),
  quantityKg: z.coerce.number().min(1, 'Quantity must be at least 1 kg'),
  pricePerKg: z.coerce.number().min(1, 'Price per kg must be at least ₹1'),
  harvestDate: z.string().min(1, 'Harvest date is required'),
  farmingType: z
    .enum(['Organic', 'Natural', 'Conventional', 'Hydroponic'])
    .default('Conventional'),
  description: z.string().optional().default(''),
  village: z.string().optional().default(''),
  district: z.string().optional().default('Pune'),
  state: z.string().optional().default('Maharashtra'),
  lng: z.coerce.number().optional(),
  lat: z.coerce.number().optional(),
});

const createOrderSchema = z.object({
  listingId: z.string().min(1, 'Listing ID is required'),
  quantityKg: z.number().min(1, 'Quantity must be at least 1 kg'),
  deliveryAddress: z.object({
    street: z.string().min(2, 'Street address is required'),
    village: z.string().optional().default(''),
    district: z.string().min(1, 'District is required'),
    state: z.string().min(1, 'State is required'),
    pincode: z.string().min(4, 'Pincode is required'),
    contactPhone: z.string().min(10, 'Contact phone is required'),
  }),
  paymentMethod: z
    .enum(['Cash on Delivery', 'Direct UPI Transfer', 'Kisan Escrow Pay', 'Bank Transfer'])
    .default('Direct UPI Transfer'),
});

const updateOrderStatusSchema = z.object({
  status: z.enum(['pending', 'confirmed', 'in_transit', 'delivered', 'cancelled']),
  note: z.string().optional().default(''),
  paymentStatus: z.enum(['pending', 'paid']).optional(),
});

function validate(schema) {
  return (req, res, next) => {
    try {
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        const errorMessages = parsed.error.errors.map((e) => `${e.path.join('.')}: ${e.message}`);
        return res.status(400).json({
          success: false,
          message: errorMessages.join(', '),
          errors: parsed.error.errors,
        });
      }
      req.validatedData = parsed.data;
      next();
    } catch (err) {
      return res.status(400).json({
        success: false,
        message: 'Invalid request data',
        error: err.message,
      });
    }
  };
}

module.exports = {
  validate,
  registerSchema,
  loginSchema,
  createListingSchema,
  createOrderSchema,
  updateOrderStatusSchema,
};
