package az.zoobazar.catalog;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.tuple;

import az.zoobazar.config.JpaAuditingConfig;
import az.zoobazar.vendor.Vendor;
import az.zoobazar.vendor.VendorRepository;
import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.jdbc.AutoConfigureTestDatabase;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.context.annotation.Import;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.test.context.ActiveProfiles;

@DataJpaTest
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
@ActiveProfiles("test")
@Import({JpaAuditingConfig.class})
class ProductSpecificationsTest {

    @Autowired
    private ProductRepository products;

    @Autowired
    private CategoryRepository categories;

    @Autowired
    private BrandRepository brands;

    @Autowired
    private VendorRepository vendors;

    private Vendor vendor;
    private Category dogs;
    private Category dogFood;
    private Category cats;
    private Brand royal;

    @BeforeEach
    void setUp() {
        vendor = new Vendor();
        vendor.setName("Shop");
        vendor.setSlug("shop");
        vendors.save(vendor);
        dogs = category("Dogs", "dogs", null);
        dogFood = category("Dog food", "dog-food", dogs);
        cats = category("Cats", "cats", null);
        royal = new Brand();
        royal.setName("Royal");
        royal.setSlug("royal");
        brands.save(royal);

        product("Royal Dog Kibble", "Crunchy food for dogs", dogFood, royal, PetType.DOG, ProductStatus.ACTIVE, "20.00", 5, true);
        product("Cat Salmon Pate", "Soft salmon pate", cats, null, PetType.CAT, ProductStatus.ACTIVE, "3.50", 0, true);
        product("Cat Tuna Pate", "Soft tuna, 100% real", cats, null, PetType.CAT, ProductStatus.ACTIVE, "4.50", 10, true);
        product("Dog Leash", "Strong leash", dogs, null, PetType.DOG, ProductStatus.ACTIVE, "12.00", 7, true);
        product("Hidden Draft", "Not public", dogs, null, PetType.DOG, ProductStatus.DRAFT, "1.00", 3, true);
        Product toy = new Product();
        toy.setVendor(vendor);
        toy.setCategory(category("Toys", "toys", null));
        toy.setName("Inactive Toy");
        toy.setSlug("inactive-toy");
        toy.setPetType(PetType.OTHER);
        toy.setStatus(ProductStatus.ACTIVE);
        toy.addVariant(variant("TOY-A", "6.00", 0, true));
        toy.addVariant(variant("TOY-B", "5.00", 9, false));
        products.save(toy);
    }

    private Category category(String name, String slug, Category parent) {
        Category category = new Category();
        category.setName(name);
        category.setSlug(slug);
        category.setParent(parent);
        return categories.save(category);
    }

    private void product(
            String name, String description, Category category, Brand brand, PetType petType, ProductStatus status,
            String price, int stock, boolean variantActive) {
        Product product = new Product();
        product.setVendor(vendor);
        product.setCategory(category);
        product.setBrand(brand);
        product.setName(name);
        product.setSlug(name.toLowerCase().replace(' ', '-'));
        product.setDescription(description);
        product.setPetType(petType);
        product.setStatus(status);
        product.addVariant(variant("SKU-" + product.getSlug(), price, stock, variantActive));
        products.save(product);
    }

    private ProductVariant variant(String sku, String price, int stock, boolean active) {
        ProductVariant variant = new ProductVariant();
        variant.setSku(sku);
        variant.setPrice(new BigDecimal(price));
        variant.setStock(stock);
        variant.setActive(active);
        return variant;
    }

    private ProductFilter filter(String query, Set<java.util.UUID> categoryIds, PetType petType, String min, String max, Boolean inStock) {
        return new ProductFilter(
                query,
                categoryIds,
                petType,
                null,
                null,
                min == null ? null : new BigDecimal(min),
                max == null ? null : new BigDecimal(max),
                inStock,
                ProductStatus.ACTIVE);
    }

    private List<String> names(ProductFilter filter, ProductSort sort) {
        Page<Product> page = products.findAll(
                ProductSpecifications.matching(filter), PageRequest.of(0, 50, sort.sort()));
        return page.getContent().stream().map(Product::getName).toList();
    }

    @Test
    void publicFilterHidesDrafts() {
        assertThat(names(filter(null, null, null, null, null, null), ProductSort.NAME))
                .containsExactly("Cat Salmon Pate", "Cat Tuna Pate", "Dog Leash", "Inactive Toy", "Royal Dog Kibble");
    }

