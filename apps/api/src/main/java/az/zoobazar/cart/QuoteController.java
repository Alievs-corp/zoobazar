package az.zoobazar.cart;

import az.zoobazar.cart.CartDtos.QuoteResponse;
import az.zoobazar.common.ApiResponse;
import az.zoobazar.security.CurrentUser;
import java.util.UUID;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/checkout")
public class QuoteController {

    private final QuoteService quotes;

    public QuoteController(QuoteService quotes) {
        this.quotes = quotes;
    }

    @GetMapping("/quote")
    public ApiResponse<QuoteResponse> quote(@RequestParam(required = false) UUID zoneId) {
        return ApiResponse.ok(quotes.quote(CurrentUser.id(), zoneId));
    }
}
