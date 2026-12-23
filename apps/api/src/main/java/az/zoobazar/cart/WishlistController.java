package az.zoobazar.cart;

import az.zoobazar.catalog.CatalogDtos.ProductSummary;
import az.zoobazar.common.ApiResponse;
import az.zoobazar.security.CurrentUser;
import java.util.List;
import java.util.UUID;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/wishlist")
public class WishlistController {

    private final WishlistService wishlist;

    public WishlistController(WishlistService wishlist) {
        this.wishlist = wishlist;
    }

    @GetMapping
    public ApiResponse<List<ProductSummary>> list() {
        return ApiResponse.ok(wishlist.list(CurrentUser.id()));
    }

    @PutMapping("/{productId}")
    public ApiResponse<Void> add(@PathVariable UUID productId) {
        wishlist.add(CurrentUser.id(), productId);
        return ApiResponse.ok("Added", null);
    }

    @DeleteMapping("/{productId}")
    public ApiResponse<Void> remove(@PathVariable UUID productId) {
        wishlist.remove(CurrentUser.id(), productId);
        return ApiResponse.ok("Removed", null);
    }
}
