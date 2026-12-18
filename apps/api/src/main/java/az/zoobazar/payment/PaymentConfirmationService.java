package az.zoobazar.payment;

import az.zoobazar.common.ApiException;
import az.zoobazar.common.Money;
import az.zoobazar.order.Order;
import az.zoobazar.order.OrderLifecycleService;
import az.zoobazar.order.OrderPaymentStatus;
import az.zoobazar.order.OrderRepository;
import az.zoobazar.order.OrderStateMachine;
import az.zoobazar.order.OrderStatus;
import az.zoobazar.payment.PaymentProvider.CallbackResult;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class PaymentConfirmationService {

    public enum Outcome {
        APPLIED,
        ALREADY_PROCESSED,
        IGNORED
    }

    private final PaymentRepository payments;
    private final OrderRepository orders;
    private final OrderLifecycleService lifecycle;

    public PaymentConfirmationService(
            PaymentRepository payments, OrderRepository orders, OrderLifecycleService lifecycle) {
        this.payments = payments;
        this.orders = orders;
        this.lifecycle = lifecycle;
    }

    @Transactional
    public Outcome confirm(CallbackResult result) {
        Payment payment = payments.findByIdempotencyKeyForUpdate(result.idempotencyKey())
                .orElseThrow(() -> ApiException.notFound("Payment not found"));
        if (payment.getStatus() == PaymentStatus.SUCCEEDED) {
            return Outcome.ALREADY_PROCESSED;
        }
        if (result.status() == PaymentStatus.PENDING || result.status() == PaymentStatus.CREATED) {
            return Outcome.IGNORED;
        }
        if (payment.getStatus().isTerminal() && result.status() != PaymentStatus.SUCCEEDED) {
            return Outcome.ALREADY_PROCESSED;
        }
        if (result.amount() != null && Money.of(result.amount()).compareTo(Money.of(payment.getAmount())) != 0) {
            throw ApiException.badRequest("Callback amount does not match the payment");
        }
        Order order = orders.findByIdForUpdate(payment.getOrder().getId())
                .orElseThrow(() -> ApiException.notFound("Order not found"));
        if (result.status() == PaymentStatus.SUCCEEDED) {
            applySuccess(payment, order, result);
        } else {
            payment.setStatus(PaymentStatus.FAILED);
            payment.setProviderReference(result.providerReference());
            if (order.getStatus() == OrderStatus.PENDING_PAYMENT) {
                lifecycle.cancelAndRelease(order, OrderPaymentStatus.FAILED, PaymentStatus.FAILED);
            }
        }
        return Outcome.APPLIED;
    }

    private void applySuccess(Payment payment, Order order, CallbackResult result) {
        payment.setStatus(PaymentStatus.SUCCEEDED);
        payment.setProviderReference(result.providerReference());
        order.setPaymentStatus(OrderPaymentStatus.PAID);
        if (order.getStatus() == OrderStatus.PENDING_PAYMENT) {
            OrderStateMachine.assertTransition(order.getStatus(), OrderStatus.PAID, order.getPaymentMethod());
            order.setStatus(OrderStatus.PAID);
            order.setExpiresAt(null);
        } else if (order.getStatus() == OrderStatus.CANCELLED) {
            OrderStateMachine.assertTransition(order.getStatus(), OrderStatus.REFUND_REQUESTED, order.getPaymentMethod());
            order.setStatus(OrderStatus.REFUND_REQUESTED);
        }
    }
}
