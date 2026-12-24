package az.zoobazar.order;

import az.zoobazar.common.ApiException;
import az.zoobazar.common.PageResponse;
import az.zoobazar.order.OrderDtos.OrderResponse;
import az.zoobazar.order.OrderDtos.OrderSummary;
import az.zoobazar.order.OrderItemRepository.ItemCount;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class OrderService {

    private final OrderRepository orders;
    private final OrderItemRepository items;
    private final OrderLifecycleService lifecycle;

    public OrderService(OrderRepository orders, OrderItemRepository items, OrderLifecycleService lifecycle) {
        this.orders = orders;
        this.items = items;
        this.lifecycle = lifecycle;
    }

    @Transactional(readOnly = true)
    public PageResponse<OrderSummary> list(UUID userId, int page, int size) {
        Page<Order> found = orders.findByUserIdOrderByCreatedAtDesc(
                userId, PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100)));
        Map<UUID, Long> counts = found.isEmpty()
                ? Map.of()
                : items.countByOrders(found.map(Order::getId).getContent()).stream()
                        .collect(Collectors.toMap(ItemCount::getOrderId, ItemCount::getTotal));
        return PageResponse.of(found, order -> OrderSummary.from(order, counts.getOrDefault(order.getId(), 0L)));
    }

    @Transactional(readOnly = true)
    public OrderResponse get(UUID userId, UUID orderId) {
        return orders.findByIdAndUserId(orderId, userId)
                .map(OrderResponse::from)
                .orElseThrow(() -> ApiException.notFound("Order not found"));
    }

    @Transactional
    public OrderResponse cancel(UUID userId, UUID orderId) {
        return OrderResponse.from(lifecycle.cancelByUser(userId, orderId));
    }
}
