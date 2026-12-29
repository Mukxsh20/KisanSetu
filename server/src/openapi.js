// Machine-readable overview. The request validators remain authoritative.
const paths = {};
const str = { type: 'string' },
  num = { type: 'number' },
  bool = { type: 'boolean' };
const obj = (properties, required = Object.keys(properties)) => ({
  type: 'object',
  properties,
  ...(required.length ? { required } : {}),
});
const list = (items) => ({ type: 'array', items });
const choice = (...values) => ({ ...str, enum: values });
const param = (name, where = 'query', schema = str) => ({
  name,
  in: where,
  schema,
  required: where !== 'query',
});
const methods = choice('Cash on Delivery', 'Direct UPI Transfer', 'Bank Transfer', 'Razorpay');
const address = obj({ street: str, district: str, state: str, pincode: str, contactPhone: str });
const line = obj({
  listingId: str,
  quantityKg: { ...num, minimum: 1 },
  expectedPrice: num,
  expectedDeliveryFee: { ...num, nullable: true },
});
const produce = obj(
  {
    crop: str,
    category: str,
    variety: str,
    quantityKg: num,
    pricePerKg: num,
    harvestDate: str,
    deliveryFee: num,
    deliveryDays: num,
    availableFrom: { ...str, format: 'date-time', nullable: true },
    lowStockKg: num,
  },
  ['crop', 'quantityKg', 'pricePerKg', 'harvestDate'],
);
function route(
  method,
  path,
  summary,
  { body, query = [], publicRead = false, checkout = false, webhook = false } = {},
) {
  const parameters = Array.from(path.matchAll(/\{([^}]+)\}/g), (match) => param(match[1], 'path'));
  parameters.push(...query.map((q) => param(q)));
  if (method !== 'get')
    parameters.push(
      webhook
        ? param('X-Razorpay-Signature', 'header')
        : param('X-Kisan-Request', 'header', choice('1')),
    );
  if (checkout)
    parameters.push(param('Idempotency-Key', 'header', { ...str, minLength: 16, maxLength: 100 }));
  paths[path] ??= {};
  paths[path][method] = {
    summary,
    parameters,
    tags: [path.split('/')[1]],
    security: publicRead || webhook ? [] : [{ session: [] }, { localSession: [] }],
    ...(body
      ? { requestBody: { required: true, content: { 'application/json': { schema: body } } } }
      : {}),
    responses: {
      '2XX': { description: 'Success' },
      400: { description: 'Invalid request' },
      401: { description: 'Sign in required' },
      403: { description: 'Role or request denied' },
      409: { description: 'Conflict. Refresh before retrying.' },
      '5XX': { description: 'Service unavailable' },
    },
  };
}
const open = { publicRead: true };
route('get', '/health', 'Process health', open);
route('get', '/ready', 'Database readiness', open);
route('post', '/auth/register', 'Register a buyer or farmer', {
  ...open,
  body: obj({
    username: str,
    name: str,
    phone: str,
    password: { ...str, minLength: 12 },
    role: choice('farmer', 'buyer'),
  }),
});
route('post', '/auth/login', 'Sign in using username or phone', {
  ...open,
  body: obj({ identifier: str, password: str }),
});
route('post', '/auth/logout', 'Revoke this session');
route('get', '/auth/me', 'Current profile');
route('put', '/auth/profile', 'Edit current profile', {
  body: obj({ username: str, name: str, location: obj({}, []) }, []),
});
route('get', '/listings', 'Browse available produce', {
  ...open,
  query: [
    'search',
    'crop',
    'category',
    'district',
    'farmer',
    'near',
    'maxDistanceKm',
    'onlyVerified',
    'sort',
    'page',
    'limit',
  ],
});
route('get', '/listings/{id}', 'Listing, reviews and benchmark', open);
route('get', '/listings/farmer/mine', 'Manage own inventory');
route('post', '/listings', 'Publish produce. Multipart photos also supported.', { body: produce });
route('post', '/listings/bulk', 'Publish up to 50 items atomically', {
  body: obj({ rows: list(produce) }),
});
route('put', '/listings/{id}', 'Edit inventory using current revision', {
  body: obj({ ...produce.properties, revision: num, paused: bool }, []),
});
route('delete', '/listings/{id}', 'Archive listing');
route('get', '/price-trends', 'District price history and freshness', {
  ...open,
  query: ['crop', 'district', 'state', 'months'],
});
route(
  'get',
  '/price-trends/board',
  'Latest city district rates (default Pune), or district prices for up to five comma-separated listing IDs',
  {
    ...open,
    query: ['ids', 'city'],
  },
);
route('get', '/price-trends/centres', 'Recent reporting mandis by district', open);
route('get', '/crops-districts/meta', 'Marketplace filters', open);
route('get', '/shopping', 'Buyer basket, wishlist and addresses');
route('put', '/shopping', 'Replace selected lists at current revision', {
  body: obj(
    {
      revision: num,
      cart: list(obj({ id: str, crop: str, price: num, qty: num })),
      saved: list(obj({ id: str, crop: str, price: num, qty: num })),
      addresses: list(obj({ ...address.properties, label: str })),
    },
    ['revision'],
  ),
});
route('post', '/shopping/quote', 'Refresh visible stock and prices', {
  ...open,
  body: obj({ ids: list(str) }),
});
route('post', '/orders', 'Reserve a single item', {
  checkout: true,
  body: obj({ ...line.properties, deliveryAddress: address, paymentMethod: methods }),
});
route('post', '/orders/checkout', 'Reserve all selected items in one transaction', {
  checkout: true,
  body: obj(
    { items: list(line), deliveryAddress: address, paymentMethod: methods, cartRevision: num },
    ['items', 'deliveryAddress', 'paymentMethod'],
  ),
});
route('get', '/orders/mine', 'Orders for the current role', { query: ['page', 'limit', 'status'] });
route('get', '/orders/farmer/earnings', 'Farmer sales totals');
route('get', '/orders/{id}', 'Order details');
route('post', '/orders/{id}/cancel', 'Cancel before dispatch');
route('patch', '/orders/{id}/status', 'Advance fulfillment or confirm offline receipt', {
  body: obj({ status: str, note: str, paymentStatus: str }, ['status']),
});
route('post', '/orders/{id}/review', 'Review a delivered order', {
  body: obj({ rating: num, comment: str }),
});
route('post', '/orders/{id}/refund', 'Request, approve, decline or acknowledge refund', {
  body: obj({ action: choice('request', 'approve', 'decline', 'received'), reason: str }, [
    'action',
  ]),
});
route('get', '/payments/config', 'Online payment availability', open);
route('post', '/payments/{id}/start', 'Create or resume buyer checkout');
route('post', '/payments/{id}/verify', 'Verify checkout response and captured amount', {
  body: obj({ razorpay_payment_id: str, razorpay_signature: str }),
});
route('post', '/payments/{id}/sync', 'Reconcile payment or refund with Razorpay');
route('post', '/payments/webhook', 'Signed provider events', {
  webhook: true,
  body: { type: 'object' },
});
route('get', '/desk/report', 'Seller or marketplace sales by inclusive order dates in IST', {
  query: ['from', 'to'],
});
route(
  'get',
  '/desk/queue/{kind}',
  'Admin search for farmers, buyers, listings, orders, disputes or audit',
  { query: ['page', 'state', 'q'] },
);
route('post', '/desk/orders/{id}/dispute', 'Open an order dispute', { body: obj({ reason: str }) });
route('patch', '/desk/{kind}/{id}', 'Record an administrative decision', {
  body: obj({
    action: choice(
      'verify',
      'revoke',
      'suspend',
      'restore',
      'clear',
      'hide',
      'publish',
      'resolve',
      'paid',
    ),
    reason: str,
  }),
});
route('get', '/admin/stats', 'Marketplace totals');
route('get', '/admin/farmers/pending', 'Pending verification');
route('patch', '/admin/farmers/{id}/verify', 'Record verification', {
  body: obj({ verified: bool, note: str }, ['verified']),
});
route('get', '/admin/flagged-listings', 'Price alerts');
route('patch', '/admin/listings/{id}/unflag', 'Clear price alert');
module.exports = {
  openapi: '3.0.3',
  info: { title: 'KisanSetu API', version: '1.0.0' },
  servers: [{ url: '/api' }],
  paths,
  components: {
    securitySchemes: {
      session: { type: 'apiKey', in: 'cookie', name: '__Host-kisan' },
      localSession: { type: 'apiKey', in: 'cookie', name: 'kisan' },
    },
  },
};
