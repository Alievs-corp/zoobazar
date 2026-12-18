package az.zoobazar.order;

import java.time.Clock;
import java.util.List;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.PageRequest;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
public class OrderExpiryService {

    private static final Logger log = LoggerFactory.getLogger(OrderExpiryService.class);
    private static final int BATCH = 100;

    private final OrderRepository orders;
    private final OrderLifecycleService lifecycle;
    private final Clock clock;

    public OrderExpiryService(OrderRepository orders, OrderLifecycleService lifecycle, Clock clock) {
        this.orders = orders;
        this.lifecycle = lifecycle;
        this.clock = clock;
    }

    @Scheduled(fixedDelayString = "${app.payment.expiry-scan-interval:PT1M}")
    public void scheduledScan() {
        int expired = expireDue();
        if (expired > 0) {
            log.info("Expired {} unpaid orders", expired);
        }
    }

    public int expireDue() {
        int expired = 0;
        List<UUID> ids;
        do {
            ids = orders.findIdsByStatusAndExpiresAtBefore(
                    OrderStatus.PENDING_PAYMENT, clock.instant(), PageRequest.of(0, BATCH));
            int batchExpired = 0;
            for (UUID id : ids) {
                if (lifecycle.expire(id)) {
                    batchExpired++;
                }
            }
            expired += batchExpired;
            if (batchExpired == 0) {
                break;
            }
        } while (ids.size() == BATCH);
        return expired;
    }
}
