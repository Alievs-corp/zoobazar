package az.zoobazar.order;

import java.util.Set;

public enum SubOrderStatus {
    NEW,
    ACCEPTED,
    PACKED,
    SHIPPED,
    DELIVERED,
    REJECTED;

    public Set<SubOrderStatus> allowedNext() {
        return switch (this) {
            case NEW -> Set.of(ACCEPTED, REJECTED);
            case ACCEPTED -> Set.of(PACKED, REJECTED);
            case PACKED -> Set.of(SHIPPED);
            case SHIPPED -> Set.of(DELIVERED);
            case DELIVERED, REJECTED -> Set.of();
        };
    }

    public boolean canTransitionTo(SubOrderStatus next) {
        return allowedNext().contains(next);
    }
}
