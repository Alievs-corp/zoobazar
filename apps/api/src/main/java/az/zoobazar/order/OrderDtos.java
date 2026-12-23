package az.zoobazar.order;

import az.zoobazar.common.Money;
import az.zoobazar.payment.PaymentMethod;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public final class OrderDtos {

    private OrderDtos() {
    }

    public record OrderItemResponse(
            UUID id,
            UUID variantId,
            String productName,
            String variantName,
            String sku,
            BigDecimal unitPrice,
            int quantity,
            BigDecimal lineTotal) {

        static OrderItemResponse from(OrderItem i) {
            return new OrderItemResponse(
                    i.getId(),
                    i.getVariant() == null ? null : i.getVariant().getId(),
                    i.getProductName(),
                    i.getVariantName(),
                    i.getSku(),
                    i.getUnitPrice(),
                    i.getQuantity(),
                    i.getLineTotal());
        }
    }

    public record SubOrderResponse(
            UUID id, UUID vendorId, String vendorName, SubOrderStatus status, BigDecimal subtotal, List<OrderItemResponse> items) {

        static SubOrderResponse from(SubOrder s) {
            return new SubOrderResponse(
                    s.getId(),
                    s.getVendor().getId(),
                    s.getVendor().getName(),
                    s.getStatus(),
                    s.getSubtotal(),
                    s.getItems().stream().map(OrderItemResponse::from).toList());
        }
    }

    public record OrderSummary(
            UUID id,
            String number,
            OrderStatus status,
            OrderPaymentStatus paymentStatus,
            PaymentMethod paymentMethod,
            BigDecimal total,
            String currency,
            Instant createdAt) {

        public static OrderSummary from(Order o) {
            return new OrderSummary(
                    o.getId(),
                    o.getNumber(),
                    o.getStatus(),
                    o.getPaymentStatus(),
                    o.getPaymentMethod(),
                    o.getTotal(),
                    Money.CURRENCY,
                    o.getCreatedAt());
        }
    }

    public record OrderResponse(
            UUID id,
            String number,
            OrderStatus status,
            OrderPaymentStatus paymentStatus,
            PaymentMethod paymentMethod,
            String addressSnapshot,
            BigDecimal subtotal,
            BigDecimal discount,
            BigDecimal deliveryFee,
            BigDecimal total,
            String currency,
            String couponCode,
            Instant expiresAt,
            Instant createdAt,
            List<SubOrderResponse> subOrders) {

        public static OrderResponse from(Order o) {
            return new OrderResponse(
                    o.getId(),
                    o.getNumber(),
                    o.getStatus(),
                    o.getPaymentStatus(),
                    o.getPaymentMethod(),
                    o.getAddressSnapshot(),
                    o.getSubtotal(),
                    o.getDiscount(),
                    o.getDeliveryFee(),
                    o.getTotal(),
                    Money.CURRENCY,
                    o.getCouponCode(),
                    o.getExpiresAt(),
                    o.getCreatedAt(),
                    o.getSubOrders().stream().map(SubOrderResponse::from).toList());
        }
    }
}
