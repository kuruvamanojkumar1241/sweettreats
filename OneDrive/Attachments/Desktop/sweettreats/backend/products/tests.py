from django.contrib.auth import get_user_model
from django.core.management import call_command
from rest_framework import status
from rest_framework.test import APITestCase

from orders.models import Order
from products.models import Product

User = get_user_model()


class SweetTreatsAPITestCase(APITestCase):
    @classmethod
    def setUpTestData(cls):
        call_command('seed_products', '--with-orders')

    def _login(self, username, password='secret123'):
        res = self.client.post(
            '/api/users/login/',
            {'username': username, 'password': password},
            format='json',
        )
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        return res.data['access'], res.data['refresh']

    def _auth(self, token):
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {token}')

    def test_check_1_and_2_product_visibility_and_pagination(self):
        # Visitor (not logged in) cannot access premium strip -> 401
        prem_anon = self.client.get('/api/products/?is_premium=true&page_size=6')
        self.assertEqual(prem_anon.status_code, status.HTTP_401_UNAUTHORIZED)

        # Visitor cannot open premium cake detail -> 401
        prem_detail = self.client.get('/api/products/9/')
        self.assertEqual(prem_detail.status_code, status.HTTP_401_UNAUTHORIZED)

        # Visitor sees 48 non-premium products
        anon_list = self.client.get('/api/products/')
        self.assertEqual(anon_list.status_code, status.HTTP_200_OK)
        self.assertEqual(anon_list.data['count'], 48)
        self.assertEqual(len(anon_list.data['results']), 5)
        self.assertIn('imageUrl', anon_list.data['results'][0])

        # Broken token -> 401
        self._auth('broken.token.value')
        bad_token = self.client.get('/api/products/?is_premium=true&page_size=6')
        self.assertEqual(bad_token.status_code, status.HTTP_401_UNAUTHORIZED)

        # Logged-in shopper sees 54 products across 11 pages and 6 premium cakes
        access, _ = self._login('Arjun')
        self._auth(access)
        shopper_list = self.client.get('/api/products/')
        self.assertEqual(shopper_list.status_code, status.HTTP_200_OK)
        self.assertEqual(shopper_list.data['count'], 54)
        self.assertEqual(shopper_list.data['total_pages'], 11)

        prem_auth = self.client.get('/api/products/?is_premium=true&page_size=6')
        self.assertEqual(prem_auth.status_code, status.HTTP_200_OK)
        self.assertEqual(prem_auth.data['count'], 6)
        self.assertEqual(
            {p['id'] for p in prem_auth.data['results']},
            {9, 11, 18, 20, 42, 50},
        )

    def test_check_3_register_login_logout_and_errors(self):
        # Register returns 201 and no tokens
        reg = self.client.post(
            '/api/users/register/',
            {'username': 'meera', 'email': 'm@test.com', 'password': 'password123', 'user_type': 'customer'},
            format='json',
        )
        self.assertEqual(reg.status_code, status.HTTP_201_CREATED)
        self.assertEqual(reg.data, {'message': 'Account created!'})
        self.assertNotIn('access', reg.data)

        # Duplicate username returns field-shaped error
        dup = self.client.post(
            '/api/users/register/',
            {'username': 'Priya', 'password': 'password123'},
            format='json',
        )
        self.assertEqual(dup.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('username', dup.data)

        # Bad login returns detail-shaped error
        bad = self.client.post(
            '/api/users/login/',
            {'username': 'Priya', 'password': 'wrong'},
            format='json',
        )
        self.assertEqual(bad.status_code, status.HTTP_401_UNAUTHORIZED)
        self.assertIn('detail', bad.data)

        # Login + Logout returns 205 and blacklists refresh token
        access, refresh = self._login('Priya')
        self._auth(access)
        out = self.client.post('/api/users/logout/', {'refresh': refresh}, format='json')
        self.assertEqual(out.status_code, status.HTTP_205_RESET_CONTENT)

        # Second logout with same refresh token fails
        out2 = self.client.post('/api/users/logout/', {'refresh': refresh}, format='json')
        self.assertEqual(out2.status_code, status.HTTP_400_BAD_REQUEST)

    def test_check_4_and_5_filters_sorting_search_and_ignored_params(self):
        access, _ = self._login('Arjun')
        self._auth(access)

        cakes = self.client.get('/api/products/?category=Cakes')
        self.assertEqual(cakes.data['count'], 15)

        sugar_free = self.client.get('/api/products/?category=Sugar-Free%20Treats')
        self.assertEqual(sugar_free.status_code, status.HTTP_200_OK)
        self.assertEqual(sugar_free.data['count'], 0)

        sorted_desc = self.client.get('/api/products/?ordering=-price&page_size=10')
        prices = [float(p['price']) for p in sorted_desc.data['results']]
        self.assertEqual(prices, sorted(prices, reverse=True))

        searched = self.client.get('/api/products/?search=Red%20Velvet')
        self.assertGreaterEqual(searched.data['count'], 2)

        # is_eggless=true and nonsense=xyz are quietly ignored and return all 54
        eggless_q = self.client.get('/api/products/?is_eggless=true')
        self.assertEqual(eggless_q.data['count'], 54)
        nonsense_q = self.client.get('/api/products/?nonsense=xyz')
        self.assertEqual(nonsense_q.data['count'], 54)

    def test_check_6_cart_persistence_and_user_isolation(self):
        arjun_access, _ = self._login('Arjun')
        self._auth(arjun_access)

        add = self.client.post('/api/cart/add/', {'product': 8, 'quantity': 2}, format='json')
        self.assertEqual(add.status_code, status.HTTP_201_CREATED)
        self.assertEqual(add.data['total_items'], 2)
        item_id = add.data['items'][0]['id']

        patch = self.client.patch(f'/api/cart/items/{item_id}/', {'quantity': 3}, format='json')
        self.assertEqual(patch.status_code, status.HTTP_200_OK)
        self.assertEqual(patch.data['total_items'], 3)
        self.assertEqual(patch.data['total_price'], '447.00')

        # Priya has her own empty cart
        priya_access, _ = self._login('Priya')
        self._auth(priya_access)
        priya_cart = self.client.get('/api/cart/')
        self.assertEqual(priya_cart.data['total_items'], 0)

        # Arjun removes item -> 204
        self._auth(arjun_access)
        delete = self.client.delete(f'/api/cart/items/{item_id}/')
        self.assertEqual(delete.status_code, status.HTTP_204_NO_CONTENT)

    def test_check_7_seller_permissions_and_image_url_rename(self):
        arjun_access, _ = self._login('Arjun')
        self._auth(arjun_access)

        # Arjun cannot edit Priya's product -> 403
        edit_forbidden = self.client.patch('/api/products/1/', {'price': '99.00'}, format='json')
        self.assertEqual(edit_forbidden.status_code, status.HTTP_403_FORBIDDEN)

        # Arjun cannot access seller endpoints -> 403
        seller_forbidden = self.client.get('/api/seller/products/')
        self.assertEqual(seller_forbidden.status_code, status.HTTP_403_FORBIDDEN)

        # Priya sees seller product list with image_url (snake_case)
        priya_access, _ = self._login('Priya')
        self._auth(priya_access)
        seller_prods = self.client.get('/api/seller/products/')
        self.assertEqual(seller_prods.status_code, status.HTTP_200_OK)
        self.assertIn('image_url', seller_prods.data['results'][0])
        self.assertNotIn('imageUrl', seller_prods.data['results'][0])

    def test_check_8_9_10_checkout_fulfillment_and_dashboard(self):
        arjun_access, _ = self._login('Arjun')
        self._auth(arjun_access)

        # Empty cart checkout -> 400
        empty_co = self.client.post(
            '/api/orders/checkout/',
            {
                'payment_method': 'COD',
                'occasion': 'BIRTHDAY',
                'address': {
                    'full_name': 'Arjun',
                    'phone': '9999999999',
                    'address': '1 Baker St',
                    'city': 'Hyderabad',
                    'state': 'Telangana',
                    'pincode': '500001',
                },
            },
            format='json',
        )
        self.assertEqual(empty_co.status_code, status.HTTP_400_BAD_REQUEST)

        # Add product & checkout COD with BIRTHDAY
        self.client.post('/api/cart/add/', {'product': 8, 'quantity': 2}, format='json')
        co = self.client.post(
            '/api/orders/checkout/',
            {
                'payment_method': 'COD',
                'occasion': 'BIRTHDAY',
                'address': {
                    'full_name': 'Arjun',
                    'phone': '9999999999',
                    'address': '1 Baker St',
                    'city': 'Hyderabad',
                    'state': 'Telangana',
                    'pincode': '500001',
                },
            },
            format='json',
        )
        self.assertEqual(co.status_code, status.HTTP_201_CREATED)
        self.assertEqual(co.data['occasion'], 'BIRTHDAY')
        self.assertFalse(co.data['is_paid'])
        order_id = co.data['id']
        item_id = co.data['items'][0]['id']

        # Cart is now empty
        self.assertEqual(self.client.get('/api/cart/').data['total_items'], 0)

        # Priya cannot view Arjun's customer order -> 404
        priya_access, _ = self._login('Priya')
        self._auth(priya_access)
        self.assertEqual(self.client.get(f'/api/orders/{order_id}/').status_code, status.HTTP_404_NOT_FOUND)

        # Priya advances item: placed -> shipped -> delivered
        r1 = self.client.patch(f'/api/seller/orders/{item_id}/', {'status': 'shipped'}, format='json')
        self.assertEqual(r1.status_code, status.HTTP_200_OK)
        r2 = self.client.patch(f'/api/seller/orders/{item_id}/', {'status': 'delivered'}, format='json')
        self.assertEqual(r2.status_code, status.HTTP_200_OK)

        # Order automatically becomes delivered and COD is_paid=True
        order = Order.objects.get(pk=order_id)
        self.assertEqual(order.status, 'delivered')
        self.assertTrue(order.is_paid)

        # Dashboard returns 7 bars and valid metrics
        dash = self.client.get('/api/seller/dashboard/')
        self.assertEqual(dash.status_code, status.HTTP_200_OK)
        self.assertEqual(len(dash.data['daily_sales']), 7)
        self.assertEqual(dash.data['total_products'], 54)
