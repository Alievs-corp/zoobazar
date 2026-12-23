package az.zoobazar.catalog.admin;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import az.zoobazar.audit.AuditService;
import az.zoobazar.catalog.Brand;
import az.zoobazar.catalog.BrandRepository;
import az.zoobazar.catalog.IdCount;
import az.zoobazar.catalog.ProductRepository;
import az.zoobazar.catalog.admin.AdminCatalogDtos.AdminBrand;
import az.zoobazar.catalog.admin.CatalogOrderRequests.BrandOrderRequest;
import az.zoobazar.common.ApiException;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;

@ExtendWith(MockitoExtension.class)
class AdminBrandServiceTest {

    @Mock
    private BrandRepository brands;

    @Mock
    private ProductRepository products;

    @Mock
    private AuditService audit;

    private AdminBrandService service;
    private Brand acana;
    private Brand royal;

    @BeforeEach
    void setUp() {
        service = new AdminBrandService(brands, products, audit);
        acana = brand("Acana", "acana", 0);
        royal = brand("Royal Canin", "royal-canin", 1);
    }

    private static Brand brand(String name, String slug, int sortOrder) {
        Brand brand = new Brand();
        brand.setName(name);
        brand.setSlug(slug);
        brand.setSortOrder(sortOrder);
        return brand;
    }

    @Test
    void listCarriesProductCounts() {
        UUID royalId = royal.getId();
        when(brands.findAllByOrderBySortOrderAscNameAsc()).thenReturn(List.of(acana, royal));
        when(products.countByBrand()).thenReturn(List.of(new IdCount() {
            @Override
            public UUID getId() {
                return royalId;
            }

            @Override
            public long getTotal() {
                return 7;
            }
        }));

        assertThat(service.list()).extracting(AdminBrand::productCount).containsExactly(0L, 7L);
    }

    @Test
    void createMakesAUniqueSlug() {
        when(brands.existsBySlug("royal-canin")).thenReturn(true);
        when(brands.save(any(Brand.class))).thenAnswer(invocation -> invocation.getArgument(0));

        AdminBrand created = service.create(new AdminBrandRequest(" Royal Canin ", null, null, null));

        assertThat(created.name()).isEqualTo("Royal Canin");
        assertThat(created.slug()).isEqualTo("royal-canin-2");
        verify(audit).record(eq("BRAND_CREATE"), eq("Brand"), eq(created.id()), any(), any());
    }

    @Test
    void reorderWritesPositionsInTheGivenOrder() {
        when(brands.findAll()).thenReturn(List.of(acana, royal));
        when(brands.findAllByOrderBySortOrderAscNameAsc()).thenReturn(List.of(royal, acana));

        service.reorder(new BrandOrderRequest(List.of(royal.getId(), acana.getId())));

        assertThat(royal.getSortOrder()).isZero();
        assertThat(acana.getSortOrder()).isEqualTo(1);
        verify(brands).flush();
    }

    @Test
    void reorderRejectsUnknownBrands() {
        when(brands.findAll()).thenReturn(List.of(acana, royal));

        assertThatThrownBy(() -> service.reorder(new BrandOrderRequest(List.of(UUID.randomUUID()))))
                .isInstanceOf(ApiException.class)
                .extracting("status")
                .isEqualTo(HttpStatus.NOT_FOUND);
        verify(brands, never()).flush();
    }

    @Test
    void deleteIsRefusedWhileTheBrandHasProducts() {
        when(brands.findById(acana.getId())).thenReturn(Optional.of(acana));
        when(products.existsByBrandId(acana.getId())).thenReturn(true);

        assertThatThrownBy(() -> service.delete(acana.getId()))
                .isInstanceOf(ApiException.class)
                .extracting("status")
                .isEqualTo(HttpStatus.CONFLICT);
        verify(brands, never()).delete(any());
    }
}
