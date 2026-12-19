package az.zoobazar.catalog.admin;

import az.zoobazar.audit.AuditService;
import az.zoobazar.catalog.Brand;
import az.zoobazar.catalog.BrandRepository;
import az.zoobazar.catalog.IdCount;
import az.zoobazar.catalog.ProductRepository;
import az.zoobazar.catalog.admin.AdminCatalogDtos.AdminBrand;
import az.zoobazar.catalog.admin.CatalogOrderRequests.BrandOrderRequest;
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
public class AdminBrandService {

    private final BrandRepository brands;
    private final ProductRepository products;
    private final AuditService audit;

    public AdminBrandService(BrandRepository brands, ProductRepository products, AuditService audit) {
        this.brands = brands;
        this.products = products;
        this.audit = audit;
    }

    @Transactional(readOnly = true)
    public List<AdminBrand> list() {
        Map<UUID, Long> counts = productCounts();
        return brands.findAllByOrderBySortOrderAscNameAsc().stream()
                .map(brand -> AdminBrand.from(brand, counts.getOrDefault(brand.getId(), 0L)))
                .toList();
    }

    @Transactional(readOnly = true)
    public AdminBrand get(UUID id) {
        return view(find(id));
    }

    @Transactional
    public AdminBrand create(AdminBrandRequest request) {
        Brand brand = new Brand();
        apply(brand, request);
        brand.setSlug(Slugs.unique(
                request.slug() == null || request.slug().isBlank() ? request.name() : request.slug(),
                brands::existsBySlug));
        Brand saved = brands.save(brand);
        AdminBrand after = AdminBrand.from(saved, 0);
        audit.record("BRAND_CREATE", "Brand", saved.getId(), null, after);
        return after;
    }

    @Transactional
    public AdminBrand update(UUID id, AdminBrandRequest request) {
        Brand brand = find(id);
        AdminBrand before = view(brand);
        apply(brand, request);
        if (request.slug() != null && !request.slug().isBlank() && !request.slug().equals(brand.getSlug())) {
            String slug = Slugs.of(request.slug());
            brands.findBySlug(slug).filter(other -> !other.getId().equals(id)).ifPresent(other -> {
                throw ApiException.conflict("Slug already in use");
            });
            brand.setSlug(slug);
        }
        brands.flush();
        AdminBrand after = view(brand);
        audit.record("BRAND_UPDATE", "Brand", id, before, after);
        return after;
    }

    @Transactional
    public List<AdminBrand> reorder(BrandOrderRequest request) {
        Map<UUID, Brand> all = brands.findAll().stream()
                .collect(Collectors.toMap(Brand::getId, Function.identity()));
        Set<UUID> seen = new HashSet<>();
        int position = 0;
        for (UUID id : request.ids()) {
            if (!seen.add(id)) {
                throw ApiException.badRequest("Brand listed twice");
            }
            Brand brand = all.get(id);
            if (brand == null) {
                throw ApiException.notFound("Brand not found");
            }
            brand.setSortOrder(position++);
        }
        brands.flush();
        audit.record("BRAND_REORDER", "Brand", null, null, request.ids());
        return list();
    }

    @Transactional
    public void delete(UUID id) {
        Brand brand = find(id);
        if (products.existsByBrandId(id)) {
            throw ApiException.conflict("Brand has products");
        }
        AdminBrand before = AdminBrand.from(brand, 0);
        brands.delete(brand);
        audit.record("BRAND_DELETE", "Brand", id, before, null);
    }

    private AdminBrand view(Brand brand) {
        return AdminBrand.from(brand, productCounts().getOrDefault(brand.getId(), 0L));
    }

    private Map<UUID, Long> productCounts() {
        Map<UUID, Long> counts = new HashMap<>();
        for (IdCount row : products.countByBrand()) {
            counts.put(row.getId(), row.getTotal());
        }
        return counts;
    }

    private Brand find(UUID id) {
        return brands.findById(id).orElseThrow(() -> ApiException.notFound("Brand not found"));
    }

    private static void apply(Brand brand, AdminBrandRequest request) {
        brand.setName(request.name().trim());
        brand.setLogoUrl(request.logoUrl());
        if (request.sortOrder() != null) {
            brand.setSortOrder(request.sortOrder());
        }
    }
}
