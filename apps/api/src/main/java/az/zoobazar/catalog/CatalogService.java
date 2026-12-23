package az.zoobazar.catalog;

import az.zoobazar.catalog.CatalogDtos.CategoryResponse;
import az.zoobazar.catalog.CatalogDtos.ProductDetail;
import az.zoobazar.catalog.CatalogDtos.ProductSummary;
import az.zoobazar.common.ApiException;
import az.zoobazar.common.PageResponse;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CatalogService {

    public static final int MAX_PAGE_SIZE = 100;

    private final CategoryRepository categories;
    private final BrandRepository brands;
    private final ProductRepository products;

    public CatalogService(CategoryRepository categories, BrandRepository brands, ProductRepository products) {
        this.categories = categories;
        this.brands = brands;
        this.products = products;
    }

    @Transactional(readOnly = true)
    public List<CategoryResponse> categoryTree() {
        return buildTree(categories.findByActiveTrueOrderBySortOrderAscNameAsc());
    }

    static List<CategoryResponse> buildTree(List<Category> all) {
        Map<UUID, List<Category>> byParent = new LinkedHashMap<>();
        List<Category> roots = new ArrayList<>();
        for (Category c : all) {
            if (c.getParent() == null) {
                roots.add(c);
            } else {
                byParent.computeIfAbsent(c.getParent().getId(), k -> new ArrayList<>()).add(c);
            }
        }
        return roots.stream().map(r -> node(r, byParent)).toList();
    }

    private static CategoryResponse node(Category category, Map<UUID, List<Category>> byParent) {
        CategoryResponse flat = CategoryResponse.flat(category);
        List<CategoryResponse> children = byParent.getOrDefault(category.getId(), List.of()).stream()
                .map(c -> node(c, byParent))
                .toList();
        return new CategoryResponse(
                flat.id(),
                flat.parentId(),
                flat.name(),
                flat.slug(),
                flat.imageUrl(),
                flat.petType(),
                flat.sortOrder(),
                flat.active(),
                children);
    }

    @Transactional(readOnly = true)
    public Set<UUID> categoryAndDescendantIds(UUID rootId) {
        List<Category> all = categories.findAll();
        Set<UUID> ids = new HashSet<>();
        ids.add(rootId);
        boolean grew = true;
        while (grew) {
            grew = false;
            for (Category c : all) {
                if (c.getParent() != null && ids.contains(c.getParent().getId()) && ids.add(c.getId())) {
                    grew = true;
                }
            }
        }
        return ids;
    }

    @Transactional(readOnly = true)
    public PageResponse<ProductSummary> search(ProductSearch search) {
        UUID brandId = null;
        if (search.brandSlug() != null && !search.brandSlug().isBlank()) {
            brandId = brands.findBySlug(search.brandSlug())
                    .map(Brand::getId)
                    .orElse(null);
            if (brandId == null) {
                return new PageResponse<>(List.of(), search.page(), clampSize(search.size()), 0, 0);
            }
        }
        Set<UUID> categoryIds = null;
        if (search.categorySlug() != null && !search.categorySlug().isBlank()) {
            Category category = categories.findBySlug(search.categorySlug()).orElse(null);
            if (category == null) {
                return new PageResponse<>(List.of(), search.page(), clampSize(search.size()), 0, 0);
            }
            categoryIds = categoryAndDescendantIds(category.getId());
        }
        ProductFilter filter = new ProductFilter(
                search.query(),
                categoryIds,
                search.petType(),
                brandId,
                null,
                search.minPrice(),
                search.maxPrice(),
                search.inStock(),
                ProductStatus.ACTIVE);
        PageRequest pageable = PageRequest.of(
                Math.max(search.page(), 0), clampSize(search.size()), ProductSort.parse(search.sort()).sort());
        return PageResponse.of(products.findAll(ProductSpecifications.matching(filter), pageable), ProductSummary::from);
    }

    @Transactional(readOnly = true)
    public ProductDetail detail(String slug) {
        Product product = products.findBySlugAndStatus(slug, ProductStatus.ACTIVE)
                .orElseThrow(() -> ApiException.notFound("Product not found"));
        return ProductDetail.from(product, true);
    }

    public static int clampSize(int size) {
        if (size <= 0) {
            return 20;
        }
        return Math.min(size, MAX_PAGE_SIZE);
    }

    public record ProductSearch(
            String query,
            String categorySlug,
            PetType petType,
            String brandSlug,
            BigDecimal minPrice,
            BigDecimal maxPrice,
            Boolean inStock,
            String sort,
            int page,
            int size) {
    }
}
