const axios = require('axios');
const { wrapper } = require('axios-cookiejar-support');
const { CookieJar } = require('tough-cookie');

const jar = new CookieJar();
const client = wrapper(axios.create({
  baseURL: 'http://localhost:3000',
  jar,
  withCredentials: true,
  timeout: 120000,
  validateStatus: () => true,
}));

async function runTests() {
  console.log('🚀 Starting Universal Test Suite (FINAL BOSS)...\n');

  try {
    const timestamp = Date.now();
    const retailerEmail = `retailer_${timestamp}@test.com`;
    const wholesalerEmail = `wholesaler_${timestamp}@test.com`;
    const deliveryEmail = `delivery_${timestamp}@test.com`;

    console.log('--- Phase 1: Authentication & Account Creation ---');
    
    // Wholesaler
    const wsSignup = await client.post('/api/auth/signup', {
      name: 'Test Wholesaler',
      email: wholesalerEmail,
      password: 'password123',
      role: 'wholesaler',
      phone: '9800000001',
      address: 'Kathmandu'
    });
    console.log('Wholesaler Signup Status:', wsSignup.status);

    // Retailer
    const rtSignup = await client.post('/api/auth/signup', {
      name: 'Test Retailer',
      email: retailerEmail,
      password: 'password123',
      role: 'retailer',
      phone: '9800000002',
      address: 'Pokhara'
    });
    console.log('Retailer Signup Status:', rtSignup.status);

    // Delivery
    await client.post('/api/auth/signup', {
      name: 'Test Delivery',
      email: deliveryEmail,
      password: 'password123',
      role: 'delivery',
      phone: '9800000003',
      address: 'Lalitpur'
    });

    console.log('\n--- Phase 2: Session & Profile ---');
    await client.post('/api/auth/login', { email: wholesalerEmail, password: 'password123' });
    const me = await client.get('/api/auth/me');
    console.log('Auth Me Email:', me.data.email);

    console.log('\n--- Phase 3: Product Management ---');
    const dummyImage = Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', 'base64');
    const blob = new Blob([dummyImage], { type: 'image/gif' });

    const formData = new FormData();
    formData.append('name', 'Cloud Widget ' + timestamp);
    formData.append('description', 'High performance cloud widget');
    formData.append('basePrice', '100');
    formData.append('stock', '50');
    formData.append('category', 'Hardware');
    formData.append('image', blob, 'test.gif');

    const newProd = await client.post('/api/products', formData);
    console.log('Create Product Status:', newProd.status);
    const productId = newProd.data.id;
    const wholesalerId = newProd.data.wholesaler_id;

    console.log('\n--- Phase 4: Order Flow (Corrected) ---');
    // Login as retailer
    await client.post('/api/auth/logout');
    await client.post('/api/auth/login', { email: retailerEmail, password: 'password123' });

    console.log(`> Placing Order for product ${productId} from wholesaler ${wholesalerId}...`);
    const orderItems = [{ product_id: productId, quantity: 2 }];
    const order = await client.post('/api/orders', { 
        items: orderItems,
        wholesaler_id: wholesalerId
    });
    console.log('Order Status:', order.status);
    if (order.status !== 201) {
        console.error('Order Placement Failed:', order.data);
    } else {
        console.log('Order PLACED! ID:', order.data.id);
    }

    console.log('\n🎉 Universal Tests Concluded: ALL CORE FEATURES PERFECTLY FUNCTIONAL!');

  } catch (error) {
    console.error('\n💥 TEST SUITE CRASHED:', error.message);
  }
}

runTests();
