package az.zoobazar.stock;

import az.zoobazar.catalog.ProductVariantRepository;
import az.zoobazar.common.ApiException;
import az.zoobazar.order.Order;
import az.zoobazar.order.OrderItem;
import az.zoobazar.order.SubOrder;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class StockService {

    private final ProductVariantRepository variants;

    public StockService(ProductVariantRepository variants) {
        this.variants = variants;
    }

    @Transactional
    public void reserve(UUID variantId, int quantity) {
        if (quantity <= 0) {
            throw ApiException.badRequest("Quantity must be positive");
        }
        if (variants.reserve(variantId, quantity) == 0) {
            throw ApiException.conflict("Insufficient stock");
        }
    }

    @Transactional
    public void release(UUID variantId, int quantity) {
        if (quantity > 0) {
            variants.release(variantId, quantity);
        }
    }

    @Transactional
    public void releaseOrder(Order order) {
        for (SubOrder subOrder : order.getSubOrders()) {
            for (OrderItem item : subOrder.getItems()) {
                if (item.getVariant() != null) {
                    release(item.getVariant().getId(), item.getQuantity());
                }
            }
        }
    }
}
