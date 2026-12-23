package az.zoobazar.order;

import az.zoobazar.common.ApiException;
import az.zoobazar.payment.Payment;
import az.zoobazar.payment.PaymentMethod;
import az.zoobazar.payment.PaymentRepository;
import az.zoobazar.payment.PaymentStatus;
import az.zoobazar.stock.StockService;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class OrderLifecycleService {

    private final OrderRepository orders;
    private final PaymentRepository payments;
    private final StockService stock;

    public OrderLifecycleService(OrderRepository orders, PaymentRepository payments, StockService stock) {
        this.orders = orders;
        this.payments = payments;
        this.stock = stock;
    }

    @Transactional
    public void cancelAndRelease(Order order, OrderPaymentStatus paymentStatus, PaymentStatus finalPaymentStatus) {
        OrderStateMachine.assertTransition(order.getStatus(), OrderStatus.CANCELLED, order.getPaymentMethod());
        stock.releaseOrder(order);
        order.setStatus(OrderStatus.CANCELLED);
        order.setPaymentStatus(paymentStatus);
        order.getSubOrders().stream()
                .filter(s -> s.getStatus().canTransitionTo(SubOrderStatus.REJECTED))
                .forEach(s -> s.setStatus(SubOrderStatus.REJECTED));
        for (Payment payment : payments.findByOrderId(order.getId())) {
            if (!payment.getStatus().isTerminal()) {
                payment.setStatus(finalPaymentStatus);
            }
        }
    }

    @Transactional
    public boolean expire(UUID orderId) {
        Order order = orders.findByIdForUpdate(orderId).orElse(null);
        if (order == null
                || order.getStatus() != OrderStatus.PENDING_PAYMENT
                || order.getPaymentMethod() != PaymentMethod.CARD) {
            return false;
        }
        cancelAndRelease(order, OrderPaymentStatus.EXPIRED, PaymentStatus.EXPIRED);
        return true;
    }

    @Transactional
    public Order cancelByUser(UUID userId, UUID orderId) {
        Order order = orders.findByIdAndUserId(orderId, userId)
                .flatMap(o -> orders.findByIdForUpdate(o.getId()))
                .orElseThrow(() -> ApiException.notFound("Order not found"));
        boolean cancellable = order.getStatus() == OrderStatus.PENDING_PAYMENT
                || (order.getStatus() == OrderStatus.PROCESSING && order.getPaymentMethod() == PaymentMethod.CASH_ON_DELIVERY);
        if (!cancellable) {
            throw ApiException.conflict("Order can no longer be cancelled here, contact support");
        }
        cancelAndRelease(order, OrderPaymentStatus.UNPAID, PaymentStatus.FAILED);
        return order;
    }
}
