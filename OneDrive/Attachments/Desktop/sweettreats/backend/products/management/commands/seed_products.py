from datetime import timedelta
from decimal import Decimal
from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand
from django.utils import timezone

from orders.models import (
    OCCASION_ANNIVERSARY,
    OCCASION_BIRTHDAY,
    OCCASION_NONE,
    PAYMENT_CARD,
    PAYMENT_COD,
    STATUS_DELIVERED,
    STATUS_PLACED,
    STATUS_SHIPPED,
    Order,
    OrderItem,
    recompute_order_status,
)
from products.models import Product

User = get_user_model()

# 54 curated bakery products:
# 15 Cakes (ids 9, 11, 18, 20, 42, 50 are Premium Cakes)
# 14 Pastries & Desserts (id 8 is Red Velvet Pastry)
# 13 Cookies & Biscuits
# 12 Breads & Buns
# 0 Sugar-Free Treats (by design)
SEED_PRODUCTS = [
    # Pastries & Desserts (1-8, 12-17) -> 14 items
    (1, 'Classic French Croissant', 'Golden Crust', '90 g', True, 'Pastries & Desserts', '129.00', 4.6, 184, 'In Stock', False, 'Flaky butter-laminated pastry baked crisp every morning.', '/images/pastry-croissant.jpg'),
    (2, 'Salted Caramel Eclair', 'Crumb & Co', '110 g', False, 'Pastries & Desserts', '165.00', 4.7, 219, 'In Stock', False, 'Choux pastry filled with vanilla bean custard and sea-salt caramel glaze.', '/images/pastry-eclair.jpg'),
    (3, 'Blueberry Cheesecake Slice', 'Velvet Oven', '150 g', True, 'Pastries & Desserts', '210.00', 4.8, 312, 'In Stock', False, 'Creamy baked cheesecake topped with slow-simmered wild blueberries.', '/images/pastry-cheesecake.jpg'),
    (4, 'Dark Chocolate Ganache Tart', 'Cocoa Crumbs', '130 g', True, 'Pastries & Desserts', '185.00', 4.7, 240, 'In Stock', False, 'Crisp cocoa shortcrust filled with silky 70% dark chocolate ganache.', '/images/pastry-tart.jpg'),
    (5, 'Mango Passionfruit Mousse', 'Sugar & Whisk', '140 g', True, 'Pastries & Desserts', '175.00', 4.5, 143, 'In Stock', False, 'Light Alphonso mango mousse layered over a tart passionfruit jelly.', '/images/pastry-cupcake.jpg'),
    (6, 'Tiramisu Mascarpone Cup', 'Velvet Oven', '160 g', False, 'Pastries & Desserts', '225.00', 4.9, 389, 'In Stock', False, 'Espresso-soaked sponge folded with whipped mascarpone and cocoa.', '/images/pastry-tiramisu.jpg'),
    (7, 'Strawberry Mille-Feuille', 'Golden Crust', '125 g', True, 'Pastries & Desserts', '195.00', 4.4, 98, 'In Stock', False, 'Caramelized puff pastry layers piped with Madagascar vanilla cream.', '/images/cake-strawberry.jpg'),
    (8, 'Red Velvet Pastry', 'Crumb & Co', '120 g', False, 'Pastries & Desserts', '149.00', 4.6, 267, 'In Stock', False, 'Tender cocoa-kissed red velvet sponge finished with tangy cream cheese frosting.', '/images/cake-red-velvet.jpg'),
    # Cakes (9, 10, 11)
    (9, 'Belgian Chocolate Truffle Cake', 'Cocoa Crumbs', '1 kg', False, 'Cakes', '1499.00', 4.8, 402, 'In Stock', True, 'Rich Belgian dark chocolate sponge layered with signature truffle ganache.', '/images/cake-truffle.jpg'),
    (10, 'Classic Pineapple Cream Cake', 'Sugar & Whisk', '500 g', True, 'Cakes', '599.00', 4.3, 176, 'In Stock', False, 'Moist vanilla sponge filled with roasted pineapple compote and whipped cream.', '/images/cake-strawberry.jpg'),
    (11, 'Hazelnut Praline Gateau', 'Cocoa Crumbs', '1 kg', True, 'Cakes', '1649.00', 4.9, 285, 'In Stock', True, 'Roasted Piedmont hazelnut praline mousse set over crispy feuilletine.', '/images/cake-hazelnut.jpg'),
    # Pastries & Desserts continued (12-17)
    (12, 'Lemon Curd Tartlet', 'Sugar & Whisk', '100 g', False, 'Pastries & Desserts', '135.00', 4.4, 121, 'In Stock', False, 'Zesty Meyer lemon curd baked in a sweet butter tart shell.', '/images/pastry-lemon-tart.jpg'),
    (13, 'Pistachio Rose Tres Leches', 'Crumb & Co', '180 g', True, 'Pastries & Desserts', '239.00', 4.8, 294, 'In Stock', False, 'Three-milk soaked sponge finished with crushed Iranian pistachios and rose petals.', '/images/pastry-cupcake.jpg'),
    (14, 'Biscoff Banoffee Jar', 'Velvet Oven', '175 g', True, 'Pastries & Desserts', '219.00', 4.7, 230, 'In Stock', False, 'Caramelized biscuit crumbs, fresh banana slices, and whipped toffee cream.', '/images/pastry-cheesecake.jpg'),
    (15, 'Cinnamon Apple Strudel', 'Golden Crust', '160 g', True, 'Pastries & Desserts', '159.00', 4.2, 88, 'In Stock', False, 'Warm spiced orchard apples wrapped in paper-thin golden pastry.', '/images/pastry-croissant.jpg'),
    (16, 'Espresso Walnut Brownie', 'Cocoa Crumbs', '110 g', True, 'Pastries & Desserts', '140.00', 4.7, 341, 'In Stock', False, 'Fudgy dark cocoa brownie studded with toasted walnuts and espresso.', '/images/pastry-brownie.jpg'),
    (17, 'Raspberry Almond Financier', 'Crumb & Co', '95 g', False, 'Pastries & Desserts', '155.00', 4.5, 114, 'Out of Stock', False, 'Brown-butter almond tea cake crowned with tangy red raspberries.', '/images/pastry-tart.jpg'),
    # Cakes continued (18-27)
    (18, 'Royal Opera Gold Leaf Cake', 'Velvet Oven', '1 kg', False, 'Cakes', '1899.00', 4.9, 198, 'In Stock', True, 'Almond Joconde sponge layered with coffee buttercream and dark chocolate glaze.', '/images/cake-hazelnut.jpg'),
    (19, 'Fresh Strawberry Cream Cake', 'Sugar & Whisk', '500 g', True, 'Cakes', '699.00', 4.6, 210, 'In Stock', False, 'Light sponge layered with Mahabaleshwar strawberries and Chantilly cream.', '/images/cake-strawberry.jpg'),
    (20, 'Madagascar Vanilla Berry Entremet', 'Crumb & Co', '1 kg', True, 'Cakes', '1599.00', 4.8, 164, 'In Stock', True, 'Mirror-glazed berry mousse cake with a creamy Madagascar vanilla core.', '/images/hero-cake.jpg'),
    (21, 'Black Forest Gateau', 'Cocoa Crumbs', '500 g', False, 'Cakes', '649.00', 4.5, 315, 'In Stock', False, 'Chocolate sponge, Kirsch-marinated cherries, and dark chocolate curls.', '/images/cake-blackforest.jpg'),
    (22, 'Butterscotch Crunch Cake', 'Sugar & Whisk', '500 g', True, 'Cakes', '579.00', 4.4, 228, 'In Stock', False, 'Caramel-drizzled sponge packed with house-made almond praline brittle.', '/images/cake-carrot.jpg'),
    (23, 'Mocha Almond Fudge Cake', 'Cocoa Crumbs', '1 kg', True, 'Cakes', '1199.00', 4.7, 193, 'In Stock', False, 'Bold roasted coffee sponge paired with velvety fudge and toasted almonds.', '/images/cake-truffle.jpg'),
    (24, 'Classic Red Velvet Celebration Cake', 'Velvet Oven', '1 kg', False, 'Cakes', '1249.00', 4.7, 276, 'In Stock', False, 'Velvety crimson sponge finished with whipped cream cheese frosting.', '/images/cake-red-velvet.jpg'),
    (25, 'Carrot Walnut Spice Cake', 'Golden Crust', '500 g', True, 'Cakes', '679.00', 4.3, 119, 'In Stock', False, 'Warm cinnamon-nutmeg carrot cake folded with toasted walnuts.', '/images/cake-carrot.jpg'),
    (26, 'Blueberry Velvet Cake', 'Crumb & Co', '500 g', True, 'Cakes', '749.00', 4.6, 152, 'In Stock', False, 'Soft vanilla sponge swirled with wild blueberry jam and cream frosting.', '/images/pastry-cheesecake.jpg'),
    (27, 'Swiss Milk Chocolate Cake', 'Cocoa Crumbs', '500 g', False, 'Cakes', '729.00', 4.5, 204, 'In Stock', False, 'Silky Swiss milk chocolate ganache over tender cocoa layers.', '/images/cake-blackforest.jpg'),
    # Cookies & Biscuits (28-40) -> 13 items
    (28, 'Sea Salt Chocolate Chunk Cookies', 'Cocoa Crumbs', '250 g', True, 'Cookies & Biscuits', '299.00', 4.8, 412, 'In Stock', False, 'Crisp-edged, gooey-centered cookies loaded with dark chocolate chunks.', '/images/cookies-chocochip.jpg'),
    (29, 'Danish Butter Swirl Biscuits', 'Golden Crust', '300 g', True, 'Cookies & Biscuits', '249.00', 4.5, 261, 'In Stock', False, 'Melt-in-mouth cultured butter biscuits baked to a delicate golden snap.', '/images/cookies-butter.jpg'),
    (30, 'Oatmeal Cranberry Chewy Cookies', 'Sugar & Whisk', '250 g', True, 'Cookies & Biscuits', '269.00', 4.4, 148, 'In Stock', False, 'Rolled oats, brown sugar, and tart dried cranberries in every bite.', '/images/cookies-chocochip.jpg'),
    (31, 'Almond Biscotti Jar', 'Crumb & Co', '220 g', False, 'Cookies & Biscuits', '319.00', 4.6, 173, 'In Stock', False, 'Twice-baked Italian almond biscotti made for dipping in hot coffee.', '/images/cookies-biscotti.jpg'),
    (32, 'Double Dark Cocoa Crinkles', 'Cocoa Crumbs', '200 g', True, 'Cookies & Biscuits', '279.00', 4.7, 224, 'In Stock', False, 'Brownie-like cocoa cookies dusted generously in icing sugar.', '/images/pastry-brownie.jpg'),
    (33, 'Jeera & Roasted Cumin Crisp', 'Golden Crust', '250 g', True, 'Cookies & Biscuits', '189.00', 4.3, 195, 'In Stock', False, 'Savory-sweet tea-time biscuits tempered with toasted cumin seeds.', '/images/cookies-butter.jpg'),
    (34, 'Matcha White Chocolate Cookies', 'Velvet Oven', '200 g', True, 'Cookies & Biscuits', '349.00', 4.6, 134, 'In Stock', False, 'Uji matcha dough studded with creamy caramelized white chocolate.', '/images/cookies-macaroon.jpg'),
    (35, 'Pistachio Shortbread Rounds', 'Crumb & Co', '240 g', True, 'Cookies & Biscuits', '329.00', 4.8, 209, 'In Stock', False, 'Crumbly all-butter shortbread packed with roasted green pistachios.', '/images/cookies-butter.jpg'),
    (36, 'Peanut Butter Choco Cookies', 'Sugar & Whisk', '250 g', True, 'Cookies & Biscuits', '259.00', 4.5, 167, 'In Stock', False, 'Creamy roasted peanut butter cookies pressed with dark cocoa chips.', '/images/cookies-chocochip.jpg'),
    (37, 'Ginger Molasses Snaps', 'Golden Crust', '220 g', True, 'Cookies & Biscuits', '219.00', 4.2, 92, 'In Stock', False, 'Crisp spiced ginger biscuits sweetened with dark cane molasses.', '/images/cookies-biscotti.jpg'),
    (38, 'Coconut Macaroon Bites', 'Sugar & Whisk', '200 g', False, 'Cookies & Biscuits', '289.00', 4.4, 118, 'In Stock', False, 'Toasted coconut mounds with crisp caramelized peaks and chewy centers.', '/images/cookies-macaroon.jpg'),
    (39, 'Hazelnut Filled Thumbprints', 'Velvet Oven', '240 g', True, 'Cookies & Biscuits', '339.00', 4.7, 187, 'In Stock', False, 'Shortbread cookies filled with velvety roasted hazelnut spread.', '/images/cookies-butter.jpg'),
    (40, 'Assorted Bakery Cookie Tin', 'Crumb & Co', '450 g', True, 'Cookies & Biscuits', '549.00', 4.9, 356, 'In Stock', False, 'Curated gift tin of butter swirls, choco chunk, and pistachio shortbread.', '/images/cookies-chocochip.jpg'),
    # Breads & Buns (41, 43-49, 51-54) & Premium Cakes at 42 and 50!
    (41, 'Country Sourdough Boule', 'Golden Crust', '600 g', True, 'Breads & Buns', '240.00', 4.8, 310, 'In Stock', False, '36-hour naturally fermented crusty sourdough with an open, tangy crumb.', '/images/bread-sourdough.jpg'),
    (42, 'Triple Valrhona Velvet Crown', 'Cocoa Crumbs', '1 kg', True, 'Cakes', '1799.00', 4.9, 245, 'In Stock', True, 'Three-tier Valrhona chocolate mousse and praline sponge for special evenings.', '/images/cake-truffle.jpg'),
    (43, 'Garlic & Herb Focaccia Slab', 'Golden Crust', '400 g', True, 'Breads & Buns', '220.00', 4.7, 258, 'In Stock', False, 'Olive-oil dimpled Italian flatbread baked with roasted garlic and rosemary.', '/images/bread-focaccia.jpg'),
    (44, 'French Brioche Loaf', 'Crumb & Co', '450 g', False, 'Breads & Buns', '260.00', 4.6, 179, 'In Stock', False, 'Feather-light, golden-crusted enriched loaf ideal for French toast.', '/images/bread-artisan.jpg'),
    (45, 'Multigrain Seeded Sandwich Loaf', 'Golden Crust', '500 g', True, 'Breads & Buns', '145.00', 4.5, 290, 'In Stock', False, 'Whole wheat loaf rolled in flax, pumpkin, sunflower, and sesame seeds.', '/images/bread-sourdough.jpg'),
    (46, 'Cinnamon Raisin Swirl Rolls', 'Sugar & Whisk', '320 g', True, 'Breads & Buns', '210.00', 4.7, 214, 'In Stock', False, 'Pillowy sweet rolls spiraled with Ceylon cinnamon and plump raisins.', '/images/bread-cinnamon.jpg'),
    (47, 'Soft Milk Burger Buns (Pack of 4)', 'Golden Crust', '300 g', True, 'Breads & Buns', '110.00', 4.4, 330, 'In Stock', False, 'Tender Hokkaido-style milk buns glazed golden for sliders and burgers.', '/images/bread-artisan.jpg'),
    (48, 'Jalapeno Cheddar Bagels (Pack of 2)', 'Crumb & Co', '240 g', True, 'Breads & Buns', '175.00', 4.6, 142, 'In Stock', False, 'Kettle-boiled chewy bagels baked with aged cheddar and pickled jalapenos.', '/images/bread-bagel.jpg'),
    (49, 'Whole Wheat Garlic Knots', 'Golden Crust', '250 g', True, 'Breads & Buns', '150.00', 4.3, 127, 'In Stock', False, 'Soft knotted rolls brushed with herb-infused garlic butter.', '/images/bread-focaccia.jpg'),
    (50, 'Salted Praline Mille-Crepe Cake', 'Velvet Oven', '1 kg', False, 'Cakes', '1699.00', 4.8, 178, 'In Stock', True, 'Twenty delicate handmade crepes layered with salted caramel pastry cream.', '/images/cake-strawberry.jpg'),
    (51, 'Classic French Baguette', 'Golden Crust', '280 g', True, 'Breads & Buns', '125.00', 4.6, 205, 'In Stock', False, 'Crisp crackling crust and airy crumb baked on a hot stone deck.', '/images/bread-baguette.jpg'),
    (52, 'Chocolate Babka Loaf', 'Velvet Oven', '480 g', True, 'Breads & Buns', '320.00', 4.9, 287, 'In Stock', False, 'Braided brioche dough ribboned with dark chocolate fudge and sugar syrup.', '/images/bread-babka.jpg'),
    (53, 'Korean Cream Cheese Garlic Bun', 'Sugar & Whisk', '220 g', True, 'Breads & Buns', '195.00', 4.8, 364, 'In Stock', False, 'Sweet brioche bun piped with whipped cream cheese and drenched in garlic butter.', '/images/bread-cinnamon.jpg'),
    (54, 'Olive & Sundried Tomato Ciabatta', 'Golden Crust', '350 g', True, 'Breads & Buns', '190.00', 4.5, 139, 'In Stock', False, 'Rustic high-hydration Italian bread studded with Kalamata olives.', '/images/bread-baguette.jpg'),
]


