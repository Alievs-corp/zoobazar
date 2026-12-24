package az.zoobazar.stock;

import az.zoobazar.catalog.ProductVariant;
import az.zoobazar.security.AuthenticatedUser;
import az.zoobazar.user.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class StockHistory {

    private final StockAdjustmentRepository adjustments;
    private final UserRepository users;

    public StockHistory(StockAdjustmentRepository adjustments, UserRepository users) {
        this.adjustments = adjustments;
        this.users = users;
    }

    @Transactional
    public void record(AuthenticatedUser actor, ProductVariant variant, int delta, StockReason reason, String note) {
        StockAdjustment adjustment = new StockAdjustment();
        adjustment.setVariant(variant);
        adjustment.setActor(users.getReferenceById(actor.id()));
        adjustment.setDelta(delta);
        adjustment.setStockAfter(variant.getStock());
        adjustment.setReason(reason);
        adjustment.setNote(note);
        adjustments.save(adjustment);
    }
}
