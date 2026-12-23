package az.zoobazar.catalog;

import az.zoobazar.catalog.CatalogDtos.CategoryResponse;
import az.zoobazar.catalog.CatalogDtos.ProductDetail;
import az.zoobazar.catalog.CatalogDtos.ProductSummary;
import az.zoobazar.common.ApiResponse;
import az.zoobazar.common.PageResponse;
import java.math.BigDecimal;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class CatalogController {

    private final CatalogService catalog;

    public CatalogController(CatalogService catalog) {
        this.catalog = catalog;
    }

    @GetMapping("/categories")
    public ApiResponse<List<CategoryResponse>> categories() {
        return ApiResponse.ok(catalog.categoryTree());
    }

    @GetMapping("/products")
    public ApiResponse<PageResponse<ProductSummary>> products(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) PetType petType,
            @RequestParam(required = false) String brand,
            @RequestParam(required = false) BigDecimal minPrice,
            @RequestParam(required = false) BigDecimal maxPrice,
            @RequestParam(required = false) Boolean inStock,
            @RequestParam(required = false) String sort,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ApiResponse.ok(catalog.search(new CatalogService.ProductSearch(
                q, category, petType, brand, minPrice, maxPrice, inStock, sort, page, size)));
    }

    @GetMapping("/products/{slug}")
    public ApiResponse<ProductDetail> product(@PathVariable String slug) {
        return ApiResponse.ok(catalog.detail(slug));
    }
}
