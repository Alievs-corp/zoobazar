package az.zoobazar.order;

import java.util.Collection;
import java.util.List;
import java.util.UUID;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface OrderItemRepository extends JpaRepository<OrderItem, UUID> {

    @Query("select i from OrderItem i join fetch i.subOrder s join fetch s.order o "
            + "left join fetch i.variant v left join fetch v.product "
            + "where o.id = :orderId and o.user.id = :userId order by i.createdAt asc, i.id asc")
    List<OrderItem> findByOrder(@Param("orderId") UUID orderId, @Param("userId") UUID userId);

    @Query("select i from OrderItem i join fetch i.subOrder s join fetch s.order o "
            + "join fetch i.variant v join fetch v.product "
            + "where o.user.id = :userId and o.status in :statuses order by o.createdAt desc, i.createdAt asc, i.id asc")
    List<OrderItem> findPurchased(
            @Param("userId") UUID userId, @Param("statuses") Collection<OrderStatus> statuses, Pageable pageable);

    @Query("select s.order.id as orderId, sum(i.quantity) as total from OrderItem i join i.subOrder s "
            + "where s.order.id in :orderIds group by s.order.id")
    List<ItemCount> countByOrders(@Param("orderIds") Collection<UUID> orderIds);

    interface ItemCount {

        UUID getOrderId();

        long getTotal();
    }
}
