package az.zoobazar.content;

import az.zoobazar.common.ApiResponse;
import az.zoobazar.content.ContentService.BlockResponse;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/content")
public class ContentController {

    private final ContentService content;

    public ContentController(ContentService content) {
        this.content = content;
    }

    @GetMapping("/home")
    public ApiResponse<List<BlockResponse>> home() {
        return ApiResponse.ok(content.home());
    }

    @GetMapping("/announcement")
    public ApiResponse<BlockResponse> announcement() {
        return ApiResponse.ok(content.announcement());
    }

    @GetMapping("/pages/{slug}")
    public ApiResponse<BlockResponse> page(@PathVariable String slug) {
        return ApiResponse.ok(content.page(slug));
    }
}
