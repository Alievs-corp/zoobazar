package az.zoobazar.catalog.admin;

import az.zoobazar.audit.AuditService;
import az.zoobazar.catalog.CatalogDtos.CategoryResponse;
import az.zoobazar.catalog.Category;
import az.zoobazar.catalog.CategoryRepository;
import az.zoobazar.catalog.ProductRepository;
import az.zoobazar.common.ApiException;
import az.zoobazar.common.Slugs;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AdminCategoryService {

    private final CategoryRepository categories;
    private final ProductRepository products;
    private final AuditService audit;

    public AdminCategoryService(CategoryRepository categories, ProductRepository products, AuditService audit) {
        this.categories = categories;
        this.products = products;
        this.audit = audit;
    }

    @Transactional(readOnly = true)
    public List<CategoryResponse> list() {
        return categories.findAllByOrderBySortOrderAscNameAsc().stream()
                .map(CategoryResponse::flat)
                .toList();
    }

    @Transactional(readOnly = true)
    public CategoryResponse get(UUID id) {
        return CategoryResponse.flat(find(id));
    }

    @Transactional
    public CategoryResponse create(AdminCategoryRequest request) {
        Category category = new Category();
        apply(category, request);
        category.setSlug(Slugs.unique(
                request.slug() == null || request.slug().isBlank() ? request.name() : request.slug(),
                categories::existsBySlug));
        Category saved = categories.save(category);
        CategoryResponse after = CategoryResponse.flat(saved);
        audit.record("CATEGORY_CREATE", "Category", saved.getId(), null, after);
        return after;
    }

    @Transactional
    public CategoryResponse update(UUID id, AdminCategoryRequest request) {
        Category category = find(id);
        CategoryResponse before = CategoryResponse.flat(category);
        apply(category, request);
        if (request.slug() != null && !request.slug().isBlank() && !request.slug().equals(category.getSlug())) {
            String slug = Slugs.of(request.slug());
            categories.findBySlug(slug).filter(other -> !other.getId().equals(id)).ifPresent(other -> {
                throw ApiException.conflict("Slug already in use");
            });
            category.setSlug(slug);
        }
        categories.flush();
        CategoryResponse after = CategoryResponse.flat(category);
        audit.record("CATEGORY_UPDATE", "Category", id, before, after);
        return after;
    }

    @Transactional
    public void delete(UUID id) {
        Category category = find(id);
        if (categories.existsByParentId(id)) {
            throw ApiException.conflict("Category has child categories");
        }
        if (products.existsByCategoryId(id)) {
            throw ApiException.conflict("Category has products");
        }
        CategoryResponse before = CategoryResponse.flat(category);
        categories.delete(category);
        audit.record("CATEGORY_DELETE", "Category", id, before, null);
    }

    private Category find(UUID id) {
        return categories.findById(id).orElseThrow(() -> ApiException.notFound("Category not found"));
    }

    private void apply(Category category, AdminCategoryRequest request) {
        category.setName(request.name().trim());
        if (request.parentId() != null) {
            if (request.parentId().equals(category.getId())) {
                throw ApiException.badRequest("Category cannot be its own parent");
            }
            category.setParent(find(request.parentId()));
        } else {
            category.setParent(null);
        }
        category.setImageUrl(request.imageUrl());
        category.setPetType(request.petType());
        if (request.sortOrder() != null) {
            category.setSortOrder(request.sortOrder());
        }
        if (request.active() != null) {
            category.setActive(request.active());
        }
    }
}
