package az.zoobazar.catalog.admin;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import az.zoobazar.audit.AuditService;
import az.zoobazar.catalog.Category;
import az.zoobazar.catalog.CategoryRepository;
import az.zoobazar.catalog.IdCount;
import az.zoobazar.catalog.ProductRepository;
import az.zoobazar.catalog.admin.AdminCatalogDtos.AdminCategory;
import az.zoobazar.catalog.admin.AdminCategoryRequest.CategoryName;
import az.zoobazar.catalog.admin.CatalogOrderRequests.CategoryOrderRequest;
import az.zoobazar.catalog.admin.CatalogOrderRequests.CategoryPosition;
import az.zoobazar.common.ApiException;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;

@ExtendWith(MockitoExtension.class)
class AdminCategoryServiceTest {

    @Mock
    private CategoryRepository categories;

    @Mock
    private ProductRepository products;

    @Mock
    private AuditService audit;

    private AdminCategoryService service;
    private Category dogs;
    private Category food;
    private Category cats;

    @BeforeEach
    void setUp() {
        service = new AdminCategoryService(categories, products, audit);
        dogs = category("Itlər", "dogs", null, 0);
        food = category("Yem", "dog-food", dogs, 0);
        cats = category("Pişiklər", "cats", null, 1);
    }

    private static Category category(String name, String slug, Category parent, int sortOrder) {
        Category category = new Category();
        category.setName(name);
        category.setSlug(slug);
        category.setParent(parent);
        category.setSortOrder(sortOrder);
        return category;
    }

    private static IdCount count(UUID id, long total) {
        return new IdCount() {
            @Override
            public UUID getId() {
                return id;
            }

            @Override
            public long getTotal() {
                return total;
            }
        };
    }

    @Test
    void listCarriesProductCountsAndAllThreeNames() {
        dogs.setNameTranslations(Map.of("az", "Itlər", "en", "Dogs", "ru", "Собаки"));
        when(categories.findAllByOrderBySortOrderAscNameAsc()).thenReturn(List.of(dogs, food, cats));
        when(products.countByCategory()).thenReturn(List.of(count(food.getId(), 4)));

        List<AdminCategory> list = service.list();

        assertThat(list).extracting(AdminCategory::productCount).containsExactly(0L, 4L, 0L);
        assertThat(list.get(0).nameTranslations()).containsEntry("en", "Dogs").containsEntry("ru", "Собаки");
        assertThat(list.get(1).parentId()).isEqualTo(dogs.getId());
        assertThat(list.get(2).nameTranslations()).containsExactly(Map.entry("az", "Pişiklər"));
    }

    @Test
    void createStoresTranslationsAndSlugsFromTheAzerbaijaniName() {
        when(categories.save(any(Category.class))).thenAnswer(invocation -> invocation.getArgument(0));

        AdminCategory created = service.create(new AdminCategoryRequest(
                new CategoryName("Quş yemi", "Bird food", " "), null, null, null, null, null, null));

        assertThat(created.slug()).isEqualTo("qus-yemi");
        assertThat(created.nameTranslations()).containsExactly(Map.entry("az", "Quş yemi"), Map.entry("en", "Bird food"));
        verify(audit).record(eq("CATEGORY_CREATE"), eq("Category"), eq(created.id()), any(), any());
    }

    @Test
    void reorderMovesCategoriesBetweenParentsAndPersistsPositions() {
        when(categories.findAll()).thenReturn(List.of(dogs, food, cats));
        when(categories.findAllByOrderBySortOrderAscNameAsc()).thenReturn(List.of(cats, dogs, food));

        service.reorder(new CategoryOrderRequest(List.of(
                new CategoryPosition(cats.getId(), null, 0),
                new CategoryPosition(dogs.getId(), null, 1),
                new CategoryPosition(food.getId(), cats.getId(), 0))));

        assertThat(cats.getSortOrder()).isZero();
        assertThat(dogs.getSortOrder()).isEqualTo(1);
        assertThat(food.getParent()).isSameAs(cats);
        verify(categories).flush();
        verify(audit).record(eq("CATEGORY_REORDER"), eq("Category"), eq(null), eq(null), any());
    }

    @Test
    void reorderRejectsPlacingACategoryUnderItsOwnChild() {
        when(categories.findAll()).thenReturn(List.of(dogs, food, cats));

        assertThatThrownBy(() -> service.reorder(new CategoryOrderRequest(List.of(
                        new CategoryPosition(dogs.getId(), food.getId(), 0)))))
                .isInstanceOf(ApiException.class)
                .extracting("status")
                .isEqualTo(HttpStatus.BAD_REQUEST);
        verify(categories, never()).flush();
    }

    @Test
    void reorderRejectsUnknownAndDuplicateIds() {
        when(categories.findAll()).thenReturn(List.of(dogs, food, cats));

        assertThatThrownBy(() -> service.reorder(new CategoryOrderRequest(List.of(
                        new CategoryPosition(UUID.randomUUID(), null, 0)))))
                .isInstanceOf(ApiException.class)
                .extracting("status")
                .isEqualTo(HttpStatus.NOT_FOUND);
        assertThatThrownBy(() -> service.reorder(new CategoryOrderRequest(List.of(
                        new CategoryPosition(cats.getId(), null, 0),
                        new CategoryPosition(cats.getId(), null, 1)))))
                .isInstanceOf(ApiException.class)
                .extracting("status")
                .isEqualTo(HttpStatus.BAD_REQUEST);
    }

    @Test
    void updateRejectsMovingACategoryUnderItsDescendant() {
        when(categories.findById(dogs.getId())).thenReturn(Optional.of(dogs));
        when(categories.findById(food.getId())).thenReturn(Optional.of(food));
        when(products.countByCategory()).thenReturn(List.of());

        assertThatThrownBy(() -> service.update(dogs.getId(), new AdminCategoryRequest(
                        new CategoryName("Itlər", null, null), null, food.getId(), null, null, null, null)))
                .isInstanceOf(ApiException.class)
                .extracting("status")
                .isEqualTo(HttpStatus.BAD_REQUEST);
    }

    @Test
    void deleteIsRefusedWhileTheCategoryHasProducts() {
        when(categories.findById(cats.getId())).thenReturn(Optional.of(cats));
        when(categories.existsByParentId(cats.getId())).thenReturn(false);
        when(products.existsByCategoryId(cats.getId())).thenReturn(true);

        assertThatThrownBy(() -> service.delete(cats.getId()))
                .isInstanceOf(ApiException.class)
                .extracting("status")
                .isEqualTo(HttpStatus.CONFLICT);
        verify(categories, never()).delete(any());
    }

    @Test
    void deleteIsRefusedWhileTheCategoryHasChildren() {
        when(categories.findById(dogs.getId())).thenReturn(Optional.of(dogs));
        when(categories.existsByParentId(dogs.getId())).thenReturn(true);

        assertThatThrownBy(() -> service.delete(dogs.getId()))
                .isInstanceOf(ApiException.class)
                .extracting("status")
                .isEqualTo(HttpStatus.CONFLICT);
        verify(categories, never()).delete(any());
    }

    @Test
    void emptyCategoryIsDeletedAndAudited() {
        when(categories.findById(cats.getId())).thenReturn(Optional.of(cats));

        service.delete(cats.getId());

        verify(categories).delete(cats);
        verify(audit).record(eq("CATEGORY_DELETE"), eq("Category"), eq(cats.getId()), any(), eq(null));
    }
}
