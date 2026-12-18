package az.zoobazar.payment;

import az.zoobazar.common.ApiException;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Component;

@Component
public class PaymentProviders {

    private final Map<PaymentMethod, PaymentProvider> byMethod = new EnumMap<>(PaymentMethod.class);

    public PaymentProviders(List<PaymentProvider> providers) {
        providers.forEach(p -> byMethod.put(p.method(), p));
    }

    public PaymentProvider forMethod(PaymentMethod method) {
        PaymentProvider provider = byMethod.get(method);
        if (provider == null) {
            throw ApiException.badRequest("Unsupported payment method");
        }
        return provider;
    }
}
