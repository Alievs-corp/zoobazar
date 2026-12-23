package az.zoobazar.cart;

import az.zoobazar.catalog.CatalogDtos.ProductSummary;
import az.zoobazar.catalog.ProductRepository;
import az.zoobazar.catalog.ProductStatus;
import az.zoobazar.common.ApiException;
import az.zoobazar.user.UserRepository;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class WishlistService {

    private final WishlistRepository wishlists;
    private final ProductRepository products;
    private final UserRepository users;

    public WishlistService(WishlistRepository wishlists, ProductRepository products, UserRepository users) {
        this.wishlists = wishlists;
        this.products = products;
        this.users = users;
    }

    @Transactional(readOnly = true)
    public List<ProductSummary> list(UUID userId) {
        return wishlists.findByUserIdOrderByCreatedAtDesc(userId).stream()
                .map(w -> ProductSummary.from(w.getProduct()))
                .toList();
    }

    @Transactional
    public void add(UUID userId, UUID productId) {
        if (wishlists.findByUserIdAndProductId(userId, productId).isPresent()) {
            return;
        }
        var product = products.findById(productId)
                .filter(p -> p.getStatus() == ProductStatus.ACTIVE)
                .orElseThrow(() -> ApiException.notFound("Product not found"));
        Wishlist entry = new Wishlist();
        entry.setUser(users.getReferenceById(userId));
        entry.setProduct(product);
        wishlists.save(entry);
    }

    @Transactional
    public void remove(UUID userId, UUID productId) {
        wishlists.findByUserIdAndProductId(userId, productId).ifPresent(wishlists::delete);
    }
}
