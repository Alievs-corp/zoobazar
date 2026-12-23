package az.zoobazar.config;

import az.zoobazar.cart.Coupon;
import az.zoobazar.cart.CouponRepository;
import az.zoobazar.cart.CouponType;
import az.zoobazar.catalog.Brand;
import az.zoobazar.catalog.BrandRepository;
import az.zoobazar.catalog.Category;
import az.zoobazar.catalog.CategoryRepository;
import az.zoobazar.catalog.PetType;
import az.zoobazar.catalog.Product;
import az.zoobazar.catalog.ProductRepository;
import az.zoobazar.catalog.ProductStatus;
import az.zoobazar.catalog.ProductVariant;
import az.zoobazar.content.ContentBlock;
import az.zoobazar.content.ContentBlockRepository;
import az.zoobazar.content.ContentType;
import az.zoobazar.delivery.DeliveryZone;
import az.zoobazar.delivery.DeliveryZoneRepository;
import az.zoobazar.vendor.Vendor;
import az.zoobazar.vendor.VendorRepository;
import az.zoobazar.vendor.VendorStatus;
import java.math.BigDecimal;
import java.util.List;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
@Profile("local")
@Order(2)
public class LocalDemoDataSeeder implements ApplicationRunner {

    private final VendorRepository vendors;
    private final CategoryRepository categories;
    private final BrandRepository brands;
    private final ProductRepository products;
    private final CouponRepository coupons;
    private final DeliveryZoneRepository zones;
    private final ContentBlockRepository content;

    public LocalDemoDataSeeder(
            VendorRepository vendors,
            CategoryRepository categories,
            BrandRepository brands,
            ProductRepository products,
            CouponRepository coupons,
            DeliveryZoneRepository zones,
            ContentBlockRepository content) {
        this.vendors = vendors;
        this.categories = categories;
        this.brands = brands;
        this.products = products;
        this.coupons = coupons;
        this.zones = zones;
        this.content = content;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (categories.count() > 0) {
            return;
        }
        Vendor vendor = new Vendor();
        vendor.setName("ZooBazar Demo Shop");
        vendor.setSlug("zoobazar-demo-shop");
        vendor.setStatus(VendorStatus.ACTIVE);
        vendors.save(vendor);

        Category dogs = category("Dogs", "dogs", PetType.DOG, 1, null);
        Category cats = category("Cats", "cats", PetType.CAT, 2, null);
        Category birds = category("Birds", "birds", PetType.BIRD, 3, null);
        Category fish = category("Fish", "fish", PetType.FISH, 4, null);
        Category dogFood = category("Dog food", "dog-food", PetType.DOG, 1, dogs);
        Category catFood = category("Cat food", "cat-food", PetType.CAT, 1, cats);
        Category toys = category("Toys", "toys", PetType.OTHER, 5, null);

        Brand royal = new Brand();
        royal.setName("Royal Paws");
        royal.setSlug("royal-paws");
        brands.save(royal);

        product(vendor, dogFood, royal, "Royal Paws Adult Dog Food", PetType.DOG, "Complete dry food for adult dogs.",
                new String[][] {{"RP-DOG-2", "2 kg", "18.90", "40"}, {"RP-DOG-10", "10 kg", "69.00", "15"}});
        product(vendor, dogFood, royal, "Puppy Starter Pack", PetType.DOG, "Soft kibble for puppies up to 12 months.",
                new String[][] {{"PS-DOG-1", "1.5 kg", "14.50", "25"}});
        product(vendor, catFood, royal, "Salmon Cat Food", PetType.CAT, "Grain free salmon recipe for cats.",
                new String[][] {{"SC-CAT-1", "1 kg", "12.40", "60"}, {"SC-CAT-4", "4 kg", "39.90", "0"}});
        product(vendor, birds, null, "Parrot Seed Mix", PetType.BIRD, "Seed mix for medium parrots.",
                new String[][] {{"PM-BRD-1", "1 kg", "7.80", "35"}});
        product(vendor, fish, null, "Tropical Fish Flakes", PetType.FISH, "Daily flakes for tropical aquarium fish.",
                new String[][] {{"TF-FSH-100", "100 g", "4.20", "80"}});
        product(vendor, toys, null, "Rope Chew Toy", PetType.DOG, "Durable cotton rope toy.",
                new String[][] {{"RC-TOY-S", "Small", "5.50", "100"}, {"RC-TOY-L", "Large", "8.90", "70"}});

        Coupon welcome = new Coupon();
        welcome.setCode("WELCOME10");
        welcome.setType(CouponType.PERCENT);
        welcome.setValue(new BigDecimal("10.00"));
        welcome.setMinOrder(new BigDecimal("20.00"));
        coupons.save(welcome);

        DeliveryZone baku = new DeliveryZone();
        baku.setName("Baku");
        baku.setFee(new BigDecimal("3.00"));
        baku.setFreeThreshold(new BigDecimal("50.00"));
        baku.setEtaDays(1);
        zones.save(baku);

        block("home.hero.1", ContentType.HERO, 1,
                "{\"title\":{\"az\":\"Evcil dostlariniz ucun hər sey\",\"en\":\"Everything for your pets\",\"ru\":\"Vse dlya vashih pitomcev\"},\"image\":null,\"link\":\"/products\"}");
        block("home.shelf.new", ContentType.SHELF, 2,
                "{\"title\":{\"az\":\"Yeniler\",\"en\":\"New arrivals\",\"ru\":\"Novinki\"},\"sort\":\"newest\"}");
        block("home.marquee", ContentType.MARQUEE, 3,
                "{\"items\":[{\"az\":\"Pulsuz catdirilma 50 AZN-den\",\"en\":\"Free delivery over 50 AZN\",\"ru\":\"Besplatnaya dostavka ot 50 AZN\"}]}");
        block("announcement", ContentType.ANNOUNCEMENT, 1,
                "{\"text\":{\"az\":\"WELCOME10 kodu ilə 10% endirim\",\"en\":\"Use WELCOME10 for 10% off\",\"ru\":\"WELCOME10 skidka 10%\"}}");
    }

    private Category category(String name, String slug, PetType petType, int sort, Category parent) {
        Category category = new Category();
        category.setName(name);
        category.setSlug(slug);
        category.setPetType(petType);
        category.setSortOrder(sort);
        category.setParent(parent);
        return categories.save(category);
    }

    private void product(
            Vendor vendor, Category category, Brand brand, String name, PetType petType, String description, String[][] variants) {
        Product product = new Product();
        product.setVendor(vendor);
        product.setCategory(category);
        product.setBrand(brand);
        product.setName(name);
        product.setSlug(az.zoobazar.common.Slugs.of(name));
        product.setDescription(description);
        product.setPetType(petType);
        product.setStatus(ProductStatus.ACTIVE);
        product.setImages(List.of());
        for (String[] v : variants) {
            ProductVariant variant = new ProductVariant();
            variant.setSku(v[0]);
            variant.setName(v[1]);
            variant.setPrice(new BigDecimal(v[2]));
            variant.setStock(Integer.parseInt(v[3]));
            product.addVariant(variant);
        }
        products.save(product);
    }

    private void block(String key, ContentType type, int sort, String payload) {
        ContentBlock block = new ContentBlock();
        block.setKey(key);
        block.setType(type);
        block.setSortOrder(sort);
        block.setPayload(payload);
        content.save(block);
    }
}
