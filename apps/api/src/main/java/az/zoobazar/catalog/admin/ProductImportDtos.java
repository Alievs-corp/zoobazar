package az.zoobazar.catalog.admin;

import java.util.List;

public final class ProductImportDtos {

    private ProductImportDtos() {
    }

    public record ImportError(int row, String column, String code, String message) {
    }

    public record ImportReport(
            boolean dryRun,
            boolean imported,
            int rows,
            int products,
            int variants,
            List<ImportError> errors) {
    }
}
