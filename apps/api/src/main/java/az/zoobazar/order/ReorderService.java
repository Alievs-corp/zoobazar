package az.zoobazar.order;

import az.zoobazar.common.ApiException;
import az.zoobazar.order.ReorderDtos.ReorderLine;
import az.zoobazar.order.ReorderDtos.ReorderProduct;
import java.util.EnumSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ReorderService {

    private static final Set<OrderStatus> PURCHASED = EnumSet.of(
            OrderStatus.PAID,
            OrderStatus.PROCESSING,
            OrderStatus.SHIPPED,
            OrderStatus.DELIVERED,
            OrderStatus.COMPLETED,
            OrderStatus.REFUND_REQUESTED,
            OrderStatus.REFUNDED);
    private static final int SCANNED_ITEMS = 500;
    private static final int MAX_PRODUCTS = 50;

    private final OrderItemRepository items;

    public ReorderService(OrderItemRepository items) {
        this.items = items;
    }

    @Transactional(readOnly = true)
    public List<ReorderLine> reorder(UUID userId, UUID orderId) {
        List<OrderItem> ordered = items.findByOrder(orderId, userId);
        if (ordered.isEmpty()) {
            throw ApiException.notFound("Order not found");
        }
        return ordered.stream().map(item -> ReorderLine.from(item, item.getQuantity())).toList();
    }

    @Transactional(readOnly = true)
    public List<ReorderProduct> products(UUID userId) {
        Map<UUID, OrderItem> latest = new LinkedHashMap<>();
        for (OrderItem item : items.findPurchased(userId, PURCHASED, PageRequest.of(0, SCANNED_ITEMS))) {
            latest.putIfAbsent(item.getVariant().getId(), item);
        }
        return latest.values().stream()
                .limit(MAX_PRODUCTS)
                .map(item -> new ReorderProduct(
                        ReorderLine.from(item, 1), item.getSubOrder().getOrder().getCreatedAt()))
                .toList();
    }
}
