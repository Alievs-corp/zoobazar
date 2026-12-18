package az.zoobazar.order;

import az.zoobazar.common.ApiException;
import az.zoobazar.payment.PaymentMethod;
import java.util.EnumMap;
import java.util.EnumSet;
import java.util.Map;
import java.util.Set;

public final class OrderStateMachine {

    private static final Map<OrderStatus, Set<OrderStatus>> ALLOWED = new EnumMap<>(OrderStatus.class);

    static {
        ALLOWED.put(
                OrderStatus.PENDING_PAYMENT,
                EnumSet.of(OrderStatus.PAID, OrderStatus.PROCESSING, OrderStatus.CANCELLED));
        ALLOWED.put(
                OrderStatus.PAID,
                EnumSet.of(OrderStatus.PROCESSING, OrderStatus.CANCELLED, OrderStatus.REFUND_REQUESTED));
        ALLOWED.put(OrderStatus.PROCESSING, EnumSet.of(OrderStatus.SHIPPED, OrderStatus.CANCELLED));
        ALLOWED.put(OrderStatus.SHIPPED, EnumSet.of(OrderStatus.DELIVERED));
        ALLOWED.put(OrderStatus.DELIVERED, EnumSet.of(OrderStatus.COMPLETED, OrderStatus.REFUND_REQUESTED));
        ALLOWED.put(OrderStatus.COMPLETED, EnumSet.of(OrderStatus.REFUND_REQUESTED));
        ALLOWED.put(OrderStatus.REFUND_REQUESTED, EnumSet.of(OrderStatus.REFUNDED, OrderStatus.COMPLETED));
        ALLOWED.put(OrderStatus.CANCELLED, EnumSet.of(OrderStatus.REFUND_REQUESTED));
        ALLOWED.put(OrderStatus.REFUNDED, EnumSet.noneOf(OrderStatus.class));
    }

    private OrderStateMachine() {
    }

    public static Set<OrderStatus> allowedFrom(OrderStatus from, PaymentMethod method) {
        Set<OrderStatus> next = EnumSet.copyOf(ALLOWED.get(from));
        if (from == OrderStatus.PENDING_PAYMENT) {
            if (method == PaymentMethod.CASH_ON_DELIVERY) {
                next.remove(OrderStatus.PAID);
            } else {
                next.remove(OrderStatus.PROCESSING);
            }
        }
        return next;
    }

    public static boolean canTransition(OrderStatus from, OrderStatus to, PaymentMethod method) {
        return allowedFrom(from, method).contains(to);
    }

    public static void assertTransition(OrderStatus from, OrderStatus to, PaymentMethod method) {
        if (!canTransition(from, to, method)) {
            throw ApiException.conflict("Order cannot move from " + from + " to " + to);
        }
    }
}
