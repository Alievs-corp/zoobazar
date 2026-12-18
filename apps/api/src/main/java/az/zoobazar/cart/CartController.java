package az.zoobazar.cart;

import az.zoobazar.cart.CartDtos.AddItemRequest;
import az.zoobazar.cart.CartDtos.CartResponse;
import az.zoobazar.cart.CartDtos.CouponRequest;
import az.zoobazar.cart.CartDtos.UpdateItemRequest;
import az.zoobazar.common.ApiResponse;
import az.zoobazar.security.CurrentUser;
import jakarta.validation.Valid;
import java.util.UUID;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/cart")
public class CartController {

    private final CartService cart;

    public CartController(CartService cart) {
        this.cart = cart;
    }

    @GetMapping
    public ApiResponse<CartResponse> get() {
        return ApiResponse.ok(cart.get(CurrentUser.id()));
    }

    @PostMapping("/items")
    public ApiResponse<CartResponse> add(@Valid @RequestBody AddItemRequest request) {
        return ApiResponse.ok(cart.addItem(CurrentUser.id(), request.variantId(), request.quantity()));
    }

    @PatchMapping("/items/{id}")
    public ApiResponse<CartResponse> update(@PathVariable UUID id, @Valid @RequestBody UpdateItemRequest request) {
        return ApiResponse.ok(cart.updateItem(CurrentUser.id(), id, request.quantity()));
    }

    @DeleteMapping("/items/{id}")
    public ApiResponse<CartResponse> remove(@PathVariable UUID id) {
        return ApiResponse.ok(cart.removeItem(CurrentUser.id(), id));
    }

    @PostMapping("/coupon")
    public ApiResponse<CartResponse> applyCoupon(@Valid @RequestBody CouponRequest request) {
        return ApiResponse.ok(cart.applyCoupon(CurrentUser.id(), request.code()));
    }

    @DeleteMapping("/coupon")
    public ApiResponse<CartResponse> removeCoupon() {
        return ApiResponse.ok(cart.removeCoupon(CurrentUser.id()));
    }
}
