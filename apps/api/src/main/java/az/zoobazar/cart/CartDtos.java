package az.zoobazar.cart;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

public final class CartDtos {

    private CartDtos() {
    }

    public record AddItemRequest(
            @jakarta.validation.constraints.NotNull UUID variantId,
            @jakarta.validation.constraints.Min(1) @jakarta.validation.constraints.Max(CartService.MAX_LINE_QUANTITY)
                    int quantity) {
    }

    public record UpdateItemRequest(
            @jakarta.validation.constraints.Min(1) @jakarta.validation.constraints.Max(CartService.MAX_LINE_QUANTITY)
                    int quantity) {
    }

    public record CouponRequest(@jakarta.validation.constraints.NotBlank @jakarta.validation.constraints.Size(max = 40) String code) {
    }

    public record CartItemResponse(
            UUID id,
            UUID variantId,
            UUID productId,
            String productName,
            String productSlug,
            String variantName,
            String sku,
            String imageUrl,
            BigDecimal unitPrice,
            int quantity,
            BigDecimal lineTotal,
            int stock,
            boolean available) {
    }

    public record CartResponse(
            UUID id,
            List<CartItemResponse> items,
            int itemCount,
            String couponCode,
            String couponError,
            BigDecimal subtotal,
            BigDecimal discount,
            BigDecimal total,
            String currency) {
    }

    public record QuoteResponse(
            BigDecimal subtotal,
            BigDecimal discount,
            BigDecimal deliveryFee,
            BigDecimal total,
            String currency,
            String couponCode,
            String couponError,
            UUID deliveryZoneId,
            int itemCount,
            List<String> issues) {
    }
}