    @Test
    void textSearchMatchesNameAndDescriptionAllTokens() {
        assertThat(names(filter("pate", null, null, null, null, null), ProductSort.NAME))
                .containsExactly("Cat Salmon Pate", "Cat Tuna Pate");
        assertThat(names(filter("SOFT tuna", null, null, null, null, null), ProductSort.NAME))
                .containsExactly("Cat Tuna Pate");
        assertThat(names(filter("crunchy", null, null, null, null, null), ProductSort.NAME))
                .containsExactly("Royal Dog Kibble");
    }

    @Test
    void likeWildcardsInQueryAreLiteral() {
        assertThat(names(filter("%", null, null, null, null, null), ProductSort.NAME)).containsExactly("Cat Tuna Pate");
        assertThat(names(filter("_", null, null, null, null, null), ProductSort.NAME)).isEmpty();
    }

    @Test
    void categoryFilterIncludesDescendants() {
        assertThat(names(filter(null, Set.of(dogs.getId(), dogFood.getId()), null, null, null, null), ProductSort.NAME))
                .containsExactly("Dog Leash", "Royal Dog Kibble");
        assertThat(names(filter(null, Set.of(dogFood.getId()), null, null, null, null), ProductSort.NAME))
                .containsExactly("Royal Dog Kibble");
    }

    @Test
    void petTypeAndPriceRangeFilter() {
        assertThat(names(filter(null, null, PetType.CAT, null, null, null), ProductSort.NAME))
                .containsExactly("Cat Salmon Pate", "Cat Tuna Pate");
        assertThat(names(filter(null, null, null, "4.00", "15.00", null), ProductSort.PRICE_ASC))
                .containsExactly("Cat Tuna Pate", "Inactive Toy", "Dog Leash");
    }

    @Test
    void inStockRequiresAnActiveVariantWithStock() {
        assertThat(names(filter(null, null, null, null, null, true), ProductSort.NAME))
                .containsExactly("Cat Tuna Pate", "Dog Leash", "Royal Dog Kibble");
    }

    @Test
    void brandFilterAndSortingAndPagination() {
        ProductFilter byBrand = new ProductFilter(null, null, null, royal.getId(), null, null, null, null, ProductStatus.ACTIVE);
        assertThat(names(byBrand, ProductSort.NAME)).containsExactly("Royal Dog Kibble");
        assertThat(names(filter(null, null, null, null, null, null), ProductSort.PRICE_DESC))
                .containsExactly("Royal Dog Kibble", "Dog Leash", "Inactive Toy", "Cat Tuna Pate", "Cat Salmon Pate");
        Page<Product> second = products.findAll(
                ProductSpecifications.matching(filter(null, null, null, null, null, null)),
                PageRequest.of(1, 3, ProductSort.NAME.sort()));
        assertThat(second.getTotalElements()).isEqualTo(5);
        assertThat(second.getTotalPages()).isEqualTo(2);
        assertThat(second.getContent()).hasSize(2);
    }

    @Test
    void sortParsingFallsBackToNewest() {
        assertThat(ProductSort.parse("price-asc")).isEqualTo(ProductSort.PRICE_ASC);
        assertThat(ProductSort.parse("nonsense")).isEqualTo(ProductSort.NEWEST);
        assertThat(ProductSort.parse(null)).isEqualTo(ProductSort.NEWEST);
    }

    @Test
    void countsProductsPerCategoryAndBrand() {
        products.flush();

        assertThat(products.countByCategory())
                .extracting(IdCount::getId, IdCount::getTotal)
                .contains(
                        tuple(cats.getId(), 2L),
                        tuple(dogs.getId(), 2L),
                        tuple(dogFood.getId(), 1L));
        assertThat(products.countByBrand())
                .extracting(IdCount::getId, IdCount::getTotal)
                .containsExactly(tuple(royal.getId(), 1L));
        assertThat(products.existsByBrandId(royal.getId())).isTrue();
    }

    @Test
    void categoryNamesAndBrandOrderSurviveARoundTrip() {
        dogs.setNameTranslations(Map.of("az", "Itlər", "ru", "Собаки"));
        royal.setSortOrder(3);
        categories.saveAndFlush(dogs);
        brands.saveAndFlush(royal);

        assertThat(categories.findById(dogs.getId()).orElseThrow().getNameTranslations()).containsEntry("ru", "Собаки");
        assertThat(brands.findAllByOrderBySortOrderAscNameAsc()).last().extracting(Brand::getSortOrder).isEqualTo(3);
    }
}
