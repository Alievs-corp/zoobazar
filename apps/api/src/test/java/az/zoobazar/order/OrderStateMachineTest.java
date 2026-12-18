package az.zoobazar.order;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import az.zoobazar.common.ApiException;
import az.zoobazar.payment.PaymentMethod;
import java.util.EnumMap;
import java.util.EnumSet;
import java.util.Map;
import java.util.Set;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;

class OrderStateMachineTest {

    private static final Map<OrderStatus, Set<OrderStatus>> CARD = new EnumMap<>(OrderStatus.class);

    static {
        CARD.put(OrderStatus.PENDING_PAYMENT, EnumSet.of(OrderStatus.PAID, OrderStatus.CANCELLED));
        CARD.put(
                OrderStatus.PAID,
                EnumSet.of(OrderStatus.PROCESSING, OrderStatus.CANCELLED, OrderStatus.REFUND_REQUESTED));
        CARD.put(OrderStatus.PROCESSING, EnumSet.of(OrderStatus.SHIPPED, OrderStatus.CANCELLED));
        CARD.put(OrderStatus.SHIPPED, EnumSet.of(OrderStatus.DELIVERED));
        CARD.put(OrderStatus.DELIVERED, EnumSet.of(OrderStatus.COMPLETED, OrderStatus.REFUND_REQUESTED));
        CARD.put(OrderStatus.COMPLETED, EnumSet.of(OrderStatus.REFUND_REQUESTED));
        CARD.put(OrderStatus.REFUND_REQUESTED, EnumSet.of(OrderStatus.REFUNDED, OrderStatus.COMPLETED));
        CARD.put(OrderStatus.CANCELLED, EnumSet.of(OrderStatus.REFUND_REQUESTED));
        CARD.put(OrderStatus.REFUNDED, EnumSet.noneOf(OrderStatus.class));
    }

    @Test
    void everyPairMatchesTheCardTable() {
        for (OrderStatus from : OrderStatus.values()) {
            for (OrderStatus to : OrderStatus.values()) {
                boolean expected = CARD.get(from).contains(to);
                assertThat(OrderStateMachine.canTransition(from, to, PaymentMethod.CARD))
                        .as("%s -> %s", from, to)
                        .isEqualTo(expected);
            }
        }
    }

    @Test
    void cashOnDeliverySkipsPaidAndGoesStraightToProcessing() {
        assertThat(OrderStateMachine.canTransition(
                        OrderStatus.PENDING_PAYMENT, OrderStatus.PROCESSING, PaymentMethod.CASH_ON_DELIVERY))
                .isTrue();
        assertThat(OrderStateMachine.canTransition(
                        OrderStatus.PENDING_PAYMENT, OrderStatus.PAID, PaymentMethod.CASH_ON_DELIVERY))
                .isFalse();
        assertThat(OrderStateMachine.canTransition(
                        OrderStatus.PENDING_PAYMENT, OrderStatus.PROCESSING, PaymentMethod.CARD))
                .isFalse();
    }

    @Test
    void terminalStatesHaveNoExits() {
        for (PaymentMethod method : PaymentMethod.values()) {
            assertThat(OrderStateMachine.allowedFrom(OrderStatus.REFUNDED, method)).isEmpty();
        }
    }

    @Test
    void shippingCannotBeSkippedOrReversed() {
        assertThat(OrderStateMachine.canTransition(OrderStatus.PAID, OrderStatus.SHIPPED, PaymentMethod.CARD))
                .isFalse();
        assertThat(OrderStateMachine.canTransition(OrderStatus.DELIVERED, OrderStatus.SHIPPED, PaymentMethod.CARD))
                .isFalse();
        assertThat(OrderStateMachine.canTransition(OrderStatus.SHIPPED, OrderStatus.CANCELLED, PaymentMethod.CARD))
                .isFalse();
    }

    @Test
    void forbiddenTransitionRaisesConflict() {
        assertThatThrownBy(() ->
                        OrderStateMachine.assertTransition(OrderStatus.COMPLETED, OrderStatus.PAID, PaymentMethod.CARD))
                .isInstanceOfSatisfying(ApiException.class, e -> assertThat(e.getStatus()).isEqualTo(HttpStatus.CONFLICT));
        OrderStateMachine.assertTransition(OrderStatus.PAID, OrderStatus.PROCESSING, PaymentMethod.CARD);
    }

    @Test
    void subOrderFlowFollowsVendorFulfilment() {
        assertThat(SubOrderStatus.NEW.canTransitionTo(SubOrderStatus.ACCEPTED)).isTrue();
        assertThat(SubOrderStatus.NEW.canTransitionTo(SubOrderStatus.REJECTED)).isTrue();
        assertThat(SubOrderStatus.NEW.canTransitionTo(SubOrderStatus.SHIPPED)).isFalse();
        assertThat(SubOrderStatus.PACKED.canTransitionTo(SubOrderStatus.SHIPPED)).isTrue();
        assertThat(SubOrderStatus.DELIVERED.allowedNext()).isEmpty();
        assertThat(SubOrderStatus.REJECTED.allowedNext()).isEmpty();
    }
}
