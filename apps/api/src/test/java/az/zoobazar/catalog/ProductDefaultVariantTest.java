package az.zoobazar.catalog;

import static org.assertj.core.api.Assertions.assertThat;

import java.math.BigDecimal;
import org.junit.jupiter.api.Test;

class ProductDefaultVariantTest {

    private static ProductVariant variant(String sku, String price, boolean active) {
        ProductVariant variant = new ProductVariant();
        variant.setSku(sku);
        variant.setPrice(new BigDecimal(price));
        variant.setActive(active);
        return variant;
    }

    @Test
    void picksTheCheapestActiveVariant() {
        Product product = new Product();
        product.addVariant(variant("LARGE", "12.00", true));
        product.addVariant(variant("OLD", "1.00", false));
        product.addVariant(variant("SMALL", "5.50", true));

        assertThat(product.defaultVariant()).map(ProductVariant::getSku).contains("SMALL");
        assertThat(product.getMinPrice()).isEqualByComparingTo("5.50");
    }

    @Test
    void hasNoDefaultWithoutAnActiveVariant() {
        Product product = new Product();
        product.addVariant(variant("OLD", "1.00", false));

        assertThat(product.defaultVariant()).isEmpty();
    }
}