class Command(BaseCommand):
    help = 'Seed Priya (seller), Arjun (customer), 54 bakery products, and optional demo orders.'

    def add_arguments(self, parser):
        parser.add_argument(
            '--with-orders',
            action='store_true',
            help='Also create 6 sample orders spread over the last 7 days.',
        )

    def handle(self, *args, **options):
        priya, created_p = User.objects.get_or_create(
            username='Priya',
            defaults={'email': 'priya@sweettreats.local', 'user_type': 'seller'},
        )
        if created_p or not priya.has_usable_password():
            priya.set_password('secret123')
            priya.user_type = 'seller'
            priya.save()

        arjun, created_a = User.objects.get_or_create(
            username='Arjun',
            defaults={'email': 'arjun@sweettreats.local', 'user_type': 'customer'},
        )
        if created_a or not arjun.has_usable_password():
            arjun.set_password('secret123')
            arjun.user_type = 'customer'
            arjun.save()

        created_count = 0
        for (
            pid,
            title,
            brand,
            weight,
            is_eggless,
            category,
            price,
            rating,
            total_reviews,
            availability,
            is_premium,
            description,
            image_url,
        ) in SEED_PRODUCTS:
            _, created = Product.objects.update_or_create(
                id=pid,
                defaults={
                    'title': title,
                    'brand': brand,
                    'weight': weight,
                    'is_eggless': is_eggless,
                    'category': category,
                    'price': Decimal(price),
                    'image_url': image_url,
                    'rating': rating,
                    'total_reviews': total_reviews,
                    'availability': availability,
                    'is_premium': is_premium,
                    'description': description,
                    'seller': priya,
                },
            )
            if created:
                created_count += 1

        self.stdout.write(
            self.style.SUCCESS(
                f'Seeded users (Priya, Arjun) and 54 products ({created_count} newly created).'
            )
        )

        if options['with_orders']:
            self._seed_orders(arjun)

    def _seed_orders(self, arjun):
        if Order.objects.exists():
            self.stdout.write('Orders already exist; skipping --with-orders seed.')
            return

        now = timezone.now()
        # 6 orders spread across the last 7 days so the 7-day chart has rich bars
        sample_orders = [
            (6, PAYMENT_CARD, OCCASION_BIRTHDAY, STATUS_DELIVERED, [(9, 1), (28, 2)]),
            (5, PAYMENT_COD, OCCASION_NONE, STATUS_DELIVERED, [(8, 3), (41, 1)]),
            (4, PAYMENT_CARD, OCCASION_ANNIVERSARY, STATUS_DELIVERED, [(11, 1), (40, 1)]),
            (2, PAYMENT_COD, OCCASION_BIRTHDAY, STATUS_SHIPPED, [(24, 1), (16, 2)]),
            (1, PAYMENT_CARD, OCCASION_NONE, STATUS_SHIPPED, [(52, 2), (35, 1)]),
            (0, PAYMENT_COD, OCCASION_ANNIVERSARY, STATUS_PLACED, [(20, 1), (13, 2)]),
        ]

        for days_ago, payment_method, occasion, item_status, line_specs in sample_orders:
            created_at = now - timedelta(days=days_ago, hours=2)
            products_with_qty = [
                (Product.objects.get(pk=pid), qty) for pid, qty in line_specs
            ]
            total_price = sum(
                (prod.price * qty for prod, qty in products_with_qty),
                Decimal('0.00'),
            )
            order = Order.objects.create(
                user=arjun,
                payment_method=payment_method,
                occasion=occasion,
                is_paid=(payment_method == PAYMENT_CARD or item_status == STATUS_DELIVERED),
                status=item_status,
                total_price=total_price,
                full_name='Arjun Mehta',
                phone='9876543210',
                address='42 Jubilee Hills Road',
                city='Hyderabad',
                state='Telangana',
                pincode='500033',
                created_at=created_at,
            )
            order.order_number = f'ST-{order.id:04d}'
            order.save(update_fields=['order_number'])

            for prod, qty in products_with_qty:
                OrderItem.objects.create(
                    order=order,
                    product=prod,
                    seller=prod.seller,
                    product_title=prod.title,
                    product_brand=prod.brand,
                    product_weight=prod.weight,
                    product_image_url=prod.image_url,
                    price=prod.price,
                    quantity=qty,
                    status=item_status,
                )
            recompute_order_status(order)

        self.stdout.write(self.style.SUCCESS('Seeded 6 sample orders across the last 7 days.'))
