package az.zoobazar.catalog.admin;

import az.zoobazar.audit.AuditService;
import az.zoobazar.catalog.Category;
import az.zoobazar.catalog.CategoryRepository;
import az.zoobazar.catalog.IdCount;
import az.zoobazar.catalog.ProductRepository;
import az.zoobazar.catalog.admin.AdminCatalogDtos.AdminCategory;
import az.zoobazar.catalog.admin.CatalogOrderRequests.CategoryOrderRequest;
import az.zoobazar.catalog.admin.CatalogOrderRequests.CategoryPosition;
import az.zoobazar.common.ApiException;
import az.zoobazar.common.Slugs;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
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
    public List<AdminCategory> list() {
        Map<UUID, Long> counts = productCounts();
        return categories.findAllByOrderBySortOrderAscNameAsc().stream()
                .map(category -> AdminCategory.from(category, counts.getOrDefault(category.getId(), 0L)))
                .toList();
    }

    @Transactional(readOnly = true)
    public AdminCategory get(UUID id) {
        return view(find(id));
    }

    @Transactional
    public AdminCategory create(AdminCategoryRequest request) {
        Category category = new Category();
        apply(category, request);
        category.setSlug(Slugs.unique(
                request.slug() == null || request.slug().isBlank() ? request.name().primary() : request.slug(),
                categories::existsBySlug));
        Category saved = categories.save(category);
        AdminCategory after = AdminCategory.from(saved, 0);
        audit.record("CATEGORY_CREATE", "Category", saved.getId(), null, after);
        return after;
    }

    @Transactional
    public AdminCategory update(UUID id, AdminCategoryRequest request) {
        Category category = find(id);
        AdminCategory before = view(category);
        apply(category, request);
        if (request.slug() != null && !request.slug().isBlank() && !request.slug().equals(category.getSlug())) {
            String slug = Slugs.of(request.slug());
            categories.findBySlug(slug).filter(other -> !other.getId().equals(id)).ifPresent(other -> {
                throw ApiException.conflict("Slug already in use");
            });
            category.setSlug(slug);
        }
        categories.flush();
        AdminCategory after = view(category);
        audit.record("CATEGORY_UPDATE", "Category", id, before, after);
        return after;
    }

    @Transactional
    public List<AdminCategory> reorder(CategoryOrderRequest request) {
        Map<UUID, Category> all = categories.findAll().stream()
                .collect(Collectors.toMap(Category::getId, Function.identity()));
        Set<UUID> seen = new HashSet<>();
        for (CategoryPosition position : request.items()) {
            if (!seen.add(position.id())) {
                throw ApiException.badRequest("Category listed twice");
            }
            Category category = all.get(position.id());
            if (category == null) {
                throw ApiException.notFound("Category not found");
            }
            Category parent = null;
            if (position.parentId() != null) {
                parent = all.get(position.parentId());
                if (parent == null) {
                    throw ApiException.notFound("Parent category not found");
                }
            }
            category.setParent(parent);
            category.setSortOrder(position.sortOrder());
        }
        for (UUID id : seen) {
            requireNoCycle(all.get(id));
        }
        categories.flush();
        audit.record("CATEGORY_REORDER", "Category", null, null, request.items());
        return list();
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
        AdminCategory before = AdminCategory.from(category, 0);
        categories.delete(category);
        audit.record("CATEGORY_DELETE", "Category", id, before, null);
    }

    private AdminCategory view(Category category) {
        return AdminCategory.from(category, productCounts().getOrDefault(category.getId(), 0L));
    }

    private Map<UUID, Long> productCounts() {
        Map<UUID, Long> counts = new HashMap<>();
        for (IdCount row : products.countByCategory()) {
            counts.put(row.getId(), row.getTotal());
        }
        return counts;
    }

    private Category find(UUID id) {
        return categories.findById(id).orElseThrow(() -> ApiException.notFound("Category not found"));
    }

    private static void requireNoCycle(Category category) {
        Set<UUID> path = new HashSet<>();
        Category current = category;
        while (current != null) {
            if (!path.add(current.getId())) {
                throw ApiException.badRequest("Category cannot be placed inside itself");
            }
            current = current.getParent();
        }
    }

    private void apply(Category category, AdminCategoryRequest request) {
        category.setName(request.name().primary());
        category.setNameTranslations(request.name().translations());
        if (request.parentId() != null) {
            if (request.parentId().equals(category.getId())) {
                throw ApiException.badRequest("Category cannot be its own parent");
            }
            category.setParent(find(request.parentId()));
            requireNoCycle(category);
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
