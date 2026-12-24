package az.zoobazar.stock;

public enum StockLevel {
    OK,
    LOW,
    OUT;

    public static StockLevel of(int stock, int lowStockThreshold) {
        if (stock <= 0) {
            return OUT;
        }
        return stock <= lowStockThreshold ? LOW : OK;
    }
}
