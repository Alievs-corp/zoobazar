package az.zoobazar.order;

import az.zoobazar.common.ApiResponse;
import az.zoobazar.common.PageResponse;
import az.zoobazar.order.OrderDtos.OrderResponse;
import az.zoobazar.order.OrderDtos.OrderSummary;
import az.zoobazar.security.CurrentUser;
import java.util.UUID;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/orders")
public class OrderController {

    private final OrderService orders;

    public OrderController(OrderService orders) {
        this.orders = orders;
    }

    @GetMapping
    public ApiResponse<PageResponse<OrderSummary>> list(
            @RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "20") int size) {
        return ApiResponse.ok(orders.list(CurrentUser.id(), page, size));
    }

    @GetMapping("/{id}")
    public ApiResponse<OrderResponse> get(@PathVariable UUID id) {
        return ApiResponse.ok(orders.get(CurrentUser.id(), id));
    }

    @PostMapping("/{id}/cancel")
    public ApiResponse<OrderResponse> cancel(@PathVariable UUID id) {
        return ApiResponse.ok(orders.cancel(CurrentUser.id(), id));
    }
}
