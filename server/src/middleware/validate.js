const { z } = require('zod');

const registerSchema = z.object({
  username: z
    .string()
    .min(3, 'Username must be at least 3 characters')
    .max(30, 'Username cannot exceed 30 characters')
    .regex(
      /^(?![0-9]+$)[a-zA-Z0-9_]+$/,
      'Use letters, numbers and underscores with at least one non-digit',
    ),
  name: z.string().min(2, 'Name must be at least 2 characters').max(80),
  phone: z
    .string()
    .regex(/^\+?[0-9]{10,15}$/, 'Invalid phone number')
    .max(15, 'Phone cannot exceed 15 digits'),
  password: z
    .string()
    .min(12)
    .refine((value) => Buffer.byteLength(value) <= 72, 'Password exceeds 72 bytes'),
  role: z.enum(['farmer', 'consumer', 'buyer']).default('buyer'),
  location: z
    .object({
      village: z.string().optional().default(''),
      district: z.string().min(1, 'District is required').default('Pune'),
      state: z.string().min(1, 'State is required').default('Maharashtra'),
      coordinates: z.tuple([z.number().min(-180).max(180), z.number().min(-90).max(90)]).optional(), // [lng, lat]
    })
    .optional(),
  farmerDetails: z
    .object({
      farmSizeAcres: z.number().optional(),
      primaryCrops: z.array(z.string()).optional(),
      farmingType: z.enum(['Organic', 'Natural', 'Conventional', 'Hydroponic']).optional(),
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
  availableFrom: z.string().datetime().nullable().optional(),
  lowStockKg: z.coerce.number().min(0).max(1e7).optional(),
  crop: z.string().min(2, 'Crop name is required'),
  variety: z.string().optional().default('Standard'),
  category: z
    .enum(['Grains', 'Vegetables', 'Fruits', 'Pulses', 'Spices', 'Oilseeds', 'Dairy & Other'])
    .default('Vegetables'),
  quantityKg: z.coerce.number().min(1).max(1e7).multipleOf(0.001),
  pricePerKg: z.coerce.number().min(1).max(1e6).multipleOf(0.01),
  deliveryFee: z.coerce.number().min(0).max(100000).multipleOf(0.01).optional(),
  deliveryDays: z.coerce.number().int().min(1).max(90).optional(),
  harvestDate: z
    .string()
    .refine((value) => Number.isFinite(Date.parse(value)), 'Invalid harvest date'),
  farmingType: z.enum(['Organic', 'Natural', 'Conventional', 'Hydroponic']).default('Conventional'),
  description: z.string().optional().default(''),
  village: z.string().optional().default(''),
  district: z.string().optional(),
  state: z.string().optional(),
  lng: z.coerce.number().min(-180).max(180).optional(),
  lat: z.coerce.number().min(-90).max(90).optional(),
});

const createOrderSchema = z.object({
  expectedDeliveryFee: z.number().min(0).nullable().default(null),
  expectedPrice: z.number().positive().finite(),
  listingId: z.string().regex(/^[a-f0-9]{24}$/i),
  quantityKg: z.number().min(1).max(1e7).multipleOf(0.001),
  deliveryAddress: z.object({
    street: z.string().min(2, 'Street address is required'),
    village: z.string().optional().default(''),
    district: z.string().min(1, 'District is required'),
    state: z.string().min(1, 'State is required'),
    pincode: z.string().min(4, 'Pincode is required'),
    contactPhone: z.string().min(10, 'Contact phone is required'),
  }),
  paymentMethod: z
    .enum(['Demo checkout', 'Razorpay', 'Cash on Delivery', 'Direct UPI Transfer', 'Bank Transfer'])
    .default('Direct UPI Transfer'),
});

const updateOrderStatusSchema = z.object({
  status: z.enum(['pending', 'confirmed', 'in_transit', 'delivered', 'cancelled']),
  note: z.string().max(500).optional().default(''),
  paymentStatus: z.enum(['pending', 'paid']).optional(),
});

function validate(schema) {
  return (req, res, next) => {
    try {
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        const errorMessages = parsed.error.issues.map((e) => `${e.path.join('.')}: ${e.message}`);
        return res.status(400).json({
          success: false,
          message: errorMessages.join(', '),
          errors: parsed.error.issues,
        });
      }
      req.body = parsed.data;
      next();
    } catch (err) {
      return res.status(400).json({
        success: false,
        message: 'Invalid request data',
      });
    }
  };
}

module.exports = {
  validate,
  registerSchema,
  profileSchema: registerSchema
    .pick({ username: true, name: true, location: true, farmerDetails: true })
    .partial()
    .strict(),
  loginSchema,
  createListingSchema,
  createOrderSchema,
  checkoutSchema: createOrderSchema.pick({ paymentMethod: true, deliveryAddress: true }).extend({
    cartRevision: z.number().int().nonnegative().optional(),
    items: z
      .array(createOrderSchema.omit({ paymentMethod: true, deliveryAddress: true }))
      .min(1)
      .max(50)
      .refine(
        (items) => new Set(items.map((item) => item.listingId.toLowerCase())).size === items.length,
        'Duplicate listing',
      ),
  }),
  reviewSchema: z.object({
    rating: z.number().int().min(1).max(5),
    comment: z.string().trim().min(1).max(500),
  }),
  updateOrderStatusSchema,
};
