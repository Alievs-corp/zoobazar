package az.zoobazar.stock;

public enum StockReason {
    RECEIVED(true, false),
    RETURNED(true, false),
    DAMAGED(false, true),
    LOST(false, true),
    CORRECTION(true, true),
    OTHER(true, true),
    PRODUCT_EDIT(false, false);

    private final boolean increases;
    private final boolean decreases;

    StockReason(boolean increases, boolean decreases) {
        this.increases = increases;
        this.decreases = decreases;
    }

    public boolean allows(int delta) {
        return delta > 0 ? increases : delta < 0 && decreases;
    }
}
