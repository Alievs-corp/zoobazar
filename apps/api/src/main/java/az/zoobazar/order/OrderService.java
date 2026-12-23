package az.zoobazar.order;

import az.zoobazar.common.ApiException;
import az.zoobazar.common.PageResponse;
import az.zoobazar.order.OrderDtos.OrderResponse;
import az.zoobazar.order.OrderDtos.OrderSummary;
import java.util.UUID;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class OrderService {

    private final OrderRepository orders;
    private final OrderLifecycleService lifecycle;

    public OrderService(OrderRepository orders, OrderLifecycleService lifecycle) {
        this.orders = orders;
        this.lifecycle = lifecycle;
    }

    @Transactional(readOnly = true)
    public PageResponse<OrderSummary> list(UUID userId, int page, int size) {
        return PageResponse.of(
                orders.findByUserIdOrderByCreatedAtDesc(userId, PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100))),
                OrderSummary::from);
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
