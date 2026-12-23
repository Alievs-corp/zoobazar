package az.zoobazar.cart;

import az.zoobazar.common.BaseEntity;
import java.util.UUID;

final class ReflectionIds {

    private ReflectionIds() {
    }

    static void set(BaseEntity entity, UUID id) {
        entity.setId(id);
    }
}
