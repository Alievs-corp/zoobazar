package az.zoobazar.order;

import az.zoobazar.common.ApiResponse;
import az.zoobazar.order.ReorderDtos.ReorderLine;
import az.zoobazar.order.ReorderDtos.ReorderProduct;
import az.zoobazar.security.CurrentUser;
import java.util.List;
import java.util.UUID;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class ReorderController {

    private final ReorderService reorders;

    public ReorderController(ReorderService reorders) {
        this.reorders = reorders;
    }

    @PostMapping("/orders/{id}/reorder")
    public ApiResponse<List<ReorderLine>> reorder(@PathVariable UUID id) {
        return ApiResponse.ok(reorders.reorder(CurrentUser.id(), id));
    }

    @GetMapping("/reorder/products")
    public ApiResponse<List<ReorderProduct>> products() {
        return ApiResponse.ok(reorders.products(CurrentUser.id()));
    }
}
